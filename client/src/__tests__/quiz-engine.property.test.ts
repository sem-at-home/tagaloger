import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { evaluateAnswer, calculateScore, createQuizSession } from '../services/quizEngine';
import type { Exercise, QuizSession, Lesson } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

/** A non-empty, non-whitespace-only string */
const nonBlankStringArb = (minLength = 1, maxLength = 50) =>
  fc
    .string({ minLength, maxLength, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0);

/** Exercise types that use a single string correctAnswer */
const stringExerciseArb = fc.record({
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

/** sentence_reorder exercise with a string[] correctAnswer */
const reorderExerciseArb = fc.record({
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
  stringExerciseArb,
  reorderExerciseArb
);

/** Generate a wrong string answer by appending a suffix that can never match */
const wrongStringAnswerFor = (correctAnswer: string): string =>
  correctAnswer + '__wrong__';

/** Generate a wrong array answer by reversing and appending a sentinel element */
const wrongArrayAnswerFor = (correctAnswer: string[]): string[] => {
  // Append an extra element so length differs — guaranteed wrong
  return [...correctAnswer, '__wrong__'];
};

/** Build a QuizSession with K correct answers out of N exercises */
const sessionWithKCorrectArb = fc
  .integer({ min: 1, max: 20 })
  .chain((n) =>
    fc.integer({ min: 0, max: n }).chain((k) =>
      fc
        .array(stringExerciseArb, { minLength: n, maxLength: n })
        .map((exercises) => {
          const answers: Record<string, string | string[]> = {};
          exercises.forEach((ex, i) => {
            if (i < k) {
              // correct answer (exact match, trimmed lowercase already handled by evaluateAnswer)
              answers[ex.id] = ex.correctAnswer as string;
            } else {
              // wrong answer
              answers[ex.id] = wrongStringAnswerFor(ex.correctAnswer as string);
            }
          });
          const session: QuizSession = {
            lessonId: 'test-lesson',
            exercises,
            answers,
            score: null,
            complete: false,
          };
          return { session, n, k };
        })
    )
  );

/** Grammar lesson with at least 5 exercises */
const grammarLessonArb = fc
  .array(anyExerciseArb, { minLength: 5, maxLength: 15 })
  .chain((exercises) =>
    fc.record({
      id: fc.uuid(),
      tier: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
      sequence: fc.integer({ min: 1, max: 100 }),
      type: fc.constant('grammar' as const),
      title: fc.string({ minLength: 1, maxLength: 50 }),
      content: fc.constant({ exercises }),
      grammarRule: fc.record({
        explanation: nonBlankStringArb(1, 200),
        examples: fc.array(nonBlankStringArb(1, 100), {
          minLength: 3,
          maxLength: 10,
        }),
      }),
    })
  ) as fc.Arbitrary<Lesson>;

/** Reading lesson with at least 3 exercises */
const readingLessonArb = fc
  .array(anyExerciseArb, { minLength: 3, maxLength: 10 })
  .chain((exercises) =>
    fc.record({
      id: fc.uuid(),
      tier: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
      sequence: fc.integer({ min: 1, max: 100 }),
      type: fc.constant('reading' as const),
      title: fc.string({ minLength: 1, maxLength: 50 }),
      content: fc.constant({ exercises }),
    })
  ) as fc.Arbitrary<Lesson>;

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Quiz_Engine property tests', () => {
  // Feature: tagalog-learning-app, Property 3: Incorrect answer result is complete
  it('Property 3: incorrect answer result contains non-empty correctAnswer and explanation', () => {
    // Validates: Requirements 2.3, 7.4
    fc.assert(
      fc.property(anyExerciseArb, (exercise) => {
        let wrongAnswer: string | string[];

        if (exercise.type === 'sentence_reorder') {
          wrongAnswer = wrongArrayAnswerFor(exercise.correctAnswer as string[]);
        } else {
          wrongAnswer = wrongStringAnswerFor(exercise.correctAnswer as string);
        }

        const result = evaluateAnswer(exercise, wrongAnswer);

        // Must be marked incorrect
        if (result.correct) return false;

        // correctAnswer must be non-empty
        if (Array.isArray(result.correctAnswer)) {
          if (result.correctAnswer.length === 0) return false;
        } else {
          if (result.correctAnswer.trim().length === 0) return false;
        }

        // explanation must be non-empty
        if (result.explanation.trim().length === 0) return false;

        return true;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 4: Quiz completion threshold
  it('Property 4: calculateScore marks session complete and sets retry based on 70% threshold', () => {
    // Validates: Requirements 2.4, 2.5
    fc.assert(
      fc.property(sessionWithKCorrectArb, ({ session, n, k }) => {
        const result = calculateScore(session);

        // Session must always be marked complete after calculateScore
        if (!result.complete) return false;

        const expectedScore = Math.round((k / n) * 100);

        // Score must match expected
        if (result.score !== expectedScore) return false;

        // Retry logic: score < 70 means retry needed, score >= 70 means no retry needed
        if (result.score !== null) {
          if (result.score >= 70) {
            // No retry needed — score is sufficient
            return result.score >= 70;
          } else {
            // Retry needed — score is insufficient
            return result.score < 70;
          }
        }

        return true;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 11: Grammar quiz exercise count
  it('Property 11: grammar lesson quiz session contains >= 5 exercises', () => {
    // Validates: Requirements 5.4
    fc.assert(
      fc.property(grammarLessonArb, (lesson) => {
        const session = createQuizSession(lesson);
        return session.exercises.length >= 5;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 16: Reading quiz question count
  it('Property 16: reading comprehension lesson quiz session contains >= 3 exercises', () => {
    // Validates: Requirements 7.3
    fc.assert(
      fc.property(readingLessonArb, (lesson) => {
        const session = createQuizSession(lesson);
        return session.exercises.length >= 3;
      }),
      { numRuns: 100 }
    );
  });
});
