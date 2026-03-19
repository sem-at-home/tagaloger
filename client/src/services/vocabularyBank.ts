import type { WordEntry, VocabularyBankState, SRSEntry } from '../types';

const STORAGE_KEY = 'tla_vocabulary';

export async function loadVocabulary(): Promise<Record<string, WordEntry>> {
  const response = await fetch('/api/content/vocabulary');
  if (!response.ok) {
    throw new Error(`Failed to load vocabulary: ${response.statusText}`);
  }
  return response.json() as Promise<Record<string, WordEntry>>;
}

export function addWord(state: VocabularyBankState, entry: WordEntry): VocabularyBankState {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  const srsEntry: SRSEntry = {
    wordId: entry.id,
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewDate: today,
    lastReviewDate: null,
  };

  return {
    words: entry.id in state.words
      ? state.words
      : { ...state.words, [entry.id]: entry },
    learnerWords: { ...state.learnerWords, [entry.id]: srsEntry },
  };
}

export function getWordById(state: VocabularyBankState, id: string): WordEntry | undefined {
  return state.words[id];
}

export function persistVocabularyState(state: VocabularyBankState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadVocabularyState(): VocabularyBankState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { words: {}, learnerWords: {} };
    }
    return JSON.parse(raw) as VocabularyBankState;
  } catch {
    return { words: {}, learnerWords: {} };
  }
}
