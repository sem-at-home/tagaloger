import { LanguageProfile } from '../types/index';
import { SUPPORTED_LANGUAGES } from '../config/languages';

const STORAGE_KEY = 'tla_active_language';
const DEFAULT_LANGUAGE_CODE = 'tagalog';

// ─── Interface ───────────────────────────────────────────────────────────────

export interface LanguageManager {
  getSupportedLanguages(): LanguageProfile[];
  getActiveLanguage(): LanguageProfile;
  setActiveLanguage(code: string): void;
  getProgressKey(): string;
  getVocabularyKey(): string;
  getContentBasePath(): string;
}

// ─── Implementation ──────────────────────────────────────────────────────────

class LanguageManagerImpl implements LanguageManager {
  private activeCode: string;

  constructor(initialCode?: string) {
    this.activeCode = this.resolveCode(initialCode ?? this.readFromStorage());
  }

  private resolveCode(code: string | null): string {
    if (code && SUPPORTED_LANGUAGES.some((l) => l.code === code)) {
      return code;
    }
    return DEFAULT_LANGUAGE_CODE;
  }

  private readFromStorage(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  getSupportedLanguages(): LanguageProfile[] {
    return SUPPORTED_LANGUAGES;
  }

  getActiveLanguage(): LanguageProfile {
    return SUPPORTED_LANGUAGES.find((l) => l.code === this.activeCode)!;
  }

  setActiveLanguage(code: string): void {
    this.activeCode = this.resolveCode(code);
    try {
      localStorage.setItem(STORAGE_KEY, this.activeCode);
    } catch {
      // quota or security errors — silently ignore
    }
  }

  getProgressKey(): string {
    return `tla_progress_${this.activeCode}`;
  }

  getVocabularyKey(): string {
    return `tla_vocabulary_${this.activeCode}`;
  }

  getContentBasePath(): string {
    return `/${this.activeCode}`;
  }
}

// ─── Factory & Singleton ─────────────────────────────────────────────────────

export function createLanguageManager(initialCode?: string): LanguageManager {
  return new LanguageManagerImpl(initialCode);
}

const languageManager: LanguageManager = createLanguageManager();
export default languageManager;
