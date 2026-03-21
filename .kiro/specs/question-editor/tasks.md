# Implementation Plan: Question Editor

## Overview

Implement a local exercise editing system that stores edits in IndexedDB, merges them at lesson load time, and provides an in-app overlay editor with validation, reset, and visual indicators. The implementation proceeds bottom-up: data layer first, then merge logic, then UI components, and finally integration into LessonPlayer.

## Tasks

- [x] 1. Implement exerciseEditStore service
  - [x] 1.1 Create `client/src/services/exerciseEditStore.ts` with the `ExerciseEditRecord` interface and `initEditDatabase` function
    - Define the `ExerciseEditRecord` type (exerciseId, lessonId, exercise, lastModified)
    - Implement `initEditDatabase()` that opens/creates IndexedDB database `question-editor-db` v1 with `exercise-edits` object store (keyPath: `exerciseId`, index on `lessonId`)
    - _Requirements: 1.1, 1.2_

  - [x] 1.2 Implement CRUD operations in `exerciseEditStore.ts`
    - Implement `saveExerciseEdit(record)` — put record into the object store
    - Implement `getExerciseEdit(exerciseId)` — get single record by key
    - Implement `getEditsForLesson(lessonId)` — query by lessonId index
    - Implement `deleteExerciseEdit(exerciseId)` — delete record by key
    - Implement `hasEdit(exerciseId)` — check existence by key
    - Surface descriptive errors on write failure
    - _Requirements: 1.3, 1.4, 1.5_

  - [x] 1.3 Write property test for exercise edit round trip
    - **Property 1: Exercise edit round trip**
    - **Validates: Requirements 1.2, 1.3**

  - [x] 1.4 Write property test for overwrite preserves latest edit
    - **Property 2: Overwrite preserves latest edit**
    - **Validates: Requirements 1.4**

- [x] 2. Implement mergeExerciseEdits pure function
  - [x] 2.1 Create `client/src/services/mergeExerciseEdits.ts`
    - Implement `mergeExerciseEdits(lesson, edits)` that returns a new Lesson with exercises replaced where edit records exist, preserving original order
    - Skip corrupt/invalid edit records and use original exercise (log console warning)
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 2.2 Write property test for merge correctness
    - **Property 3: Merge correctness**
    - **Validates: Requirements 2.1, 2.2, 2.3**

  - [x] 2.3 Write property test for save-unchanged round trip
    - **Property 4: Save-unchanged round trip**
    - **Validates: Requirements 2.4**

- [x] 3. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement exercise validation and QuestionEditorForm component
  - [x] 4.1 Create validation function in `client/src/services/exerciseValidation.ts`
    - Implement `validateExercise(exercise): Record<string, string>` that returns a map of field names to error messages
    - Validate: prompt non-empty, explanation non-empty, type-specific correctAnswer and options rules per design
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 4.2 Write property test for validation rejects invalid exercises
    - **Property 6: Validation rejects invalid exercises**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

  - [x] 4.3 Create `client/src/components/QuestionEditorForm.tsx`
    - Render editable fields based on exercise type: prompt, correctAnswer, explanation for all types; options list for multiple_choice and sentence_reorder
    - Display inline validation errors next to invalid fields on save attempt
    - Include Save, Cancel, and conditional Reset to Original buttons
    - _Requirements: 3.3, 3.4, 4.6, 5.1, 5.4_

  - [x] 4.4 Write property test for editor fields match exercise type
    - **Property 5: Editor fields match exercise type**
    - **Validates: Requirements 3.3**

- [x] 5. Implement EditOverlay component
  - [x] 5.1 Create `client/src/components/EditOverlay.tsx` and `client/src/components/EditOverlay.css`
    - Render a modal overlay hosting QuestionEditorForm
    - Pre-populate form with current exercise data
    - On Save: validate, write to exerciseEditStore, call onSave callback
    - On Cancel: close without persisting
    - On Reset: delete from exerciseEditStore, call onReset callback, close overlay
    - Show inline error message on IndexedDB write failure ("Save failed. Please try again.")
    - _Requirements: 3.2, 3.4, 3.5, 3.6, 5.2, 5.3, 1.5_

  - [x] 5.2 Write property test for edit then reset restores original
    - **Property 7: Edit then reset restores original**
    - **Validates: Requirements 5.2**

- [x] 6. Integrate into LessonPlayer
  - [x] 6.1 Modify `client/src/pages/LessonPlayer.tsx` to load and merge edits
    - After fetching static lesson, call `getEditsForLesson` and `mergeExerciseEdits` to produce displayed lesson
    - Track set of edited exercise IDs for visual indicators
    - Fall back to unmerged static lesson on IndexedDB read failure (show toast)
    - _Requirements: 2.1, 2.2, 2.3, 6.1_

  - [x] 6.2 Add Edit button and visual indicator to each exercise in LessonPlayer
    - Render an "Edit" button on each exercise
    - Show a visual indicator (badge/icon) on exercises that have local edits
    - Remove indicator on reset, add indicator on first save
    - _Requirements: 3.1, 6.1, 6.2, 6.3_

  - [x] 6.3 Wire EditOverlay into LessonPlayer
    - Open EditOverlay when Edit button is clicked, passing current exercise and lessonId
    - On save callback: update displayed exercise in state, refresh edited IDs set
    - On reset callback: restore original exercise in state, refresh edited IDs set
    - _Requirements: 3.2, 3.5, 3.6, 5.3_

  - [x] 6.4 Write property test for visual indicator matches edit existence
    - **Property 8: Visual indicator matches edit existence**
    - **Validates: Requirements 6.1, 6.2, 6.3**

- [x] 7. Initialize edit database at app startup
  - Call `initEditDatabase()` in `client/src/App.tsx` or `main.tsx` on mount
  - Catch initialization failure and show toast notification that exercise editing is unavailable
  - _Requirements: 1.1_

- [x] 8. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests use `fast-check` (already in devDependencies) with minimum 100 iterations
- Checkpoints ensure incremental validation
