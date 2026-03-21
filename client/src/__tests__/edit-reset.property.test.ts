import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType, Lesson } from '../types';
import type { ExerciseEditRecord } from '../services/exerciseEditStore';
import {
  initEditDatabase,
  saveExerciseEdit,
  deleteExerciseEdit,
  getEditsForLesson,
} from '../services/exerciseEditStore';
import { mergeExerciseEdits } from '../services/mergeExerciseEdits';

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

/** Generate an exercise with a specific ID */
const exerciseWithIdArb = (id: string): fc.Arbitrary<Exercise> =>
  exerciseArb.map((ex) => ({ ...ex, id }));

const tierArb = fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const);
const lessonTypeArb = fc.constantFrom(
  'vocabulary' as const,
  'grammar' as const,
  'reading' as const,
  'conversation' as const,
);

/** Generate a Lesson with 1-10 exercises that have unique IDs */
const lessonArb: fc.Arbitrary<Lesson> = fc
  .record({
    id: fc.uuid(),
    tier: tierArb,
    sequence: fc.integer({ min: 1, max: 500 }),
    type: lessonTypeArb,
    title: nonBlankStringArb(1, 80),
    introduction: nonBlankStringArb(50, 200),
    exercises: fc
      .array(fc.uuid(), { minLength: 1, maxLength: 10 })
      .chain((ids) => {
        const uniqueIds = [...new Set(ids)];
        const finalIds = uniqueIds.length > 0 ? uniqueIds : [ids[0]];
        return fc.tuple(...finalIds.map((id) => exerciseWithIdArb(id)));
      }),
  })
  .map((r) => ({
    id: r.id,
    tier: r.tier,
    sequence: r.sequence,
    type: r.type,
    title: r.title,
    content: {
      introduction: r.introduction,
      exercises: r.exercises,
    },
  }));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Edit then reset restores original property test', () => {
  beforeEach(async () => {
    await initEditDatabase();
    await clearStore();
  });

  // Feature: question-editor, Property 7: Edit then reset restores original
  it(
    'Property 7: saving an edited exercise then deleting it and re-merging restores the original',
    async () => {
      // Validates: Requirements 5.2
      await fc.assert(
        fc.asyncProperty(
          lessonArb.chain((lesson) => {
            const exercises = lesson.content.exercises;
            // Pick one random exercise index to edit
            return fc
              .integer({ min: 0, max: exercises.length - 1 })
              .chain((idx) => {
                const target = exercises[idx];
                // Generate a different edited version for that exercise
                return fc
                  .tuple(
                    exerciseWithIdArb(target.id),
                    fc
                      .date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') })
                      .map((d) => d.toISOString()),
                  )
                  .map(([editedExercise, lastModified]) => ({
                    lesson,
                    targetIdx: idx,
                    editRecord: {
                      exerciseId: target.id,
                      lessonId: lesson.id,
                      exercise: editedExercise,
                      lastModified,
                    } as ExerciseEditRecord,
                  }));
              });
          }),
          async ({ lesson, targetIdx, editRecord }) => {
            await clearStore();

            // Step 1: Save the edited version to IndexedDB
            await saveExerciseEdit(editRecord);

            // Step 2: Delete the edit (reset)
            await deleteExerciseEdit(editRecord.exerciseId);

            // Step 3: Get remaining edits for the lesson and merge
            const edits = await getEditsForLesson(lesson.id);
            const merged = mergeExerciseEdits(lesson, edits);

            // Step 4: The target exercise in the merged result should be identical to the original
            const originalExercise = lesson.content.exercises[targetIdx];
            const mergedExercise = merged.content.exercises[targetIdx];

            expect(mergedExercise).toEqual(originalExercise);
          },
        ),
        { numRuns: 100 },
      );
    },
    60_000,
  );
});
