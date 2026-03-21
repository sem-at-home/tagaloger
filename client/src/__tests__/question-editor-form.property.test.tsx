import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import type { Exercise } from '../types';
import QuestionEditorForm from '../components/QuestionEditorForm';

// Feature: question-editor, Property 5: Editor fields match exercise type

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const nonBlankStringArb = (minLength = 1, maxLength = 50): fc.Arbitrary<string> =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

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

const validExerciseArb: fc.Arbitrary<Exercise> = fc.oneof(
  validMultipleChoiceArb,
  validSentenceReorderArb,
  validFillInBlankArb,
  validTranslationArb,
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const noop = () => {};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('QuestionEditorForm property tests', () => {
  // Feature: question-editor, Property 5: Editor fields match exercise type
  it('Property 5: editor fields match exercise type', () => {
    // Validates: Requirements 3.3
    fc.assert(
      fc.property(validExerciseArb, (exercise) => {
        const { unmount } = render(
          <QuestionEditorForm
            exercise={exercise}
            onSubmit={noop}
            onCancel={noop}
            showReset={false}
            onReset={noop}
          />,
        );

        // prompt textarea is always present
        expect(document.getElementById('editor-prompt')).not.toBeNull();

        // explanation textarea is always present
        expect(document.getElementById('editor-explanation')).not.toBeNull();

        if (exercise.type === 'multiple_choice') {
          // Options list inputs are present
          const optionInputs = screen.getAllByLabelText(/^Option \d+$/);
          expect(optionInputs.length).toBeGreaterThanOrEqual(1);

          // Correct answer select is present
          expect(document.getElementById('editor-mc-correct')).not.toBeNull();

          // correctAnswer text input should NOT be present
          expect(document.getElementById('editor-correct-answer')).toBeNull();
        } else if (exercise.type === 'sentence_reorder') {
          // Word token inputs are present
          const wordInputs = screen.getAllByLabelText(/^Word \d+$/);
          expect(wordInputs.length).toBeGreaterThanOrEqual(1);

          // Options list and MC correct answer select should NOT be present
          expect(document.getElementById('editor-mc-correct')).toBeNull();
          expect(screen.queryAllByLabelText(/^Option \d+$/)).toHaveLength(0);

          // correctAnswer text input should NOT be present
          expect(document.getElementById('editor-correct-answer')).toBeNull();
        } else {
          // fill_in_blank or translation
          // correctAnswer text input is present
          expect(document.getElementById('editor-correct-answer')).not.toBeNull();

          // Options/words list should NOT be present
          expect(screen.queryAllByLabelText(/^Option \d+$/)).toHaveLength(0);
          expect(screen.queryAllByLabelText(/^Word \d+$/)).toHaveLength(0);
          expect(document.getElementById('editor-mc-correct')).toBeNull();
        }

        unmount();
      }),
      { numRuns: 100 },
    );
  });
});
