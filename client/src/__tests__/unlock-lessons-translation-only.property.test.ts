import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { getUnlockedTiers } from '../services/lessonManager';
import { evaluateAnswer } from '../services/quizEngine';
import type { Exercise, ExerciseType, Lesson, ProgressState } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const tierArb = fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const);

const lessonStatusArb = fc.constantFrom(
  'not_started' as const,
  'in_progress' as const,
  'complete' as const
);

/** Generate a random ProgressState with arbitrary tier completions and lesson statuses */
const progressStateArb: fc.Arbitrary<ProgressState> = fc.record({
  learnerProfile: fc.record({
    startingLevel: tierArb,
    createdAt: fc.date().map((d) => d.toISOString()),
  }),
  lessonStatuses: fc.dictionary(fc.uuid(), lessonStatusArb),
  tierCompletion: fc.record({
    A2: fc.integer({ min: 0, max: 100 }),
    B1: fc.integer({ min: 0, max: 100 }),
    B2: fc.integer({ min: 0, max: 100 }),
  }),
  vocabularyCount: fc.nat({ max: 5000 }),
  quizScores: fc.dictionary(fc.uuid(), fc.integer({ min: 0, max: 100 })),
});

/** Generate a minimal Lesson for a given tier */
const lessonArb = (tier: 'A2' | 'B1' | 'B2') =>
  fc.record({
    id: fc.uuid(),
    tier: fc.constant(tier),
    sequence: fc.integer({ min: 1, max: 1000 }),
    type: fc.constantFrom(
      'vocabulary' as const,
      'grammar' as const,
      'reading' as const,
      'conversation' as const
    ),
    title: fc.string({ minLength: 1, maxLength: 50 }),
    content: fc.constant({ introduction: 'A'.repeat(50), exercises: [] }),
  }) as fc.Arbitrary<Lesson>;

/** Generate allLessons record with random lessons per tier */
const allLessonsArb: fc.Arbitrary<Record<'A2' | 'B1' | 'B2', Lesson[]>> = fc.record({
  A2: fc.array(lessonArb('A2'), { minLength: 0, maxLength: 5 }),
  B1: fc.array(lessonArb('B1'), { minLength: 0, maxLength: 5 }),
  B2: fc.array(lessonArb('B2'), { minLength: 0, maxLength: 5 }),
});

/** A non-empty, non-whitespace-only string */
const nonBlankStringArb = (minLength = 1, maxLength = 50) =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

const exerciseTypeArb: fc.Arbitrary<ExerciseType> = fc.constantFrom(
  'multiple_choice' as const,
  'fill_in_blank' as const,
  'translation' as const,
  'sentence_reorder' as const
);

/** Generate an exercise with a string correctAnswer (for non-reorder types) */
const stringAnswerExerciseArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constantFrom(
    'multiple_choice' as const,
    'fill_in_blank' as const,
    'translation' as const
  ),
  prompt: nonBlankStringArb(1, 100),
  correctAnswer: nonBlankStringArb(1, 50),
  explanation: nonBlankStringArb(1, 200),
}) as fc.Arbitrary<Exercise>;

/** Generate a sentence_reorder exercise with string[] correctAnswer */
const reorderExerciseArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constant('sentence_reorder' as const),
  prompt: nonBlankStringArb(1, 100),
  correctAnswer: fc.array(nonBlankStringArb(1, 20), {
    minLength: 2,
    maxLength: 8,
  }),
  explanation: nonBlankStringArb(1, 200),
}) as fc.Arbitrary<Exercise>;

/** Any exercise type */
const anyExerciseArb: fc.Arbitrary<Exercise> = fc.oneof(
  stringAnswerExerciseArb,
  reorderExerciseArb
);

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Feature: unlock-lessons-translation-only', () => {
  // Feature: unlock-lessons-translation-only, Property 1: all tiers always unlocked
  it('Property 1: all tiers always unlocked', () => {
    // Validates: Requirements 2.1, 2.3
    fc.assert(
      fc.property(progressStateArb, allLessonsArb, (progress, allLessons) => {
        const unlocked = getUnlockedTiers(progress, allLessons);
        return (
          unlocked.length === 3 &&
          unlocked.includes('A2') &&
          unlocked.includes('B1') &&
          unlocked.includes('B2')
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: unlock-lessons-translation-only, Property 2: uniform string evaluation
  it('Property 2: uniform string evaluation for all exercise types', () => {
    // Validates: Requirements 3.3, 4.1
    fc.assert(
      fc.property(anyExerciseArb, nonBlankStringArb(1, 50), (exercise, submitted) => {
        const result = evaluateAnswer(exercise, submitted);

        // Compute expected correctness using the same logic
        const correctStr = Array.isArray(exercise.correctAnswer)
          ? (exercise.correctAnswer as string[]).join(' ')
          : (exercise.correctAnswer as string);

        const expectedCorrect =
          submitted.trim().toLowerCase() === correctStr.trim().toLowerCase();

        return result.correct === expectedCorrect;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: unlock-lessons-translation-only, Property 3: sentence reorder join
  it('Property 3: sentence reorder answer array is joined to string', () => {
    // Validates: Requirements 3.4, 4.2
    fc.assert(
      fc.property(reorderExerciseArb, (exercise) => {
        const correctArray = exercise.correctAnswer as string[];
        const joinedAnswer = correctArray.join(' ');

        // Submitting the joined string should be correct
        const correctResult = evaluateAnswer(exercise, joinedAnswer);
        if (!correctResult.correct) return false;

        // Submitting a wrong answer should be incorrect
        const wrongResult = evaluateAnswer(exercise, joinedAnswer + '__wrong__');
        if (wrongResult.correct) return false;

        return true;
      }),
      { numRuns: 100 }
    );
  });
});
