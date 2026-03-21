"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const promptConstructor_1 = require("../services/promptConstructor");
const aiClient_1 = require("../services/aiClient");
const router = (0, express_1.Router)();
const VALID_EXERCISE_TYPES = [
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
function normalize(s) {
    return s.trim().toLowerCase();
}
/**
 * Perform exact-match fallback comparison.
 * For arrays, compare element by element after normalization.
 * For strings, compare normalized forms.
 */
function exactMatch(correct, submitted) {
    if (Array.isArray(correct) && Array.isArray(submitted)) {
        if (correct.length !== submitted.length)
            return false;
        return correct.every((val, i) => normalize(val) === normalize(submitted[i]));
    }
    return normalize(String(correct)) === normalize(String(submitted));
}
/**
 * Get the character length of a submitted answer (string or joined array).
 */
function getAnswerLength(answer) {
    if (Array.isArray(answer)) {
        return answer.join('').length;
    }
    return String(answer).length;
}
/**
 * Parse the AI model's JSON response into a partial VerificationResult.
 * Returns null if parsing fails.
 */
function parseAIResponse(raw) {
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed.correct !== 'boolean' ||
            typeof parsed.confidenceScore !== 'number' ||
            typeof parsed.feedback !== 'string') {
            return null;
        }
        const confidenceScore = Math.max(0, Math.min(1, parsed.confidenceScore));
        const feedback = parsed.feedback.slice(0, MAX_FEEDBACK_LENGTH);
        return { correct: parsed.correct, confidenceScore, feedback };
    }
    catch {
        return null;
    }
}
// POST /api/verify-answer
router.post('/', async (req, res) => {
    const body = req.body;
    // Validate required fields
    if (!body.exerciseType ||
        !body.prompt ||
        body.correctAnswer === undefined ||
        body.correctAnswer === null ||
        body.submittedAnswer === undefined ||
        body.submittedAnswer === null) {
        res.status(400).json({
            error: 'Missing required fields: exerciseType, prompt, correctAnswer, and submittedAnswer are required.',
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
    const verificationReq = {
        exerciseType: body.exerciseType,
        prompt: body.prompt,
        correctAnswer: body.correctAnswer,
        submittedAnswer: body.submittedAnswer,
    };
    // Multiple choice: exact match, no AI call (Req 2.4)
    if (verificationReq.exerciseType === 'multiple_choice') {
        const correct = exactMatch(verificationReq.correctAnswer, verificationReq.submittedAnswer);
        const result = {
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
    const prompt = (0, promptConstructor_1.buildVerificationPrompt)(verificationReq);
    if (!prompt) {
        // Shouldn't happen for non-multiple_choice, but fall back to exact match
        const correct = exactMatch(verificationReq.correctAnswer, verificationReq.submittedAnswer);
        const result = {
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
        const config = (0, aiClient_1.getDefaultConfig)();
        const aiResponse = await (0, aiClient_1.callAIModel)(prompt, config);
        const parsed = parseAIResponse(aiResponse);
        if (parsed) {
            const result = {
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
        const correct = exactMatch(verificationReq.correctAnswer, verificationReq.submittedAnswer);
        const result = {
            correct,
            confidenceScore: 1,
            feedback: correct ? 'Correct!' : 'Incorrect. The correct answer is provided.',
            correctAnswer: verificationReq.correctAnswer,
            fallbackUsed: true,
        };
        result.feedback = result.feedback.slice(0, MAX_FEEDBACK_LENGTH);
        res.json(result);
    }
    catch {
        // AI failure/timeout — fall back to exact string matching (Req 1.4)
        const correct = exactMatch(verificationReq.correctAnswer, verificationReq.submittedAnswer);
        const result = {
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
exports.default = router;
