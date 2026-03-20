import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { updateSRSEntry, getDueWords } from '../services/srs';
import type { SRSEntry, VocabularyBankState, WordEntry } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const srsEntryArb: fc.Arbitrary<SRSEntry> = fc.record({
  wordId: fc.uuid(),
  interval: fc.integer({ min: 1, max: 365 }),
  easeFactor: fc.float({ min: Math.fround(1.3), max: Math.fround(4.0), noNaN: true }),
  repetitions: fc.integer({ min: 0, max: 20 }),
  nextReviewDate: fc.constant('2024-01-01'),
  lastReviewDate: fc.option(fc.constant('2023-12-31'), { nil: null }),
});

// SRSEntry with repetitions >= 2 (for the interval growth invariant)
const srsEntryRep2Arb: fc.Arbitrary<SRSEntry> = fc.record({
  wordId: fc.uuid(),
  interval: fc.integer({ min: 1, max: 365 }),
  easeFactor: fc.float({ min: Math.fround(1.3), max: Math.fround(4.0), noNaN: true }),
  repetitions: fc.integer({ min: 2, max: 20 }),
  nextReviewDate: fc.constant('2024-01-01'),
  lastReviewDate: fc.option(fc.constant('2023-12-31'), { nil: null }),
});

const wordEntryArb: fc.Arbitrary<WordEntry> = fc.record({
  id: fc.uuid(),
  languageCode: fc.constant('tagalog'),
  targetWord: fc.string({ minLength: 1, maxLength: 20 }),
  tagalog: fc.string({ minLength: 1, maxLength: 20 }),
  english: fc.string({ minLength: 1, maxLength: 20 }),
  exampleSentence: fc.string({ minLength: 1, maxLength: 50 }),
  exampleSentenceTranslation: fc.string({ minLength: 1, maxLength: 50 }),
  cefr: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
  topic: fc.string({ minLength: 1, maxLength: 20 }),
  phoneticTranscription: fc.string({ minLength: 1, maxLength: 20 }),
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Spaced_Repetition_System property tests', () => {
  // Feature: tagalog-learning-app, Property 7: SRS interval direction invariant
  describe('Property 7: SRS interval direction invariant', () => {
    // Validates: Requirements 3.3

    it('correct recall (quality >= 3) with repetitions >= 2 does not decrease interval', () => {
      fc.assert(
        fc.property(
          srsEntryRep2Arb,
          fc.integer({ min: 3, max: 5 }) as fc.Arbitrary<0 | 1 | 2 | 3 | 4 | 5>,
          (entry, quality) => {
            const updated = updateSRSEntry(entry, quality as 0 | 1 | 2 | 3 | 4 | 5);
            // For repetitions >= 2: new interval = round(interval * easeFactor)
            // Since easeFactor >= 1.3, new interval >= interval
            return updated.interval >= entry.interval;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('incorrect recall (quality < 3) resets interval to 1 and repetitions to 0', () => {
      fc.assert(
        fc.property(
          srsEntryArb,
          fc.integer({ min: 0, max: 2 }) as fc.Arbitrary<0 | 1 | 2 | 3 | 4 | 5>,
          (entry, quality) => {
            const updated = updateSRSEntry(entry, quality as 0 | 1 | 2 | 3 | 4 | 5);
            return updated.interval === 1 && updated.repetitions === 0;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: tagalog-learning-app, Property 8: SRS due words filter
  describe('Property 8: SRS due words filter', () => {
    // Validates: Requirements 3.4

    it('getDueWords returns only entries with nextReviewDate <= today', () => {
      // Generate a list of SRS entries with varied nextReviewDate values
      const srsEntryWithDateArb = fc.record({
        wordId: fc.uuid(),
        interval: fc.integer({ min: 1, max: 365 }),
        easeFactor: fc.float({ min: Math.fround(1.3), max: Math.fround(4.0), noNaN: true }),
        repetitions: fc.integer({ min: 0, max: 20 }),
        // Dates ranging from 30 days before to 30 days after a fixed "today"
        nextReviewDate: fc.integer({ min: -30, max: 30 }).map((offset) => {
          const d = new Date('2024-06-15');
          d.setDate(d.getDate() + offset);
          return d.toISOString().split('T')[0];
        }),
        lastReviewDate: fc.option(fc.constant('2024-06-01'), { nil: null }),
      });

      fc.assert(
        fc.property(
          fc.array(fc.tuple(wordEntryArb, srsEntryWithDateArb), { minLength: 0, maxLength: 20 }),
          (pairs) => {
            const today = '2024-06-15';

            // Build a VocabularyBankState from the pairs, ensuring wordId matches
            const words: Record<string, WordEntry> = {};
            const learnerWords: Record<string, SRSEntry> = {};

            for (const [wordEntry, srsEntry] of pairs) {
              const id = wordEntry.id;
              words[id] = wordEntry;
              learnerWords[id] = { ...srsEntry, wordId: id };
            }

            const state: VocabularyBankState = { words, learnerWords };
            const due = getDueWords(state, today);

            // Every returned entry must have nextReviewDate <= today
            return due.every((entry) => entry.nextReviewDate <= today);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('getDueWords never returns entries with nextReviewDate > today', () => {
      const srsEntryWithDateArb = fc.record({
        wordId: fc.uuid(),
        interval: fc.integer({ min: 1, max: 365 }),
        easeFactor: fc.float({ min: Math.fround(1.3), max: Math.fround(4.0), noNaN: true }),
        repetitions: fc.integer({ min: 0, max: 20 }),
        nextReviewDate: fc.integer({ min: -30, max: 30 }).map((offset) => {
          const d = new Date('2024-06-15');
          d.setDate(d.getDate() + offset);
          return d.toISOString().split('T')[0];
        }),
        lastReviewDate: fc.option(fc.constant('2024-06-01'), { nil: null }),
      });

      fc.assert(
        fc.property(
          fc.array(fc.tuple(wordEntryArb, srsEntryWithDateArb), { minLength: 0, maxLength: 20 }),
          (pairs) => {
            const today = '2024-06-15';

            const words: Record<string, WordEntry> = {};
            const learnerWords: Record<string, SRSEntry> = {};

            for (const [wordEntry, srsEntry] of pairs) {
              const id = wordEntry.id;
              words[id] = wordEntry;
              learnerWords[id] = { ...srsEntry, wordId: id };
            }

            const state: VocabularyBankState = { words, learnerWords };
            const due = getDueWords(state, today);

            // No returned entry should have nextReviewDate > today
            return !due.some((entry) => entry.nextReviewDate > today);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
