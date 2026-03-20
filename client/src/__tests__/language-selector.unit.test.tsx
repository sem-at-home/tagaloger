/**
 * Unit tests for LanguageSelector component
 * Validates: Requirements 6.1, 6.2
 */
import { render, screen, fireEvent } from '@testing-library/react';
import LanguageSelector from '../components/LanguageSelector';
import { SUPPORTED_LANGUAGES } from '../config/languages';
import { LanguageProfile } from '../types/index';

const languages: LanguageProfile[] = SUPPORTED_LANGUAGES;
const activeLanguage = languages[0]; // Tagalog

describe('LanguageSelector', () => {
  it('renders a trigger button with aria-label "Select language"', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: /select language/i })).toBeTruthy();
  });

  it('shows the active language flag and name in the trigger button', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    const button = screen.getByRole('button', { name: /select language/i });
    expect(button.textContent).toContain(activeLanguage.displayName);
  });

  it('dropdown is closed by default', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens dropdown when trigger button is clicked', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('renders all supported languages as options in the dropdown', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(languages.length);

    for (const lang of languages) {
      const option = options.find(o => o.textContent?.includes(lang.displayName));
      expect(option).toBeTruthy();
    }
  });

  it('marks the active language option as aria-selected="true"', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));

    const options = screen.getAllByRole('option');
    const activeOption = options.find(o => o.textContent?.includes(activeLanguage.displayName));
    expect(activeOption?.getAttribute('aria-selected')).toBe('true');
  });

  it('marks non-active language options as aria-selected="false"', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));

    const options = screen.getAllByRole('option');
    const inactiveOptions = options.filter(o => !o.textContent?.includes(activeLanguage.displayName));
    for (const opt of inactiveOptions) {
      expect(opt.getAttribute('aria-selected')).toBe('false');
    }
  });

  it('calls onSelect with the language code when an option is clicked', () => {
    const onSelect = vi.fn();
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={onSelect}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));

    const dutch = languages.find(l => l.code === 'dutch')!;
    const options = screen.getAllByRole('option');
    const dutchOption = options.find(o => o.textContent?.includes(dutch.displayName))!;
    fireEvent.click(dutchOption);

    expect(onSelect).toHaveBeenCalledWith('dutch');
  });

  it('closes the dropdown after selecting a language', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /select language/i }));
    const options = screen.getAllByRole('option');
    fireEvent.click(options[0]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes the dropdown on Escape key', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    const button = screen.getByRole('button', { name: /select language/i });
    fireEvent.click(button);
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(button, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens dropdown on Enter key press on the trigger button', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    const button = screen.getByRole('button', { name: /select language/i });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('opens dropdown on Space key press on the trigger button', () => {
    render(
      <LanguageSelector
        languages={languages}
        activeLanguage={activeLanguage}
        onSelect={() => {}}
      />
    );
    const button = screen.getByRole('button', { name: /select language/i });
    fireEvent.keyDown(button, { key: ' ' });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});
