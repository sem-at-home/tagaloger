import { useState } from 'react';
import type { Exercise, AnswerResult } from '../../types';

interface Props {
  exercise: Exercise;
  onSubmit: (answer: string[]) => void;
  result: AnswerResult | null;
  disabled: boolean;
}

export default function SentenceReorder({ exercise, onSubmit, result, disabled }: Props) {
  const wordBank = exercise.options ?? [];
  const [selected, setSelected] = useState<string[]>([]);
  // Track available words (allow duplicates by index)
  const [available, setAvailable] = useState<string[]>([...wordBank]);

  function addWord(word: string, idx: number) {
    if (disabled) return;
    const newAvailable = [...available];
    newAvailable.splice(idx, 1);
    setAvailable(newAvailable);
    setSelected([...selected, word]);
  }

  function removeWord(word: string, idx: number) {
    if (disabled) return;
    const newSelected = [...selected];
    newSelected.splice(idx, 1);
    setSelected(newSelected);
    setAvailable([...available, word]);
  }

  function handleSubmit() {
    if (selected.length > 0) onSubmit(selected);
  }

  return (
    <div className="exercise sentence-reorder">
      <p className="exercise-prompt">{exercise.prompt}</p>

      <div className="sr-selected" aria-label="Your sentence">
        {selected.length === 0 ? (
          <span className="sr-placeholder">Click words below to build your sentence</span>
        ) : (
          selected.map((word, idx) => (
            <button
              key={`${word}-${idx}`}
              className="word-chip selected"
              onClick={() => removeWord(word, idx)}
              disabled={disabled}
              aria-label={`Remove word: ${word}`}
            >
              {word}
            </button>
          ))
        )}
      </div>

      <div className="sr-bank" aria-label="Word bank">
        {available.map((word, idx) => (
          <button
            key={`${word}-${idx}`}
            className="word-chip available"
            onClick={() => addWord(word, idx)}
            disabled={disabled}
            aria-label={`Add word: ${word}`}
          >
            {word}
          </button>
        ))}
      </div>

      {!disabled && (
        <button
          className="btn-submit"
          onClick={handleSubmit}
          disabled={selected.length === 0}
        >
          Submit
        </button>
      )}

      {result && (
        <div className={`feedback ${result.correct ? 'feedback-correct' : 'feedback-incorrect'}`}>
          {result.correct ? (
            <p>Correct!</p>
          ) : (
            <>
              <p>Incorrect. Correct order: <strong>{(result.correctAnswer as string[]).join(' ')}</strong></p>
              <p className="explanation">{result.explanation}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
