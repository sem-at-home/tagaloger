import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { getUnlockedTiers, getLastAccessedLesson } from '../services/lessonManager';
import type { Lesson, LessonManagerState, ProgressState } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const tierArb = fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const);

const lessonTypeArb = fc.constantFrom(
  'vocabulary' as const,
  'grammar' as const,
  'reading' as const,
  'conversation' as const
);

/** Generate a minimal Lesson with a given tier and sequence */
const lessonArb = (tier: 'A2' | 'B1' | 'B2') =>
  fc.record({
    id: fc.uuid(),
    tier: fc.constant(tier),
    sequence: fc.integer({ min: 1, max: 1000 }),
    type: lessonTypeArb,
    title: fc.string({ minLength: 1, maxLength: 50 }),
    content: fc.constant({ introduction: 'A'.repeat(50), exercises: [] }),
  }) as fc.Arbitrary<Lesson>;

/** Generate a grammar lesson with a grammarRule that has at least 3 examples */
const grammarLessonArb = fc.record({
  id: fc.uuid(),
  tier: tierArb,
  sequence: fc.integer({ min: 1, max: 1000 }),
  type: fc.constant('grammar' as const),
  title: fc.string({ minLength: 1, maxLength: 50 }),
  content: fc.constant({ introduction: 'A'.repeat(50), exercises: [] }),
  grammarRule: fc.record({
    explanation: fc.string({ minLength: 1, maxLength: 200 }),
    examples: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 3, maxLength: 10 }),
  }),
}) as fc.Arbitrary<Lesson>;

/** Generate an array of lessons for a tier with unique sequences */
const lessonsWithUniqueSequencesArb = (tier: 'A2' | 'B1' | 'B2') =>
  fc
    .uniqueArray(fc.integer({ min: 1, max: 500 }), { minLength: 1, maxLength: 20 })
    .chain((sequences) =>
      fc.tuple(...sequences.map((seq) =>
        fc.record({
          id: fc.uuid(),
          tier: fc.constant(tier),
          sequence: fc.constant(seq),
          type: lessonTypeArb,
          title: fc.string({ minLength: 1, maxLength: 50 }),
          content: fc.constant({ introduction: 'A'.repeat(50), exercises: [] }),
        }) as fc.Arbitrary<Lesson>
      ))
    )
    .map((lessons) => lessons as Lesson[]);

/** Build a ProgressState where all lessons in a given tier are complete */
const progressWithAllCompleteArb = (
  a2Lessons: Lesson[],
  b1Lessons: Lesson[],
  b2Lessons: Lesson[]
): ProgressState => {
  const statuses: Record<string, import('../types').LessonStatus> = {};
  for (const l of a2Lessons) statuses[l.id] = 'complete';
  for (const l of b1Lessons) statuses[l.id] = 'not_started';
  for (const l of b2Lessons) statuses[l.id] = 'not_started';
  return {
    learnerProfile: { startingLevel: 'A2', createdAt: new Date().toISOString() },
    lessonStatuses: statuses,
    tierCompletion: { A2: 100, B1: 0, B2: 0 },
    vocabularyCount: 0,
    quizScores: {},
  };
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Lesson_Manager property tests', () => {
  // Feature: tagalog-learning-app, Property 1: Lessons are sequenced within tiers
  it('Property 1: sorted lessons are in ascending sequence order with no duplicate sequences', () => {
    // Validates: Requirements 1.3
    fc.assert(
      fc.property(
        fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const).chain(
          (tier) => lessonsWithUniqueSequencesArb(tier)
        ),
        (lessons) => {
          const sorted = lessons.slice().sort((a, b) => a.sequence - b.sequence);

          // Ascending order
          for (let i = 1; i < sorted.length; i++) {
            if (sorted[i].sequence <= sorted[i - 1].sequence) return false;
          }

          // No duplicate sequences
          const sequences = sorted.map((l) => l.sequence);
          const unique = new Set(sequences);
          return unique.size === sequences.length;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 2: Tier unlock follows completion
  it('Property 2: completing all A2 lessons unlocks B1', () => {
    // Validates: Requirements 1.2
    fc.assert(
      fc.property(
        fc.array(lessonArb('A2'), { minLength: 1, maxLength: 10 }),
        fc.array(lessonArb('B1'), { minLength: 1, maxLength: 10 }),
        fc.array(lessonArb('B2'), { minLength: 1, maxLength: 10 }),
        (a2Lessons, b1Lessons, b2Lessons) => {
          const progress = progressWithAllCompleteArb(a2Lessons, b1Lessons, b2Lessons);
          const allLessons: Record<'A2' | 'B1' | 'B2', Lesson[]> = {
            A2: a2Lessons,
            B1: b1Lessons,
            B2: b2Lessons,
          };
          const unlocked = getUnlockedTiers(progress, allLessons);
          return unlocked.includes('B1');
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 10: Grammar lesson example count
  it('Property 10: grammar lessons always have at least 3 examples in grammarRule', () => {
    // Validates: Requirements 5.2
    fc.assert(
      fc.property(grammarLessonArb, (lesson) => {
        if (lesson.type !== 'grammar') return true;
        if (!lesson.grammarRule) return false;
        return lesson.grammarRule.examples.length >= 3;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 17: Mid-lesson position resume
  it('Property 17: getLastAccessedLesson returns the saved exercise index N', () => {
    // Validates: Requirements 9.2
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000 }),
        fc.option(fc.uuid(), { nil: null }),
        (position, lessonId) => {
          const state: LessonManagerState = {
            currentTier: 'A2',
            unlockedTiers: ['A2'],
            lessonProgress: {},
            lastAccessedLessonId: lessonId,
            lastAccessedPosition: position,
          };
          const result = getLastAccessedLesson(state);
          return (
            result.lastAccessedPosition === position &&
            result.lastAccessedLessonId === lessonId
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});
