import { useState } from 'react';
import type { Exercise } from '../types';
import QuestionEditorForm from './QuestionEditorForm';
import { saveExerciseEdit, deleteExerciseEdit } from '../services/exerciseEditStore';
import './EditOverlay.css';

interface EditOverlayProps {
  exercise: Exercise;
  lessonId: string;
  hasLocalEdit: boolean;
  onSave: (updated: Exercise) => void;
  onReset: () => void;
  onCancel: () => void;
}

export default function EditOverlay({
  exercise,
  lessonId,
  hasLocalEdit,
  onSave,
  onReset,
  onCancel,
}: EditOverlayProps) {
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (updated: Exercise) => {
    try {
      setError(null);
      await saveExerciseEdit({
        exerciseId: updated.id,
        lessonId,
        exercise: updated,
        lastModified: new Date().toISOString(),
      });
      onSave(updated);
    } catch {
      setError('Save failed. Please try again.');
    }
  };

  const handleReset = async () => {
    try {
      await deleteExerciseEdit(exercise.id);
      onReset();
    } catch {
      setError('Save failed. Please try again.');
    }
  };

  return (
    <div className="edit-overlay-backdrop" onClick={onCancel} role="dialog" aria-modal="true" aria-label="Edit exercise">
      <div className="edit-overlay-panel" onClick={(e) => e.stopPropagation()}>
        <h2 className="edit-overlay-title">Edit Exercise</h2>
        {error && <div className="edit-overlay-error" role="alert">{error}</div>}
        <QuestionEditorForm
          exercise={exercise}
          onSubmit={handleSubmit}
          onCancel={onCancel}
          showReset={hasLocalEdit}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
