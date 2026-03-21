import { useState } from 'react';
import type { Exercise, AnswerResult } from '../../types';

interface Props {
  exercise: Exercise;
  onSubmit: (answer: string) => void;
  result: AnswerResult | null;
  disabled: boolean;
}

export default function Translation({ exercise, onSubmit, result, disabled }: Props) {
  const [value, setValue] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  }

  return (
    <div className="exercise translation">
      <p className="exercise-prompt">{exercise.prompt}</p>
      <form onSubmit={handleSubmit} className="translation-form">
        <textarea
          className="translation-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (value.trim()) onSubmit(value.trim());
            }
          }}
          disabled={disabled}
          placeholder="Type your translation…"
          rows={3}
          aria-label="Your translation"
        />
        {!disabled && (
          <button type="submit" className="btn-submit" disabled={!value.trim()}>
            Submit
          </button>
        )}
      </form>
      {result && (
        <div className={`feedback ${result.correct ? 'feedback-correct' : 'feedback-incorrect'}`}>
          {result.correct ? (
            <p>Correct!</p>
          ) : (
            <>
              <p>Incorrect. Correct answer: <strong>{result.correctAnswer as string}</strong></p>
              <p className="explanation">{result.explanation}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
