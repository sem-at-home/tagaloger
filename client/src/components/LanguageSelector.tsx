import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { LanguageProfile } from '../types/index';

interface LanguageSelectorProps {
  languages: LanguageProfile[];
  activeLanguage: LanguageProfile;
  onSelect: (code: string) => void;
}

export default function LanguageSelector({ languages, activeLanguage, onSelect }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        listRef.current && !listRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setFocusedIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // Focus the active language item when dropdown opens
  useEffect(() => {
    if (open) {
      const activeIdx = languages.findIndex(l => l.code === activeLanguage.code);
      setFocusedIndex(activeIdx >= 0 ? activeIdx : 0);
    }
  }, [open, languages, activeLanguage.code]);

  // Focus the list item when focusedIndex changes
  useEffect(() => {
    if (open && focusedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll<HTMLLIElement>('[role="option"]');
      items[focusedIndex]?.focus();
    }
  }, [open, focusedIndex]);

  function handleButtonKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(prev => !prev);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setFocusedIndex(-1);
    }
  }

  function handleOptionKeyDown(e: KeyboardEvent<HTMLLIElement>, index: number) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((index + 1) % languages.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((index - 1 + languages.length) % languages.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelect(languages[index].code);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setFocusedIndex(-1);
      buttonRef.current?.focus();
    }
  }

  function handleSelect(code: string) {
    onSelect(code);
    setOpen(false);
    setFocusedIndex(-1);
    buttonRef.current?.focus();
  }

  return (
    <div className="language-selector" style={{ position: 'relative', display: 'inline-block' }}>
      <button
        ref={buttonRef}
        aria-label="Select language"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        onKeyDown={handleButtonKeyDown}
      >
        {activeLanguage.flag && <span aria-hidden="true">{activeLanguage.flag} </span>}
        {activeLanguage.displayName}
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label="Languages"
          style={{ position: 'absolute', listStyle: 'none', margin: 0, padding: 0 }}
        >
          {languages.map((lang, index) => (
            <li
              key={lang.code}
              role="option"
              aria-selected={lang.code === activeLanguage.code}
              tabIndex={-1}
              onClick={() => handleSelect(lang.code)}
              onKeyDown={(e) => handleOptionKeyDown(e, index)}
            >
              {lang.flag && <span aria-hidden="true">{lang.flag} </span>}
              {lang.displayName}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
