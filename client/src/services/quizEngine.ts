import type { Exercise, QuizSession, AnswerResult, Lesson } from '../types';

/**
 * Evaluates a submitted answer against the exercise's correct answer.
 * Handles all four exercise types: multiple_choice, fill_in_blank, translation, sentence_reorder.
 */
export function evaluateAnswer(
  exercise: Exercise,
  submitted: string | string[]
): AnswerResult {
  const { type, correctAnswer, explanation } = exercise;

  if (type === 'sentence_reorder') {
    const correct = correctAnswer as string[];
    const sub = submitted as string[];
    const isCorrect =
      Array.isArray(sub) &&
      sub.length === correct.length &&
      sub.every((word, i) => word === correct[i]);

    return {
      correct: isCorrect,
      correctAnswer: correct,
      explanation,
    };
  }

  // multiple_choice, fill_in_blank, translation — string comparison
  const correct = (correctAnswer as string).trim().toLowerCase();
  const sub = (submitted as string).trim().toLowerCase();

  return {
    correct: sub === correct,
    correctAnswer: correctAnswer as string,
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
