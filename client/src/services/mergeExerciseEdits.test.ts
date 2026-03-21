import { describe, it, expect, vi } from 'vitest';
import { mergeExerciseEdits } from './mergeExerciseEdits';
import type { Lesson, Exercise } from '../types';
import type { ExerciseEditRecord } from './exerciseEditStore';

function makeExercise(id: string, prompt = `Prompt for ${id}`): Exercise {
  return {
    id,
    type: 'multiple_choice',
    prompt,
    options: ['a', 'b', 'c'],
    correctAnswer: 'a',
    explanation: 'Because a',
  };
}

function makeLesson(exercises: Exercise[]): Lesson {
  return {
    id: 'lesson-1',
    tier: 'A2',
    sequence: 1,
    type: 'vocabulary',
    title: 'Test Lesson',
    content: {
      introduction: 'This is a test lesson with enough characters to be valid.',
      exercises,
    },
  };
}

function makeEditRecord(exercise: Exercise, lessonId = 'lesson-1'): ExerciseEditRecord {
  return {
    exerciseId: exercise.id,
    lessonId,
    exercise,
    lastModified: new Date().toISOString(),
  };
}

describe('mergeExerciseEdits', () => {
  it('returns lesson unchanged when edits array is empty', () => {
    const exercises = [makeExercise('ex-1'), makeExercise('ex-2')];
    const lesson = makeLesson(exercises);
    const result = mergeExerciseEdits(lesson, []);

    expect(result.content.exercises).toEqual(exercises);
  });

  it('replaces exercises that have matching edits', () => {
    const original = [makeExercise('ex-1'), makeExercise('ex-2')];
    const lesson = makeLesson(original);
    const edited = makeExercise('ex-1', 'Edited prompt');
    const result = mergeExerciseEdits(lesson, [makeEditRecord(edited)]);

    expect(result.content.exercises[0].prompt).toBe('Edited prompt');
    expect(result.content.exercises[1]).toEqual(original[1]);
  });

  it('preserves original exercise order', () => {
    const original = [makeExercise('ex-1'), makeExercise('ex-2'), makeExercise('ex-3')];
    const lesson = makeLesson(original);
    const edited3 = makeExercise('ex-3', 'Edited 3');
    const edited1 = makeExercise('ex-1', 'Edited 1');
    // Edits provided in reverse order
    const result = mergeExerciseEdits(lesson, [makeEditRecord(edited3), makeEditRecord(edited1)]);

    expect(result.content.exercises.map((e) => e.id)).toEqual(['ex-1', 'ex-2', 'ex-3']);
    expect(result.content.exercises[0].prompt).toBe('Edited 1');
    expect(result.content.exercises[2].prompt).toBe('Edited 3');
  });

  it('does not mutate the original lesson', () => {
    const original = [makeExercise('ex-1')];
    const lesson = makeLesson(original);
    const edited = makeExercise('ex-1', 'Edited');
    const result = mergeExerciseEdits(lesson, [makeEditRecord(edited)]);

    expect(result).not.toBe(lesson);
    expect(result.content).not.toBe(lesson.content);
    expect(result.content.exercises).not.toBe(lesson.content.exercises);
    expect(lesson.content.exercises[0].prompt).toBe('Prompt for ex-1');
  });

  it('skips corrupt edit records with missing exercise field', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const original = [makeExercise('ex-1')];
    const lesson = makeLesson(original);
    const corrupt = { exerciseId: 'ex-1', lessonId: 'lesson-1', lastModified: new Date().toISOString() } as unknown as ExerciseEditRecord;
    const result = mergeExerciseEdits(lesson, [corrupt]);

    expect(result.content.exercises[0]).toEqual(original[0]);
    expect(warnSpy).toHaveBeenCalledWith('Skipping corrupt exercise edit record:', corrupt);
    warnSpy.mockRestore();
  });

  it('skips corrupt edit records with missing exercise id', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const original = [makeExercise('ex-1')];
    const lesson = makeLesson(original);
    const corrupt = {
      exerciseId: 'ex-1',
      lessonId: 'lesson-1',
      exercise: { type: 'multiple_choice', prompt: 'test' } as unknown as Exercise,
      lastModified: new Date().toISOString(),
    } as ExerciseEditRecord;
    const result = mergeExerciseEdits(lesson, [corrupt]);

    expect(result.content.exercises[0]).toEqual(original[0]);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('skips null/undefined entries in edits array', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const original = [makeExercise('ex-1')];
    const lesson = makeLesson(original);
    const result = mergeExerciseEdits(lesson, [null as unknown as ExerciseEditRecord]);

    expect(result.content.exercises[0]).toEqual(original[0]);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
