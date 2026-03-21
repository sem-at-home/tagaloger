import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType } from '../types';
import { validateExercise } from '../services/exerciseValidation';

// Feature: question-editor, Property 6: Validation rejects invalid exercises

// ─── Arbitraries ─────────────────────────────────────────────────────────────

/** Non-blank string (at least one non-whitespace character) */
const nonBlankStringArb = (minLength = 1, maxLength = 50): fc.Arbitrary<string> =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

/** Blank or empty string (empty or whitespace-only) */
const blankStringArb: fc.Arbitrary<string> = fc.constantFrom('', ' ', '  ', '\t', '\n', '  \t\n  ');

const exerciseTypeArb: fc.Arbitrary<ExerciseType> = fc.constantFrom(
  'multiple_choice' as const,
  'fill_in_blank' as const,
  'translation' as const,
  'sentence_reorder' as const,
);

// ─── Valid exercise arbitraries ──────────────────────────────────────────────

const validMultipleChoiceArb: fc.Arbitrary<Exercise> = fc
  .record({
    id: fc.uuid(),
    type: fc.constant('multiple_choice' as const),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 80),
    options: fc.array(nonBlankStringArb(1, 30), { minLength: 2, maxLength: 6 }),
  })
  .map((r) => ({
    ...r,
    correctAnswer: r.options[0],
  }));

const validSentenceReorderArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constant('sentence_reorder' as const),
  prompt: nonBlankStringArb(1, 80),
  explanation: nonBlankStringArb(1, 80),
  correctAnswer: fc.array(nonBlankStringArb(1, 20), { minLength: 2, maxLength: 8 }),
});

const validFillInBlankArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constant('fill_in_blank' as const),
  prompt: nonBlankStringArb(1, 80),
  explanation: nonBlankStringArb(1, 80),
  correctAnswer: nonBlankStringArb(1, 50),
});

const validTranslationArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constant('translation' as const),
  prompt: nonBlankStringArb(1, 80),
  explanation: nonBlankStringArb(1, 80),
  correctAnswer: nonBlankStringArb(1, 50),
});

/** Any valid exercise across all 4 types */
const validExerciseArb: fc.Arbitrary<Exercise> = fc.oneof(
  validMultipleChoiceArb,
  validSentenceReorderArb,
  validFillInBlankArb,
  validTranslationArb,
);

// ─── Invalid exercise arbitraries ────────────────────────────────────────────

/** Valid exercise with blank prompt */
const blankPromptExerciseArb: fc.Arbitrary<Exercise> = validExerciseArb.chain((ex) =>
  blankStringArb.map((blank) => ({ ...ex, prompt: blank })),
);

/** Valid exercise with blank explanation */
const blankExplanationExerciseArb: fc.Arbitrary<Exercise> = validExerciseArb.chain((ex) =>
  blankStringArb.map((blank) => ({ ...ex, explanation: blank })),
);

/** multiple_choice with fewer than 2 options */
const mcTooFewOptionsArb: fc.Arbitrary<Exercise> = fc
  .record({
    id: fc.uuid(),
    type: fc.constant('multiple_choice' as const),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 80),
    options: fc.array(nonBlankStringArb(1, 30), { minLength: 0, maxLength: 1 }),
    correctAnswer: nonBlankStringArb(1, 30),
  });

/** multiple_choice with correctAnswer not in options */
const mcAnswerNotInOptionsArb: fc.Arbitrary<Exercise> = fc
  .record({
    id: fc.uuid(),
    type: fc.constant('multiple_choice' as const),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 80),
    options: fc.array(nonBlankStringArb(1, 30), { minLength: 2, maxLength: 6 }),
    correctAnswer: fc.constant('__DEFINITELY_NOT_AN_OPTION__'),
  });

/** sentence_reorder with fewer than 2 words */
const srTooFewWordsArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: fc.constant('sentence_reorder' as const),
  prompt: nonBlankStringArb(1, 80),
  explanation: nonBlankStringArb(1, 80),
  correctAnswer: fc.array(nonBlankStringArb(1, 20), { minLength: 0, maxLength: 1 }),
});

/** fill_in_blank with blank correctAnswer */
const fibBlankAnswerArb: fc.Arbitrary<Exercise> = fc
  .record({
    id: fc.uuid(),
    type: fc.constant('fill_in_blank' as const),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 80),
  })
  .chain((base) => blankStringArb.map((blank) => ({ ...base, correctAnswer: blank })));

/** translation with blank correctAnswer */
const translationBlankAnswerArb: fc.Arbitrary<Exercise> = fc
  .record({
    id: fc.uuid(),
    type: fc.constant('translation' as const),
    prompt: nonBlankStringArb(1, 80),
    explanation: nonBlankStringArb(1, 80),
  })
  .chain((base) => blankStringArb.map((blank) => ({ ...base, correctAnswer: blank })));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Exercise validation property tests', () => {
  // Feature: question-editor, Property 6: Validation rejects invalid exercises
  it(
    'Property 6a: valid exercises produce no validation errors',
    () => {
      // Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5
      fc.assert(
        fc.property(validExerciseArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(Object.keys(errors)).toHaveLength(0);
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6b: exercises with blank prompt are rejected',
    () => {
      // Validates: Requirements 4.1
      fc.assert(
        fc.property(blankPromptExerciseArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('prompt');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6c: exercises with blank explanation are rejected',
    () => {
      // Validates: Requirements 4.5
      fc.assert(
        fc.property(blankExplanationExerciseArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('explanation');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6d: multiple_choice with fewer than 2 options is rejected',
    () => {
      // Validates: Requirements 4.2
      fc.assert(
        fc.property(mcTooFewOptionsArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('options');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6e: multiple_choice with correctAnswer not in options is rejected',
    () => {
      // Validates: Requirements 4.2
      fc.assert(
        fc.property(mcAnswerNotInOptionsArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('correctAnswer');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6f: sentence_reorder with fewer than 2 words is rejected',
    () => {
      // Validates: Requirements 4.3
      fc.assert(
        fc.property(srTooFewWordsArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('correctAnswer');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6g: fill_in_blank with blank correctAnswer is rejected',
    () => {
      // Validates: Requirements 4.4
      fc.assert(
        fc.property(fibBlankAnswerArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('correctAnswer');
        }),
        { numRuns: 100 },
      );
    },
  );

  it(
    'Property 6h: translation with blank correctAnswer is rejected',
    () => {
      // Validates: Requirements 4.4
      fc.assert(
        fc.property(translationBlankAnswerArb, (exercise) => {
          const errors = validateExercise(exercise);
          expect(errors).toHaveProperty('correctAnswer');
        }),
        { numRuns: 100 },
      );
    },
  );
});
