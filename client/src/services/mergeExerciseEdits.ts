import type { Lesson, Exercise } from '../types';
import type { ExerciseEditRecord } from './exerciseEditStore';

/**
 * Produces merged lesson content by replacing exercises that have
 * local edits. Preserves original exercise order.
 * Skips corrupt/invalid edit records and uses the original exercise.
 */
export function mergeExerciseEdits(
  lesson: Lesson,
  edits: ExerciseEditRecord[]
): Lesson {
  // Build a map of exerciseId -> edited Exercise, skipping corrupt records
  const editMap = new Map<string, Exercise>();

  for (const edit of edits) {
    if (
      !edit ||
      typeof edit !== 'object' ||
      !edit.exercise ||
      typeof edit.exercise !== 'object' ||
      !edit.exercise.id ||
      typeof edit.exercise.id !== 'string'
    ) {
      console.warn('Skipping corrupt exercise edit record:', edit);
      continue;
    }
    editMap.set(edit.exercise.id, edit.exercise);
  }

  // Map over original exercises, replacing with edited version where available
  const mergedExercises = lesson.content.exercises.map((original) => {
    const edited = editMap.get(original.id);
    return edited ?? original;
  });

  return {
    ...lesson,
    content: {
      ...lesson.content,
      exercises: mergedExercises,
    },
  };
}
