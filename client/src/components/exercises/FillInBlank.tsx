import { useState } from 'react';
import type { Exercise, AnswerResult } from '../../types';

interface Props {
  exercise: Exercise;
  onSubmit: (answer: string) => void;
  result: AnswerResult | null;
  disabled: boolean;
}

export default function FillInBlank({ exercise, onSubmit, result, disabled }: Props) {
  const [value, setValue] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  }

  return (
    <div className="exercise fill-in-blank">
      <p className="exercise-prompt">{exercise.prompt}</p>
      <form onSubmit={handleSubmit} className="fib-form">
        <input
          type="text"
          className="fib-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={disabled}
          placeholder="Type your answer…"
          aria-label="Your answer"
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
