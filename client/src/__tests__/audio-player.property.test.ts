import { describe, it, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { getAudioSource } from '../services/audioPlayer';
import type { WordEntry } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const wordEntryArb: fc.Arbitrary<WordEntry> = fc.record({
  id: fc.uuid(),
  languageCode: fc.constant('tagalog'),
  targetWord: fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0),
  tagalog: fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0),
  english: fc.string({ minLength: 1, maxLength: 50 }),
  exampleSentence: fc.string({ minLength: 1, maxLength: 100 }),
  exampleSentenceTranslation: fc.string({ minLength: 1, maxLength: 100 }),
  cefr: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
  topic: fc.string({ minLength: 1, maxLength: 30 }),
  audioFile: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
  phoneticTranscription: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
});

// ─── Tests ───────────────────────────────────────────────────────────────────

// Feature: tagalog-learning-app, Property 9: Audio fallback completeness
describe('Audio_Player property tests', () => {
  describe('Property 9: Audio fallback completeness', () => {
    // Validates: Requirements 4.1, 4.2, 4.4

    describe('when speechSynthesis is NOT available', () => {
      let originalSpeechSynthesis: typeof window.speechSynthesis | undefined;

      beforeEach(() => {
        // Ensure speechSynthesis is absent so we exercise the phonetic fallback
        originalSpeechSynthesis = (window as unknown as Record<string, unknown>)['speechSynthesis'] as typeof window.speechSynthesis | undefined;
        delete (window as unknown as Record<string, unknown>)['speechSynthesis'];
      });

      afterEach(() => {
        if (originalSpeechSynthesis !== undefined) {
          (window as unknown as Record<string, unknown>)['speechSynthesis'] = originalSpeechSynthesis;
        }
      });

      it('getAudioSource always returns a non-null object with a valid type', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return source !== null && source !== undefined;
          }),
          { numRuns: 100 }
        );
      });

      it('getAudioSource always returns one of the three valid types', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return (
              source.type === 'prerecorded' ||
              source.type === 'tts' ||
              source.type === 'phonetic'
            );
          }),
          { numRuns: 100 }
        );
      });

      it('prerecorded type always has a non-empty src', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            if (source.type === 'prerecorded') {
              return typeof source.src === 'string' && source.src.length > 0;
            }
            return true;
          }),
          { numRuns: 100 }
        );
      });

      it('phonetic type always has a non-empty text (phoneticTranscription)', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            if (source.type === 'phonetic') {
              return typeof source.text === 'string' && source.text.length > 0;
            }
            return true;
          }),
          { numRuns: 100 }
        );
      });

      it('entry without audioFile falls back to phonetic when speechSynthesis is absent', () => {
        const noAudioFileArb = wordEntryArb.filter(e => !e.audioFile);
        fc.assert(
          fc.property(noAudioFileArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return source.type === 'phonetic' && source.text.length > 0;
          }),
          { numRuns: 100 }
        );
      });
    });

    describe('when speechSynthesis IS available', () => {
      beforeEach(() => {
        // Stub speechSynthesis so the TTS branch is reachable
        if (!('speechSynthesis' in window)) {
          (window as unknown as Record<string, unknown>)['speechSynthesis'] = {};
        }
      });

      it('getAudioSource always returns a non-null object with a valid type', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return source !== null && source !== undefined;
          }),
          { numRuns: 100 }
        );
      });

      it('getAudioSource always returns one of the three valid types', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return (
              source.type === 'prerecorded' ||
              source.type === 'tts' ||
              source.type === 'phonetic'
            );
          }),
          { numRuns: 100 }
        );
      });

      it('tts type always has a non-empty text', () => {
        fc.assert(
          fc.property(wordEntryArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            if (source.type === 'tts') {
              return typeof source.text === 'string' && source.text.length > 0;
            }
            return true;
          }),
          { numRuns: 100 }
        );
      });

      it('entry without audioFile falls back to tts when speechSynthesis is available', () => {
        const noAudioFileArb = wordEntryArb.filter(e => !e.audioFile);
        fc.assert(
          fc.property(noAudioFileArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return source.type === 'tts' && source.text.length > 0;
          }),
          { numRuns: 100 }
        );
      });
    });

    describe('regardless of environment', () => {
      it('entry with audioFile always returns prerecorded type with non-empty src', () => {
        const withAudioFileArb = wordEntryArb.filter(e => !!e.audioFile);
        fc.assert(
          fc.property(withAudioFileArb, (entry) => {
            const source = getAudioSource(entry, 'fil-PH');
            return (
              source.type === 'prerecorded' &&
              'src' in source &&
              source.src.length > 0
            );
          }),
          { numRuns: 100 }
        );
      });
    });
  });
});
