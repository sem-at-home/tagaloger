/**
 * Unit tests for first-launch flow in LanguageProvider
 * Validates: Requirements 1.2
 */
import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';

// Mock the languageManager service so we control what getSupportedLanguages returns
// and avoid the module-level singleton reading real localStorage
vi.mock('../services/languageManager', () => {
  const mockManager = {
    getSupportedLanguages: () => [
      { code: 'tagalog', displayName: 'Tagalog', ttsLocale: 'fil-PH', flag: '🇵🇭' },
      { code: 'dutch', displayName: 'Dutch', ttsLocale: 'nl-NL', flag: '🇳🇱' },
    ],
    getActiveLanguage: () => ({ code: 'tagalog', displayName: 'Tagalog', ttsLocale: 'fil-PH', flag: '🇵🇭' }),
    setActiveLanguage: vi.fn(),
    getProgressKey: () => 'tla_progress_tagalog',
    getVocabularyKey: () => 'tla_vocabulary_tagalog',
    getContentBasePath: () => '/tagalog',
  };
  return {
    createLanguageManager: () => mockManager,
    default: mockManager,
  };
});

import { LanguageProvider } from '../context/LanguageContext';

describe('LanguageProvider – first-launch flow', () => {
  beforeEach(() => {
    // Stub localStorage to simulate no stored language (first launch)
    vi.stubGlobal('localStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    });
  });

  it('shows the language selection overlay when tla_active_language is not in localStorage', () => {
    render(
      <LanguageProvider>
        <div>Lesson Content</div>
      </LanguageProvider>
    );

    expect(screen.getByText('Choose a Language to Learn')).toBeTruthy();
  });

  it('shows the language selector listbox trigger in the overlay', () => {
    render(
      <LanguageProvider>
        <div>Lesson Content</div>
      </LanguageProvider>
    );

    // The LanguageSelector button should be present in the overlay
    expect(screen.getByRole('button', { name: /select language/i })).toBeTruthy();
  });

  it('does NOT render child content when the first-launch overlay is shown', () => {
    render(
      <LanguageProvider>
        <div>Lesson Content</div>
      </LanguageProvider>
    );

    expect(screen.queryByText('Lesson Content')).toBeNull();
  });

  it('dismisses the overlay and shows child content after selecting a language', () => {
    render(
      <LanguageProvider>
        <div>Lesson Content</div>
      </LanguageProvider>
    );

    // Overlay is shown, child content is hidden
    expect(screen.getByText('Choose a Language to Learn')).toBeTruthy();
    expect(screen.queryByText('Lesson Content')).toBeNull();

    // Open the language dropdown and select a language
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));
    const options = screen.getAllByRole('option');
    fireEvent.click(options[0]);

    // Overlay should be gone, child content should be visible
    expect(screen.queryByText('Choose a Language to Learn')).toBeNull();
    expect(screen.getByText('Lesson Content')).toBeTruthy();
  });
});
