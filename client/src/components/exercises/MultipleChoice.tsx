import type { Exercise, AnswerResult } from '../../types';

interface Props {
  exercise: Exercise;
  onSubmit: (answer: string) => void;
  result: AnswerResult | null;
  disabled: boolean;
}

export default function MultipleChoice({ exercise, onSubmit, result, disabled }: Props) {
  return (
    <div className="exercise multiple-choice">
      <p className="exercise-prompt">{exercise.prompt}</p>
      <div className="mc-options" role="radiogroup" aria-label="Answer options">
        {(exercise.options ?? []).map((option) => {
          let optionClass = 'mc-option';
          if (result) {
            if (option === result.correctAnswer) optionClass += ' correct';
          }
          return (
            <button
              key={option}
              className={optionClass}
              onClick={() => !disabled && onSubmit(option)}
              disabled={disabled}
              role="radio"
              aria-checked={result ? option === result.correctAnswer : undefined}
            >
              {option}
            </button>
          );
        })}
      </div>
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
