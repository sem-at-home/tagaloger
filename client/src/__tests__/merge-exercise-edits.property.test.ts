import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType, Lesson } from '../types';
import type { ExerciseEditRecord } from '../services/exerciseEditStore';
import { mergeExerciseEdits } from '../services/mergeExerciseEdits';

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
        // Ensure unique IDs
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

/** Generate an ExerciseEditRecord for a given exercise and lessonId */
const editRecordForExercise = (
  exercise: Exercise,
  lessonId: string,
): fc.Arbitrary<ExerciseEditRecord> =>
  fc
    .record({
      editedExercise: exerciseWithIdArb(exercise.id),
      lastModified: fc
        .date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') })
        .map((d) => d.toISOString()),
    })
    .map((r) => ({
      exerciseId: exercise.id,
      lessonId,
      exercise: r.editedExercise,
      lastModified: r.lastModified,
    }));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('mergeExerciseEdits property tests', () => {
  // Feature: question-editor, Property 3: Merge correctness
  it(
    'Property 3: merged result preserves order, substitutes edits, and keeps unedited exercises',
    async () => {
      // Validates: Requirements 2.1, 2.2, 2.3
      await fc.assert(
        fc.asyncProperty(
          lessonArb.chain((lesson) => {
            const exercises = lesson.content.exercises;
            // Pick a random subset of exercise indices to edit
            return fc
              .subarray(exercises, { minLength: 0 })
              .chain((editedExercises) => {
                if (editedExercises.length === 0) {
                  return fc.constant({ lesson, edits: [] as ExerciseEditRecord[] });
                }
                return fc
                  .tuple(
                    ...editedExercises.map((ex) => editRecordForExercise(ex, lesson.id)),
                  )
                  .map((edits) => ({ lesson, edits }));
              });
          }),
          async ({ lesson, edits }) => {
            const result = mergeExerciseEdits(lesson, edits);
            const originalExercises = lesson.content.exercises;
            const resultExercises = result.content.exercises;

            // (a) Exercise ID order is identical to the original
            const originalIds = originalExercises.map((e) => e.id);
            const resultIds = resultExercises.map((e) => e.id);
            expect(resultIds).toEqual(originalIds);

            // Build a lookup of edits by exercise ID
            const editMap = new Map(edits.map((ed) => [ed.exerciseId, ed.exercise]));

            for (let i = 0; i < originalExercises.length; i++) {
              const exId = originalExercises[i].id;
              const editedExercise = editMap.get(exId);

              if (editedExercise) {
                // (b) Edited exercises are replaced by the edited version
                expect(resultExercises[i]).toEqual(editedExercise);
              } else {
                // (c) Unedited exercises are identical to the original
                expect(resultExercises[i]).toEqual(originalExercises[i]);
              }
            }
          },
        ),
        { numRuns: 100 },
      );
    },
    60_000,
  );

  // Feature: question-editor, Property 4: Save-unchanged round trip
  it(
    'Property 4: saving all exercises unchanged then merging produces content deeply equal to original',
    async () => {
      // Validates: Requirements 2.4
      await fc.assert(
        fc.asyncProperty(lessonArb, async (lesson) => {
          // Create edit records for every exercise without modifying them
          const edits: ExerciseEditRecord[] = lesson.content.exercises.map((ex) => ({
            exerciseId: ex.id,
            lessonId: lesson.id,
            exercise: { ...ex },
            lastModified: new Date().toISOString(),
          }));

          const result = mergeExerciseEdits(lesson, edits);

          // The resulting lesson content should be deeply equal to the original
          expect(result.content).toEqual(lesson.content);
        }),
        { numRuns: 100 },
      );
    },
    60_000,
  );
});
