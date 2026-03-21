import type { Exercise } from '../types';

/**
 * Validates an exercise and returns a map of field names to error messages.
 * Returns an empty object if all validations pass.
 */
export function validateExercise(exercise: Exercise): Record<string, string> {
  const errors: Record<string, string> = {};

  // All types: prompt must be non-empty
  if (!exercise.prompt || exercise.prompt.trim().length === 0) {
    errors.prompt = 'Prompt is required';
  }

  // All types: explanation must be non-empty
  if (!exercise.explanation || exercise.explanation.trim().length === 0) {
    errors.explanation = 'Explanation is required';
  }

  // correctAnswer must be a non-empty string
  if (typeof exercise.correctAnswer !== 'string' || exercise.correctAnswer.trim().length === 0) {
    errors.correctAnswer = 'Correct answer is required';
  }

  return errors;
}
