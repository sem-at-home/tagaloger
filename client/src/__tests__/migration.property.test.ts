import { beforeEach, describe, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { migrateLocalStorageLegacyKeys } from '../utils/migration';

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

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const progressStateArb = fc.record({
  learnerProfile: fc.record({
    startingLevel: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
    createdAt: fc.date().map((d) => d.toISOString()),
  }),
  lessonStatuses: fc.dictionary(
    fc.string({ minLength: 1 }),
    fc.constantFrom('not_started' as const, 'in_progress' as const, 'complete' as const)
  ),
  tierCompletion: fc.record({
    A2: fc.integer({ min: 0, max: 100 }),
    B1: fc.integer({ min: 0, max: 100 }),
    B2: fc.integer({ min: 0, max: 100 }),
  }),
  vocabularyCount: fc.nat(),
  quizScores: fc.dictionary(fc.string({ minLength: 1 }), fc.integer({ min: 0, max: 100 })),
});

const srsEntryArb = fc.record({
  wordId: fc.string({ minLength: 1 }),
  interval: fc.nat(),
  easeFactor: fc.float({ min: Math.fround(1.3), max: Math.fround(4.0) }),
  repetitions: fc.nat(),
  nextReviewDate: fc.date().map((d) => d.toISOString()),
  lastReviewDate: fc.option(fc.date().map((d) => d.toISOString()), { nil: null }),
});

const wordEntryArb = fc.record({
  id: fc.string({ minLength: 1 }),
  languageCode: fc.string({ minLength: 1 }),
  targetWord: fc.string({ minLength: 1 }),
  english: fc.string({ minLength: 1 }),
  exampleSentence: fc.string({ minLength: 1 }),
  exampleSentenceTranslation: fc.string({ minLength: 1 }),
  cefr: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
  topic: fc.string({ minLength: 1 }),
  phoneticTranscription: fc.string({ minLength: 1 }),
});

const vocabularyBankStateArb = fc.record({
  words: fc.dictionary(fc.string({ minLength: 1 }), wordEntryArb),
  learnerWords: fc.dictionary(fc.string({ minLength: 1 }), srsEntryArb),
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Migration property tests', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeLocalStorageMock());
  });

  // Feature: multi-language-support, Property 7: Legacy progress migration round trip
  it('Property 7: legacy tla_progress is migrated to tla_progress_tagalog and legacy key is removed', () => {
    // Validates: Requirements 8.3
    fc.assert(
      fc.property(progressStateArb, (state) => {
        const serialized = JSON.stringify(state);
        localStorage.setItem('tla_progress', serialized);

        migrateLocalStorageLegacyKeys();

        const migrated = localStorage.getItem('tla_progress_tagalog');
        const legacy = localStorage.getItem('tla_progress');

        // Cleanup
        localStorage.removeItem('tla_progress_tagalog');

        return migrated === serialized && legacy === null;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 8: Legacy vocabulary migration round trip
  it('Property 8: legacy tla_vocabulary is migrated to tla_vocabulary_tagalog and legacy key is removed', () => {
    // Validates: Requirements 8.4
    fc.assert(
      fc.property(vocabularyBankStateArb, (state) => {
        const serialized = JSON.stringify(state);
        localStorage.setItem('tla_vocabulary', serialized);

        migrateLocalStorageLegacyKeys();

        const migrated = localStorage.getItem('tla_vocabulary_tagalog');
        const legacy = localStorage.getItem('tla_vocabulary');

        // Cleanup
        localStorage.removeItem('tla_vocabulary_tagalog');

        return migrated === serialized && legacy === null;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 10: Migration failure preserves legacy data
  it('Property 10: if setItem throws during migration, legacy tla_progress key is preserved', () => {
    // Validates: Requirements 8.5
    fc.assert(
      fc.property(progressStateArb, (state) => {
        const serialized = JSON.stringify(state);

        // Fresh mock where setItem throws for the scoped key
        const store: Record<string, string> = { tla_progress: serialized };
        const failingMock = {
          getItem: vi.fn((key: string) => store[key] ?? null),
          setItem: vi.fn((key: string, value: string) => {
            if (key === 'tla_progress_tagalog') {
              throw new Error('QuotaExceededError');
            }
            store[key] = value;
          }),
          removeItem: vi.fn((key: string) => { delete store[key]; }),
          clear: vi.fn(() => { Object.keys(store).forEach((k) => delete store[k]); }),
          get length() { return Object.keys(store).length; },
          key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
        };
        vi.stubGlobal('localStorage', failingMock);

        migrateLocalStorageLegacyKeys();

        const legacyValue = localStorage.getItem('tla_progress');
        return legacyValue === serialized;
      }),
      { numRuns: 100 }
    );
  });
});
