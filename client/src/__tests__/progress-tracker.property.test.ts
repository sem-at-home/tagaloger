import { beforeEach, describe, it, vi } from 'vitest';
import * as fc from 'fast-check';
import {
  initProgressState,
  getTierCompletion,
  persistProgress,
  loadProgress,
} from '../services/progressTracker';
import type { Lesson, LessonStatus, ProgressState } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const lessonStatusArb = fc.constantFrom<LessonStatus>(
  'not_started',
  'in_progress',
  'complete'
);

const progressStateArb: fc.Arbitrary<ProgressState> = fc.record({
  learnerProfile: fc.record({
    startingLevel: fc.constantFrom<'A2' | 'B1' | 'B2'>('A2', 'B1', 'B2'),
    createdAt: fc.constant(new Date().toISOString()),
  }),
  lessonStatuses: fc.dictionary(fc.uuid(), lessonStatusArb),
  tierCompletion: fc.record({
    A2: fc.integer({ min: 0, max: 100 }),
    B1: fc.integer({ min: 0, max: 100 }),
    B2: fc.integer({ min: 0, max: 100 }),
  }),
  vocabularyCount: fc.integer({ min: 0, max: 1000 }),
  quizScores: fc.dictionary(fc.uuid(), fc.integer({ min: 0, max: 100 })),
});

const invalidJsonArb = fc.oneof(
  fc.constant('not json'),
  fc.constant('{invalid}'),
  fc.constant('null'),
  fc.constant('undefined'),
  fc
    .string({ minLength: 1, maxLength: 50 })
    .filter((s) => {
      try {
        JSON.parse(s);
        return false;
      } catch {
        return true;
      }
    }),
);

// Arbitrary for a Lesson (minimal fields needed for progress tracker)
const tierArb = fc.constantFrom<'A2' | 'B1' | 'B2'>('A2', 'B1', 'B2');

const lessonArb: fc.Arbitrary<Lesson> = fc.record({
  id: fc.uuid(),
  tier: tierArb,
  sequence: fc.integer({ min: 1, max: 100 }),
  type: fc.constantFrom<'vocabulary' | 'grammar' | 'reading' | 'conversation'>(
    'vocabulary',
    'grammar',
    'reading',
    'conversation'
  ),
  title: fc.string({ minLength: 1, maxLength: 30 }),
  content: fc.record({
    introduction: fc.constant('A'.repeat(50)),
    exercises: fc.constant([]),
  }),
});

// ─── localStorage mock ───────────────────────────────────────────────────────

function makeLocalStorageMock() {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    get length() { return Object.keys(store).length; },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Progress_Tracker property tests', () => {
  beforeEach(() => {
    const mock = makeLocalStorageMock();
    vi.stubGlobal('localStorage', mock);
  });

  // Feature: tagalog-learning-app, Property 12: Progress tracker covers all lessons
  describe('Property 12: Progress tracker covers all lessons', () => {
    // Validates: Requirements 6.1

    it('initProgressState produces a lessonStatuses entry for every lesson ID', () => {
      fc.assert(
        fc.property(
          fc.constantFrom<'A2' | 'B1' | 'B2'>('A2', 'B1', 'B2'),
          fc.array(lessonArb, { minLength: 0, maxLength: 30 }),
          (level, lessons) => {
            const state = initProgressState(level, lessons);
            const statusKeys = Object.keys(state.lessonStatuses);
            return lessons.every((lesson) => statusKeys.includes(lesson.id));
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: tagalog-learning-app, Property 13: Tier completion percentage accuracy
  describe('Property 13: Tier completion percentage accuracy', () => {
    // Validates: Requirements 6.2

    it('getTierCompletion returns (completedCount / total) * 100 rounded to nearest integer', () => {
      fc.assert(
        fc.property(
          tierArb,
          fc.array(lessonArb, { minLength: 1, maxLength: 20 }),
          (tier, allLessons) => {
            // Ensure at least one lesson belongs to the chosen tier
            const tierLessons = allLessons.filter((l) => l.tier === tier);
            if (tierLessons.length === 0) return true; // skip degenerate case

            // Build a progress state with known statuses for tier lessons
            const lessonStatuses: Record<string, LessonStatus> = {};
            let expectedComplete = 0;

            for (const lesson of allLessons) {
              // Alternate complete / not_started for tier lessons
              const status: LessonStatus =
                lesson.tier === tier && lesson.sequence % 2 === 0
                  ? 'complete'
                  : 'not_started';
              lessonStatuses[lesson.id] = status;
              if (lesson.tier === tier && status === 'complete') {
                expectedComplete++;
              }
            }

            const state: ProgressState = {
              learnerProfile: { startingLevel: 'A2', createdAt: new Date().toISOString() },
              lessonStatuses,
              tierCompletion: { A2: 0, B1: 0, B2: 0 },
              vocabularyCount: 0,
              quizScores: {},
            };

            const result = getTierCompletion(state, tier, allLessons);
            const expected = Math.round((expectedComplete / tierLessons.length) * 100);
            return result === expected;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: tagalog-learning-app, Property 14: Progress persistence round trip
  describe('Property 14: Progress persistence round trip', () => {
    // Validates: Requirements 6.4

    it('persistProgress then loadProgress returns a structurally equivalent state', () => {
      fc.assert(
        fc.property(progressStateArb, (state) => {
          localStorage.clear();
          persistProgress(state, 'tagalog');
          const loaded = loadProgress('tagalog');

          if (loaded === null) return false;

          // Check structural equivalence for all key fields
          const sameStatuses =
            JSON.stringify(loaded.lessonStatuses) ===
            JSON.stringify(state.lessonStatuses);
          const sameTierCompletion =
            JSON.stringify(loaded.tierCompletion) ===
            JSON.stringify(state.tierCompletion);
          const sameVocabCount = loaded.vocabularyCount === state.vocabularyCount;
          const sameQuizScores =
            JSON.stringify(loaded.quizScores) === JSON.stringify(state.quizScores);

          return sameStatuses && sameTierCompletion && sameVocabCount && sameQuizScores;
        }),
        { numRuns: 100 }
      );
    });
  });

  // Feature: tagalog-learning-app, Property 15: Corrupted storage yields fresh state
  describe('Property 15: Corrupted storage yields fresh state', () => {
    // Validates: Requirements 6.5

    it('loadProgress returns null for any invalid/malformed localStorage value', () => {
      fc.assert(
        fc.property(invalidJsonArb, (invalidString) => {
          localStorage.clear();
          localStorage.setItem('tla_progress_tagalog', invalidString);
          const result = loadProgress('tagalog');
          return result === null;
        }),
        { numRuns: 100 }
      );
    });
  });
});
