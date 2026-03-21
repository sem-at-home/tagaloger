import { useState } from 'react';
import type { Exercise } from '../types';
import { validateExercise } from '../services/exerciseValidation';
import './QuestionEditorForm.css';

interface QuestionEditorFormProps {
  exercise: Exercise;
  onSubmit: (updated: Exercise) => void;
  onCancel: () => void;
  showReset: boolean;
  onReset: () => void;
}

export default function QuestionEditorForm({
  exercise,
  onSubmit,
  onCancel,
  showReset,
  onReset,
}: QuestionEditorFormProps) {
  const [draft, setDraft] = useState<Exercise>(() => ({
    ...exercise,
    options: exercise.options ? [...exercise.options] : undefined,
    correctAnswer: Array.isArray(exercise.correctAnswer)
      ? [...exercise.correctAnswer]
      : exercise.correctAnswer,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = () => {
    const validationErrors = validateExercise(draft);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    onSubmit(draft);
  };

  const updateField = (field: keyof Exercise, value: string | string[] | undefined) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  // --- Options helpers (multiple_choice) ---
  const updateOption = (index: number, value: string) => {
    const newOptions = [...(draft.options ?? [])];
    newOptions[index] = value;
    updateField('options', newOptions);
  };

  const removeOption = (index: number) => {
    const newOptions = (draft.options ?? []).filter((_, i) => i !== index);
    updateField('options', newOptions);
  };

  const addOption = () => {
    updateField('options', [...(draft.options ?? []), '']);
  };

  // --- Word token helpers (sentence_reorder) ---
  const updateWord = (index: number, value: string) => {
    const words = Array.isArray(draft.correctAnswer) ? [...draft.correctAnswer] : [];
    words[index] = value;
    updateField('correctAnswer', words);
  };

  const removeWord = (index: number) => {
    const words = Array.isArray(draft.correctAnswer)
      ? draft.correctAnswer.filter((_, i) => i !== index)
      : [];
    updateField('correctAnswer', words);
  };

  const addWord = () => {
    const words = Array.isArray(draft.correctAnswer) ? [...draft.correctAnswer] : [];
    updateField('correctAnswer', [...words, '']);
  };

  return (
    <div className="question-editor-form" role="form" aria-label="Exercise editor">
      {/* Prompt */}
      <div className="form-group">
        <label htmlFor="editor-prompt">Prompt</label>
        <textarea
          id="editor-prompt"
          value={draft.prompt}
          onChange={(e) => updateField('prompt', e.target.value)}
        />
        {errors.prompt && <span className="field-error" role="alert">{errors.prompt}</span>}
      </div>

      {/* Explanation */}
      <div className="form-group">
        <label htmlFor="editor-explanation">Explanation</label>
        <textarea
          id="editor-explanation"
          value={draft.explanation}
          onChange={(e) => updateField('explanation', e.target.value)}
        />
        {errors.explanation && <span className="field-error" role="alert">{errors.explanation}</span>}
      </div>

      {/* Correct Answer — text input for fill_in_blank / translation */}
      {(draft.type === 'fill_in_blank' || draft.type === 'translation') && (
        <div className="form-group">
          <label htmlFor="editor-correct-answer">Correct Answer</label>
          <input
            id="editor-correct-answer"
            type="text"
            value={typeof draft.correctAnswer === 'string' ? draft.correctAnswer : ''}
            onChange={(e) => updateField('correctAnswer', e.target.value)}
          />
          {errors.correctAnswer && <span className="field-error" role="alert">{errors.correctAnswer}</span>}
        </div>
      )}

      {/* Options list for multiple_choice */}
      {draft.type === 'multiple_choice' && (
        <div className="form-group">
          <label>Options</label>
          <div className="options-list">
            {(draft.options ?? []).map((opt, i) => (
              <div className="option-row" key={i}>
                <input
                  type="text"
                  aria-label={`Option ${i + 1}`}
                  value={opt}
                  onChange={(e) => updateOption(i, e.target.value)}
                />
                <button type="button" onClick={() => removeOption(i)} aria-label={`Remove option ${i + 1}`}>
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="add-option-btn" onClick={addOption}>
            + Add Option
          </button>
          {errors.options && <span className="field-error" role="alert">{errors.options}</span>}

          {/* Correct answer selector for multiple_choice */}
          <div className="form-group" style={{ marginTop: '0.5rem' }}>
            <label htmlFor="editor-mc-correct">Correct Answer</label>
            <select
              id="editor-mc-correct"
              value={typeof draft.correctAnswer === 'string' ? draft.correctAnswer : ''}
              onChange={(e) => updateField('correctAnswer', e.target.value)}
            >
              <option value="">-- Select correct answer --</option>
              {(draft.options ?? []).map((opt, i) => (
                <option key={i} value={opt}>{opt}</option>
              ))}
            </select>
            {errors.correctAnswer && <span className="field-error" role="alert">{errors.correctAnswer}</span>}
          </div>
        </div>
      )}

      {/* Word tokens for sentence_reorder */}
      {draft.type === 'sentence_reorder' && (
        <div className="form-group">
          <label>Words (correct order)</label>
          <div className="options-list">
            {(Array.isArray(draft.correctAnswer) ? draft.correctAnswer : []).map((word, i) => (
              <div className="option-row" key={i}>
                <input
                  type="text"
                  aria-label={`Word ${i + 1}`}
                  value={word}
                  onChange={(e) => updateWord(i, e.target.value)}
                />
                <button type="button" onClick={() => removeWord(i)} aria-label={`Remove word ${i + 1}`}>
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="add-option-btn" onClick={addWord}>
            + Add Word
          </button>
          {errors.correctAnswer && <span className="field-error" role="alert">{errors.correctAnswer}</span>}
        </div>
      )}

      {/* Action buttons */}
      <div className="form-actions">
        <button type="button" className="btn-save" onClick={handleSave}>Save</button>
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
        {showReset && (
          <button type="button" className="btn-reset" onClick={onReset}>Reset to Original</button>
        )}
      </div>
    </div>
  );
}
