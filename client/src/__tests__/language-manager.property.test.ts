import { beforeEach, describe, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { SUPPORTED_LANGUAGES } from '../config/languages';
import { createLanguageManager } from '../services/languageManager';
import { getAudioSource } from '../services/audioPlayer';
import { loadProgress, getDashboardData } from '../services/progressTracker';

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

describe('Language_Manager property tests', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeLocalStorageMock());
  });
  // Feature: multi-language-support, Property 1: Language_Profile structural completeness
  it('Property 1: every LanguageProfile has non-empty code, displayName, and ttsLocale', () => {
    // Validates: Requirements 7.3
    fc.assert(
      fc.property(fc.constantFrom(...SUPPORTED_LANGUAGES), (profile) => {
        return (
          typeof profile.code === 'string' && profile.code.length > 0 &&
          typeof profile.displayName === 'string' && profile.displayName.length > 0 &&
          typeof profile.ttsLocale === 'string' && profile.ttsLocale.length > 0
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 2: Content path scoping
  it('Property 2: getContentBasePath returns /{code} for any supported language', () => {
    // Validates: Requirements 2.1, 2.2
    fc.assert(
      fc.property(fc.constantFrom(...SUPPORTED_LANGUAGES.map((l) => l.code)), (code) => {
        const manager = createLanguageManager(code);
        return manager.getContentBasePath() === `/${code}`;
      }),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 3: Storage key scoping
  it('Property 3: progress key equals tla_progress_{code} and vocabulary key equals tla_vocabulary_{code}', () => {
    // Validates: Requirements 3.1, 3.2
    fc.assert(
      fc.property(fc.constantFrom(...SUPPORTED_LANGUAGES.map((l) => l.code)), (code) => {
        const manager = createLanguageManager(code);
        return (
          manager.getProgressKey() === `tla_progress_${code}` &&
          manager.getVocabularyKey() === `tla_vocabulary_${code}`
        );
      }),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 5: TTS locale matches active language
  it('Property 5: getAudioSource returns tts source with lang equal to profile.ttsLocale when no audioFile', () => {
    // Validates: Requirements 5.1, 5.2, 5.3, 5.4
    const speechSynthesisMock = { speak: vi.fn(), cancel: vi.fn(), getVoices: vi.fn(() => []) };
    vi.stubGlobal('speechSynthesis', speechSynthesisMock);

    fc.assert(
      fc.property(
        fc.constantFrom(...SUPPORTED_LANGUAGES),
        fc.record({
          id: fc.string({ minLength: 1 }),
          languageCode: fc.string({ minLength: 1 }),
          targetWord: fc.string({ minLength: 1 }),
          english: fc.string({ minLength: 1 }),
          exampleSentence: fc.string({ minLength: 1 }),
          exampleSentenceTranslation: fc.string({ minLength: 1 }),
          cefr: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
          topic: fc.string({ minLength: 1 }),
          phoneticTranscription: fc.string({ minLength: 1 }),
        }),
        (profile, entry) => {
          const source = getAudioSource(entry, profile.ttsLocale);
          return source.type === 'tts' && source.lang === profile.ttsLocale;
        }
      ),
      { numRuns: 100 }
    );

    vi.unstubAllGlobals();
  });

  // Feature: multi-language-support, Property 9: Corrupted language-scoped storage yields fresh state
  it('Property 9: loadProgress returns null for any corrupted/invalid value stored under tla_progress_{code}', () => {
    // Validates: Requirements 3.5
    fc.assert(
      fc.property(
        fc.constantFrom(...SUPPORTED_LANGUAGES.map((l) => l.code)),
        fc.string().filter((s) => {
          try { JSON.parse(s); return false; } catch { return true; }
        }),
        (code, corrupted) => {
          localStorage.setItem(`tla_progress_${code}`, corrupted);
          const result = loadProgress(code);
          localStorage.removeItem(`tla_progress_${code}`);
          return result === null;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 6: Dashboard data reflects active language
  it('Property 6: getDashboardData reflects currentTier, lastLessonAccessed, and vocabularyCount from ProgressState', () => {
    // Validates: Requirements 6.5
    fc.assert(
      fc.property(
        fc.record({
          learnerProfile: fc.record({
            startingLevel: fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
            createdAt: fc.string(),
          }),
          lessonStatuses: fc.dictionary(fc.string(), fc.constantFrom('not_started' as const, 'in_progress' as const, 'complete' as const)),
          tierCompletion: fc.record({
            A2: fc.nat(100),
            B1: fc.nat(100),
            B2: fc.nat(100),
          }),
          vocabularyCount: fc.nat(),
          quizScores: fc.dictionary(fc.string(), fc.nat(100)),
        }),
        (state) => {
          const dashboard = getDashboardData(state);
          return (
            dashboard.currentTier === state.learnerProfile.startingLevel &&
            dashboard.lastLessonAccessed === null &&
            dashboard.vocabularyCount === state.vocabularyCount
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: multi-language-support, Property 4: Language switch preserves other language state
  it('Property 4: switching language does not overwrite the other language state in localStorage', () => {
    // Validates: Requirements 1.5, 3.3, 3.4
    fc.assert(
      fc.property(
        fc.tuple(
          fc.constantFrom(...SUPPORTED_LANGUAGES),
          fc.constantFrom(...SUPPORTED_LANGUAGES)
        ).filter(([a, b]) => a.code !== b.code),
        fc.string(),
        fc.string(),
        ([langA, langB], valueA, valueB) => {
          // Set a value under language A's progress key
          const keyA = `tla_progress_${langA.code}`;
          const keyB = `tla_progress_${langB.code}`;
          localStorage.setItem(keyA, valueA);

          // Switch to language B and write a different value under B's key
          const manager = createLanguageManager(langA.code);
          manager.setActiveLanguage(langB.code);
          localStorage.setItem(keyB, valueB);

          // Language A's key must still hold the original value
          const result = localStorage.getItem(keyA) === valueA;

          // Cleanup
          localStorage.removeItem(keyA);
          localStorage.removeItem(keyB);

          return result;
        }
      ),
      { numRuns: 100 }
    );
  });
});
