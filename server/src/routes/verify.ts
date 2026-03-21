import { Router, Request, Response } from 'express';
import {
  VerificationRequest,
  VerificationResult,
  ExerciseType,
} from '../types';
import { buildVerificationPrompt } from '../services/promptConstructor';
import { callAIModel, getDefaultConfig } from '../services/aiClient';

const router = Router();

const VALID_EXERCISE_TYPES: ExerciseType[] = [
  'multiple_choice',
  'fill_in_blank',
  'translation',
  'sentence_reorder',
];

const MAX_ANSWER_LENGTH = 500;
const MAX_FEEDBACK_LENGTH = 200;

/**
 * Normalize a string for exact comparison: trim and lowercase.
 */
function normalize(s: string): string {
  return s.trim().toLowerCase();
}

/**
 * Perform exact-match fallback comparison.
 * For arrays, compare element by element after normalization.
 * For strings, compare normalized forms.
 */
function exactMatch(
  correct: string | string[],
  submitted: string | string[]
): boolean {
  if (Array.isArray(correct) && Array.isArray(submitted)) {
    if (correct.length !== submitted.length) return false;
    return correct.every((val, i) => normalize(val) === normalize(submitted[i]));
  }
  return normalize(String(correct)) === normalize(String(submitted));
}

/**
 * Get the character length of a submitted answer (string or joined array).
 */
function getAnswerLength(answer: string | string[]): number {
  if (Array.isArray(answer)) {
    return answer.join('').length;
  }
  return String(answer).length;
}

/**
 * Parse the AI model's JSON response into a partial VerificationResult.
 * Returns null if parsing fails.
 */
function parseAIResponse(
  raw: string
): { correct: boolean; confidenceScore: number; feedback: string } | null {
  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed.correct !== 'boolean' ||
      typeof parsed.confidenceScore !== 'number' ||
      typeof parsed.feedback !== 'string'
    ) {
      return null;
    }
    const confidenceScore = Math.max(0, Math.min(1, parsed.confidenceScore));
    const feedback = parsed.feedback.slice(0, MAX_FEEDBACK_LENGTH);
    return { correct: parsed.correct, confidenceScore, feedback };
  } catch {
    return null;
  }
}

// POST /api/verify-answer
router.post('/', async (req: Request, res: Response) => {
  const body = req.body as Partial<VerificationRequest>;

  // Validate required fields
  if (
    !body.exerciseType ||
    !body.prompt ||
    body.correctAnswer === undefined ||
    body.correctAnswer === null ||
    body.submittedAnswer === undefined ||
    body.submittedAnswer === null
  ) {
    res.status(400).json({
      error:
        'Missing required fields: exerciseType, prompt, correctAnswer, and submittedAnswer are required.',
    });
    return;
  }

  if (!VALID_EXERCISE_TYPES.includes(body.exerciseType)) {
    res.status(400).json({
      error: `Invalid exerciseType. Must be one of: ${VALID_EXERCISE_TYPES.join(', ')}`,
    });
    return;
  }

  // Validate submitted answer length (Req 7.1)
  if (getAnswerLength(body.submittedAnswer) > MAX_ANSWER_LENGTH) {
    res.status(400).json({
      error: `Submitted answer exceeds maximum length of ${MAX_ANSWER_LENGTH} characters.`,
    });
    return;
  }

  const verificationReq: VerificationRequest = {
    exerciseType: body.exerciseType,
    prompt: body.prompt,
    correctAnswer: body.correctAnswer,
    submittedAnswer: body.submittedAnswer,
  };

  // Multiple choice: exact match, no AI call (Req 2.4)
  if (verificationReq.exerciseType === 'multiple_choice') {
    const correct = exactMatch(
      verificationReq.correctAnswer,
      verificationReq.submittedAnswer
    );
    const result: VerificationResult = {
      correct,
      confidenceScore: 1,
      feedback: correct ? 'Correct!' : 'Incorrect. The correct answer is provided.',
      correctAnswer: verificationReq.correctAnswer,
      fallbackUsed: false,
    };
    result.feedback = result.feedback.slice(0, MAX_FEEDBACK_LENGTH);
    res.json(result);
    return;
  }

  // For other types: call AI via promptConstructor + aiClient
  const prompt = buildVerificationPrompt(verificationReq);

  if (!prompt) {
    // Shouldn't happen for non-multiple_choice, but fall back to exact match
    const correct = exactMatch(
      verificationReq.correctAnswer,
      verificationReq.submittedAnswer
    );
    const result: VerificationResult = {
      correct,
      confidenceScore: 1,
      feedback: correct ? 'Correct!' : 'Incorrect.',
      correctAnswer: verificationReq.correctAnswer,
      fallbackUsed: true,
    };
    res.json(result);
    return;
  }

  try {
    const config = getDefaultConfig();
    const aiResponse = await callAIModel(prompt, config);
    const parsed = parseAIResponse(aiResponse);

    if (parsed) {
      const result: VerificationResult = {
        correct: parsed.correct,
        confidenceScore: parsed.confidenceScore,
        feedback: parsed.feedback,
        correctAnswer: verificationReq.correctAnswer,
        fallbackUsed: false,
      };
      res.json(result);
      return;
    }

    // AI returned unparseable response — fall back to exact match
    const correct = exactMatch(
      verificationReq.correctAnswer,
      verificationReq.submittedAnswer
    );
    const result: VerificationResult = {
      correct,
      confidenceScore: 1,
      feedback: correct ? 'Correct!' : 'Incorrect. The correct answer is provided.',
      correctAnswer: verificationReq.correctAnswer,
      fallbackUsed: true,
    };
    result.feedback = result.feedback.slice(0, MAX_FEEDBACK_LENGTH);
    res.json(result);
  } catch {
    // AI failure/timeout — fall back to exact string matching (Req 1.4)
    const correct = exactMatch(
      verificationReq.correctAnswer,
      verificationReq.submittedAnswer
    );
    const result: VerificationResult = {
      correct,
      confidenceScore: 1,
      feedback: correct ? 'Correct!' : 'Incorrect. The correct answer is provided.',
      correctAnswer: verificationReq.correctAnswer,
      fallbackUsed: true,
    };
    result.feedback = result.feedback.slice(0, MAX_FEEDBACK_LENGTH);
    res.json(result);
  }
});

export default router;
