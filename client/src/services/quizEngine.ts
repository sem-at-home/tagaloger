import type { Exercise, QuizSession, AnswerResult, Lesson } from '../types';

/**
 * Normalizes a string for answer comparison:
 * 1. Strip all punctuation (anything not a letter, digit, or whitespace)
 * 2. Convert to lowercase
 * 3. Collapse multiple spaces to a single space and trim
 */
export function normalize(s: string): string {
  return s
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Evaluates a submitted answer against the exercise's correct answer.
 * Both values are normalized (case-insensitive, punctuation-insensitive,
 * whitespace-collapsed) before comparison.
 */
export function evaluateAnswer(
  exercise: Exercise,
  submitted: string | string[]
): AnswerResult {
  const { correctAnswer, explanation } = exercise;

  // Backward-compat: join arrays with spaces if received
  const submittedStr = Array.isArray(submitted)
    ? submitted.join(' ')
    : submitted;

  // Normalize correctAnswer to string for comparison
  const correctStr = Array.isArray(correctAnswer)
    ? correctAnswer.join(' ')
    : correctAnswer;

  const correct = normalize(correctStr) === normalize(submittedStr);

  return {
    correct,
    correctAnswer,
    explanation,
  };
}

/**
 * Calculates the score for a quiz session and marks it complete.
 * Score is a percentage (0–100). Caller can check score < 70 for retry logic.
 */
export function calculateScore(session: QuizSession): QuizSession {
  const { exercises, answers } = session;

  if (exercises.length === 0) {
    return { ...session, score: 0, complete: true };
  }

  let correct = 0;
  for (const exercise of exercises) {
    const submitted = answers[exercise.id];
    if (submitted !== undefined) {
      const result = evaluateAnswer(exercise, submitted);
      if (result.correct) correct++;
    }
  }

  const score = Math.round((correct / exercises.length) * 100);
  return { ...session, score, complete: true };
}

/**
 * Creates a new QuizSession from a lesson's exercises.
 */
export function createQuizSession(lesson: Lesson): QuizSession {
  return {
    lessonId: lesson.id,
    exercises: lesson.content.exercises,
    answers: {},
    score: null,
    complete: false,
  };
}
