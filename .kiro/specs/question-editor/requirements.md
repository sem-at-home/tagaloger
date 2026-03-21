# Requirements Document

## Introduction

This feature adds an in-app question editor to the language learning application. Currently, lesson exercises (multiple choice, fill-in-the-blank, sentence reorder, translation) are stored as static JSON files under `content/lessons/`. The question editor allows users to modify individual exercises from within the UI and persist changes to a local browser database (IndexedDB). When a lesson is loaded, the system merges any locally edited exercises on top of the original static content, giving users a seamless editing experience without modifying the source JSON files.

## Glossary

- **Question_Editor**: The UI component that allows a user to view and modify the fields of a single exercise
- **Exercise**: A single question within a lesson, one of four types: multiple_choice, fill_in_blank, translation, or sentence_reorder (as defined by the `Exercise` type)
- **Local_Database**: An IndexedDB database in the browser used to persist exercise edits locally
- **Exercise_Store**: The IndexedDB object store that holds edited exercise records, keyed by exercise ID
- **Lesson_Player**: The existing page component (`LessonPlayer`) that displays lessons and their exercises
- **Lesson_Content**: The combined set of exercises for a lesson, produced by merging static JSON data with any local edits
- **Edit_Overlay**: A modal or inline panel within the Lesson_Player that contains the Question_Editor form fields

## Requirements

### Requirement 1: Local Database for Exercise Edits

**User Story:** As a learner, I want my exercise edits to be saved locally in the browser, so that my changes persist across page reloads without modifying the original lesson files.

#### Acceptance Criteria

1. WHEN the application starts, THE Local_Database SHALL initialize an IndexedDB database named "question-editor-db" with an Exercise_Store object store
2. THE Exercise_Store SHALL store records containing the exercise ID, the parent lesson ID, the full modified Exercise object, and a last-modified ISO timestamp
3. WHEN a user saves an edited exercise, THE Local_Database SHALL write the modified exercise record to the Exercise_Store, keyed by exercise ID
4. WHEN a previously edited exercise is saved again, THE Local_Database SHALL overwrite the existing record for that exercise ID with the new data and updated timestamp
5. IF the IndexedDB write operation fails, THEN THE Local_Database SHALL surface an error message to the user indicating the save did not succeed

### Requirement 2: Merging Edited Exercises into Lesson Content

**User Story:** As a learner, I want my edited exercises to appear automatically when I play a lesson, so that I always see my latest changes without extra steps.

#### Acceptance Criteria

1. WHEN a lesson is loaded in the Lesson_Player, THE Lesson_Content SHALL be produced by fetching the static lesson data and then replacing any exercises whose IDs match records in the Exercise_Store with the locally stored versions
2. THE Lesson_Content merge SHALL preserve the original exercise order defined in the static lesson JSON
3. WHEN no edits exist in the Exercise_Store for a given lesson, THE Lesson_Content SHALL be identical to the static lesson data
4. FOR ALL exercises, loading a lesson then saving all exercises without changes then loading the lesson again SHALL produce Lesson_Content equivalent to the original static data (round-trip property)

### Requirement 3: Edit Overlay UI for Exercises

**User Story:** As a learner, I want to open an editor for any exercise while playing a lesson, so that I can tweak the question text, answers, or options in place.

#### Acceptance Criteria

1. WHILE a lesson is displayed in the Lesson_Player, THE Lesson_Player SHALL show an "Edit" button on each exercise
2. WHEN the user clicks the "Edit" button on an exercise, THE Edit_Overlay SHALL open and display editable form fields pre-populated with the current exercise data
3. THE Edit_Overlay SHALL display the following fields based on exercise type:
   - All types: prompt (text), correctAnswer (text or list), explanation (text)
   - multiple_choice: options (editable list of strings)
   - sentence_reorder: options (editable list of word tokens)
4. THE Edit_Overlay SHALL include a "Save" button and a "Cancel" button
5. WHEN the user clicks "Cancel", THE Edit_Overlay SHALL close without persisting any changes
6. WHEN the user clicks "Save", THE Question_Editor SHALL write the modified exercise to the Local_Database and update the displayed exercise in the Lesson_Player immediately

### Requirement 4: Exercise Field Validation

**User Story:** As a learner, I want the editor to validate my changes before saving, so that I do not accidentally create broken exercises.

#### Acceptance Criteria

1. WHEN the user attempts to save, THE Question_Editor SHALL validate that the prompt field is non-empty
2. WHEN the user attempts to save a multiple_choice exercise, THE Question_Editor SHALL validate that the options list contains at least two items and that the correctAnswer matches one of the options
3. WHEN the user attempts to save a sentence_reorder exercise, THE Question_Editor SHALL validate that the correctAnswer list contains at least two words
4. WHEN the user attempts to save a fill_in_blank or translation exercise, THE Question_Editor SHALL validate that the correctAnswer is a non-empty string
5. WHEN the user attempts to save, THE Question_Editor SHALL validate that the explanation field is non-empty
6. IF any validation rule fails, THEN THE Question_Editor SHALL display an inline error message next to the invalid field and prevent the save operation

### Requirement 5: Reset Exercise to Original

**User Story:** As a learner, I want to undo my edits and restore an exercise to its original content, so that I can revert mistakes.

#### Acceptance Criteria

1. WHILE the Edit_Overlay is open for an exercise that has been previously edited, THE Edit_Overlay SHALL display a "Reset to Original" button
2. WHEN the user clicks "Reset to Original", THE Question_Editor SHALL delete the exercise record from the Exercise_Store and reload the exercise from the static lesson data
3. WHEN the reset completes, THE Edit_Overlay SHALL close and THE Lesson_Player SHALL display the original static exercise content
4. WHILE the Edit_Overlay is open for an exercise that has no local edits, THE Edit_Overlay SHALL hide the "Reset to Original" button

### Requirement 6: Visual Indicator for Edited Exercises

**User Story:** As a learner, I want to see which exercises I have modified, so that I can tell at a glance what has been customized.

#### Acceptance Criteria

1. WHILE a lesson is displayed in the Lesson_Player, THE Lesson_Player SHALL show a visual indicator (such as a badge or icon) on each exercise that has a corresponding record in the Exercise_Store
2. WHEN an exercise is reset to original, THE Lesson_Player SHALL remove the visual indicator from that exercise
3. WHEN an exercise is saved with edits for the first time, THE Lesson_Player SHALL add the visual indicator to that exercise
