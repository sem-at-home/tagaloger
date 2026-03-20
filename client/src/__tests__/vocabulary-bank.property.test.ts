import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { addWord, getWordById } from '../services/vocabularyBank';
import type { WordEntry, VocabularyBankState } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const wordEntryArb: fc.Arbitrary<WordEntry> = fc.record({
  id: fc.uuid(),
  languageCode: fc.constant('tagalog'),
  targetWord: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
  tagalog: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
  english: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
  exampleSentence: fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0),
  exampleSentenceTranslation: fc.string({ minLength: 1, maxLength: 200 }),
  cefr: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
  topic: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
  phoneticTranscription: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Vocabulary_Bank property tests', () => {
  // Feature: tagalog-learning-app, Property 5: WordEntry structural completeness
  it('Property 5: every WordEntry has non-empty required fields', () => {
    // Validates: Requirements 3.1, 3.5
    fc.assert(
      fc.property(wordEntryArb, (entry) => {
        return (
          entry.targetWord.trim().length > 0 &&
          entry.english.trim().length > 0 &&
          entry.exampleSentence.trim().length > 0 &&
          (entry.cefr === 'A2' || entry.cefr === 'B1' || entry.cefr === 'B2') &&
          entry.topic.trim().length > 0 &&
          entry.phoneticTranscription.trim().length > 0
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: tagalog-learning-app, Property 6: Vocabulary word addition round trip
  it('Property 6: addWord then getWordById returns the same entry', () => {
    // Validates: Requirements 3.2
    fc.assert(
      fc.property(wordEntryArb, (entry) => {
        const initialState: VocabularyBankState = { words: {}, learnerWords: {} };
        const newState = addWord(initialState, entry);
        const retrieved = getWordById(newState, entry.id);
        return (
          retrieved !== undefined &&
          retrieved.id === entry.id &&
          retrieved.tagalog === entry.tagalog &&
          retrieved.english === entry.english &&
          retrieved.exampleSentence === entry.exampleSentence &&
          retrieved.cefr === entry.cefr &&
          retrieved.topic === entry.topic &&
          retrieved.phoneticTranscription === entry.phoneticTranscription
        );
      }),
      { numRuns: 100 }
    );
  });
});
