import { useState, useEffect, useRef, useCallback } from 'react';
import type { ReadingPassage, WordEntry } from '../types';
import { getAudioSource, playAudio } from '../services/audioPlayer';
import './ReadingPassageView.css';

interface PopoverState {
  word: string;
  entry: WordEntry;
  top: number;
  left: number;
}

interface ReadingPassageViewProps {
  passage: ReadingPassage;
  /** Set of exercise explanations for answered questions — used to highlight sentences */
  highlightedExplanations?: string[];
}

/**
 * Split passage text into sentences (by . ? !)
 * Returns an array of { text, terminator } objects preserving punctuation.
 */
function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation, keeping the delimiter
  const parts = text.split(/(?<=[.?!])\s+/);
  return parts.filter((s) => s.trim().length > 0);
}

/**
 * Tokenize a sentence into words and non-word tokens (spaces, punctuation).
 */
function tokenize(sentence: string): Array<{ type: 'word' | 'space'; value: string }> {
  const tokens: Array<{ type: 'word' | 'space'; value: string }> = [];
  // Split on word boundaries, keeping separators
  const parts = sentence.split(/(\s+)/);
  for (const part of parts) {
    if (/^\s+$/.test(part)) {
      tokens.push({ type: 'space', value: part });
    } else if (part.length > 0) {
      tokens.push({ type: 'word', value: part });
    }
  }
  return tokens;
}

/**
 * Strip punctuation from a word token to look it up in the wordMap.
 */
function normalizeWord(word: string): string {
  return word.replace(/[.,!?;:"""''()\[\]]/g, '');
}

export default function ReadingPassageView({
  passage,
  highlightedExplanations = [],
}: ReadingPassageViewProps) {
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const sentences = splitIntoSentences(passage.text);

  // Close popover on outside click
  useEffect(() => {
    if (!popover) return;
    function handleClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setPopover(null);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [popover]);

  const handleWordClick = useCallback(
    (word: string, entry: WordEntry, event: React.MouseEvent<HTMLSpanElement>) => {
      event.stopPropagation();
      const rect = (event.target as HTMLElement).getBoundingClientRect();
      const containerRect = containerRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      const top = rect.bottom - containerRect.top + 6;
      const left = Math.min(
        rect.left - containerRect.left,
        containerRect.width - 270
      );

      // Toggle off if same word
      if (popover?.word === word) {
        setPopover(null);
        return;
      }

      setPopover({ word, entry, top, left });
    },
    [popover]
  );

  function handleAudioPlay(entry: WordEntry) {
    const source = getAudioSource(entry, 'fil-PH');
    playAudio(source);
  }

  function isSentenceHighlighted(sentence: string): boolean {
    if (highlightedExplanations.length === 0) return false;
    return highlightedExplanations.some((explanation) => {
      // Check if the sentence contains the explanation text (or vice versa)
      const normalSentence = sentence.trim().toLowerCase();
      const normalExplanation = explanation.trim().toLowerCase();
      return (
        normalSentence.includes(normalExplanation) ||
        normalExplanation.includes(normalSentence.slice(0, 20))
      );
    });
  }

  return (
    <div className="reading-passage" ref={containerRef}>
      <h2>Reading Passage</h2>
      <div className="passage-text">
        {sentences.map((sentence, sIdx) => {
          const highlighted = isSentenceHighlighted(sentence);
          const tokens = tokenize(sentence);

          return (
            <span
              key={sIdx}
              className={`passage-sentence${highlighted ? ' highlighted' : ''}`}
            >
              {tokens.map((token, tIdx) => {
                if (token.type === 'space') {
                  return <span key={tIdx}>{token.value}</span>;
                }
                const normalized = normalizeWord(token.value);
                const entry = passage.wordMap[normalized] ?? passage.wordMap[token.value];
                if (entry) {
                  return (
                    <span
                      key={tIdx}
                      className="passage-word clickable-word"
                      role="button"
                      tabIndex={0}
                      aria-label={`${normalized}: ${entry.english}`}
                      onClick={(e) => handleWordClick(normalized, entry, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleWordClick(normalized, entry, e as unknown as React.MouseEvent<HTMLSpanElement>);
                        }
                      }}
                    >
                      {token.value}
                    </span>
                  );
                }
                return <span key={tIdx} className="passage-word">{token.value}</span>;
              })}
              {sIdx < sentences.length - 1 ? ' ' : ''}
            </span>
          );
        })}

        {popover && (
          <div
            className="word-popover"
            style={{ top: popover.top, left: popover.left }}
            role="tooltip"
          >
            <button
              className="popover-close"
              aria-label="Close"
              onClick={() => setPopover(null)}
            >
              ×
            </button>
            <div className="popover-tagalog">{popover.entry.tagalog}</div>
            {popover.entry.phoneticTranscription && (
              <div className="popover-phonetic">/{popover.entry.phoneticTranscription}/</div>
            )}
            <div className="popover-english">{popover.entry.english}</div>
            <button
              className="popover-audio-btn"
              onClick={() => handleAudioPlay(popover.entry)}
              aria-label={`Play pronunciation for ${popover.entry.tagalog}`}
            >
              🔊 Play
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
