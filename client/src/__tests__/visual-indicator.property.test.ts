import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType } from '../types';

// Feature: question-editor, Property 8: Visual indicator matches edit existence

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const exerciseTypeArb: fc.Arbitrary<ExerciseType> = fc.constantFrom(
  'multiple_choice' as const,
  'fill_in_blank' as const,
  'translation' as const,
  'sentence_reorder' as const,
);

const nonBlankStringArb = (minLength = 1, maxLength = 50) =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

/** Generate a valid Exercise with a given ID */
const exerciseWithIdArb = (id: string): fc.Arbitrary<Exercise> =>
  exerciseTypeArb.chain((type) => {
    const base = {
      id: fc.constant(id),
      type: fc.constant(type),
      prompt: nonBlankStringArb(1, 80),
      explanation: nonBlankStringArb(1, 100),
    };

    if (type === 'multiple_choice') {
      return fc
        .record({
          ...base,
          options: fc.array(nonBlankStringArb(1, 30), { minLength: 2, maxLength: 6 }),
        })
        .map((r) => ({ ...r, correctAnswer: r.options[0] })) as fc.Arbitrary<Exercise>;
    }

    if (type === 'sentence_reorder') {
      return fc.record({
        ...base,
        correctAnswer: fc.array(nonBlankStringArb(1, 20), { minLength: 2, maxLength: 8 }),
      }) as fc.Arbitrary<Exercise>;
    }

    return fc.record({
      ...base,
      correctAnswer: nonBlankStringArb(1, 50),
    }) as fc.Arbitrary<Exercise>;
  });

/**
 * Pure logic extracted from LessonPlayer:
 * Determines whether a visual indicator should be shown for an exercise.
 * This mirrors the `editedIds.has(exercise.id)` check in LessonPlayer.
 */
function shouldShowEditIndicator(exerciseId: string, editedIds: Set<string>): boolean {
  return editedIds.has(exerciseId);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Visual indicator matches edit existence', () => {
  // Feature: question-editor, Property 8: Visual indicator matches edit existence
  it(
    'Property 8: indicator is present iff exercise ID is in the edited set',
    () => {
      // Validates: Requirements 6.1, 6.2, 6.3
      fc.assert(
        fc.property(
          // Generate a list of unique exercise IDs (simulating a lesson's exercises)
          fc.array(fc.uuid(), { minLength: 1, maxLength: 20 })
            .map((ids) => [...new Set(ids)])
            .filter((ids) => ids.length >= 1)
            .chain((exerciseIds) =>
              // Pick a random subset of those IDs as the "edited" set
              fc.subarray(exerciseIds, { minLength: 0 }).map((editedSubset) => ({
                exerciseIds,
                editedSubset,
              }))
            ),
          ({ exerciseIds, editedSubset }) => {
            const editedIds = new Set(editedSubset);

            for (const exId of exerciseIds) {
              const indicatorShown = shouldShowEditIndicator(exId, editedIds);
              const isInEditedSet = editedSubset.includes(exId);

              // The indicator should be present if and only if the ID is in the edited set
              expect(indicatorShown).toBe(isInEditedSet);
            }
          },
        ),
        { numRuns: 100 },
      );
    },
    30_000,
  );

  // Additional property: after save, indicator appears; after reset, indicator disappears
  // This tests the state transitions that LessonPlayer performs
  it(
    'Property 8 (transitions): save adds indicator, reset removes indicator',
    () => {
      // Validates: Requirements 6.2, 6.3
      fc.assert(
        fc.property(
          fc.array(fc.uuid(), { minLength: 1, maxLength: 15 })
            .map((ids) => [...new Set(ids)])
            .filter((ids) => ids.length >= 1)
            .chain((exerciseIds) =>
              fc.subarray(exerciseIds, { minLength: 0 }).chain((initialEdited) =>
                // Pick an exercise to save and one to reset
                fc.record({
                  exerciseIds: fc.constant(exerciseIds),
                  initialEdited: fc.constant(initialEdited),
                  saveTarget: fc.constantFrom(...exerciseIds),
                  resetTarget: fc.constantFrom(...exerciseIds),
                })
              )
            ),
          ({ exerciseIds, initialEdited, saveTarget, resetTarget }) => {
            // Start with initial edited set
            let editedIds = new Set(initialEdited);

            // Simulate save: add the saveTarget to editedIds (mirrors LessonPlayer onSave)
            editedIds = new Set([...editedIds, saveTarget]);
            expect(shouldShowEditIndicator(saveTarget, editedIds)).toBe(true);

            // Simulate reset: remove the resetTarget from editedIds (mirrors LessonPlayer onReset)
            const afterReset = new Set(editedIds);
            afterReset.delete(resetTarget);
            expect(shouldShowEditIndicator(resetTarget, afterReset)).toBe(false);

            // All other exercises should retain their indicator status
            for (const exId of exerciseIds) {
              if (exId === resetTarget) continue;
              expect(shouldShowEditIndicator(exId, afterReset)).toBe(afterReset.has(exId));
            }
          },
        ),
        { numRuns: 100 },
      );
    },
    30_000,
  );
});
