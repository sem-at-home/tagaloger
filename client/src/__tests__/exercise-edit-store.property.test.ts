import 'fake-indexeddb/auto';
import { describe, it, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType } from '../types';
import type { ExerciseEditRecord } from '../services/exerciseEditStore';
import {
  initEditDatabase,
  saveExerciseEdit,
  getExerciseEdit,
} from '../services/exerciseEditStore';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DB_NAME = 'question-editor-db';
const STORE_NAME = 'exercise-edits';

/** Clear all records from the object store without destroying the database */
async function clearStore(): Promise<void> {
  const db = await initEditDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();
    req.onsuccess = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const nonBlankStringArb = (minLength = 1, maxLength = 50) =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

const exerciseTypeArb: fc.Arbitrary<ExerciseType> = fc.constantFrom(
  'multiple_choice' as const,
  'fill_in_blank' as const,
  'translation' as const,
  'sentence_reorder' as const,
);

/** Generate a valid Exercise for any of the 4 types */
const exerciseArb: fc.Arbitrary<Exercise> = exerciseTypeArb.chain((type) => {
  const base = {
    id: fc.uuid(),
    type: fc.constant(type),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 150),
  };

  if (type === 'multiple_choice') {
    return fc
      .record({
        ...base,
        options: fc.array(nonBlankStringArb(1, 30), { minLength: 2, maxLength: 6 }),
      })
      .map((r) => ({
        ...r,
        correctAnswer: r.options[0],
      })) as fc.Arbitrary<Exercise>;
  }

  if (type === 'sentence_reorder') {
    return fc.record({
      ...base,
      correctAnswer: fc.array(nonBlankStringArb(1, 20), { minLength: 2, maxLength: 8 }),
    }) as fc.Arbitrary<Exercise>;
  }

  // fill_in_blank | translation
  return fc.record({
    ...base,
    correctAnswer: nonBlankStringArb(1, 50),
  }) as fc.Arbitrary<Exercise>;
});

/** Generate a valid ExerciseEditRecord */
const exerciseEditRecordArb: fc.Arbitrary<ExerciseEditRecord> = fc
  .record({
    exerciseId: fc.uuid(),
    lessonId: fc.uuid(),
    exercise: exerciseArb,
    lastModified: fc
      .date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') })
      .map((d) => d.toISOString()),
  })
  .map((r) => ({
    ...r,
    exercise: { ...r.exercise, id: r.exerciseId },
  }));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Exercise_Edit_Store property tests', () => {
  beforeEach(async () => {
    await initEditDatabase();
    await clearStore();
  });

  // Feature: question-editor, Property 1: Exercise edit round trip
  it(
    'Property 1: saving then retrieving an ExerciseEditRecord returns identical data',
    async () => {
      // Validates: Requirements 1.2, 1.3
      await fc.assert(
        fc.asyncProperty(exerciseEditRecordArb, async (record) => {
          await clearStore();
          await saveExerciseEdit(record);
          const retrieved = await getExerciseEdit(record.exerciseId);

          if (!retrieved) return false;
          if (retrieved.exerciseId !== record.exerciseId) return false;
          if (retrieved.lessonId !== record.lessonId) return false;
          if (retrieved.lastModified !== record.lastModified) return false;

          return JSON.stringify(retrieved.exercise) === JSON.stringify(record.exercise);
        }),
        { numRuns: 100 },
      );
    },
    60_000,
  );

  // Feature: question-editor, Property 2: Overwrite preserves latest edit
  it(
    'Property 2: saving two records with the same exerciseId keeps only the second',
    async () => {
      // Validates: Requirements 1.4
      await fc.assert(
        fc.asyncProperty(
          exerciseEditRecordArb,
          exerciseEditRecordArb,
          async (first, second) => {
            await clearStore();

            // Force both records to share the same exerciseId
            const sharedId = first.exerciseId;
            const rec1 = {
              ...first,
              exerciseId: sharedId,
              exercise: { ...first.exercise, id: sharedId },
            };
            const rec2 = {
              ...second,
              exerciseId: sharedId,
              exercise: { ...second.exercise, id: sharedId },
            };

            await saveExerciseEdit(rec1);
            await saveExerciseEdit(rec2);

            const retrieved = await getExerciseEdit(sharedId);

            if (!retrieved) return false;
            if (retrieved.exerciseId !== sharedId) return false;
            if (retrieved.lessonId !== rec2.lessonId) return false;
            if (retrieved.lastModified !== rec2.lastModified) return false;

            return JSON.stringify(retrieved.exercise) === JSON.stringify(rec2.exercise);
          },
        ),
        { numRuns: 100 },
      );
    },
    60_000,
  );
});
