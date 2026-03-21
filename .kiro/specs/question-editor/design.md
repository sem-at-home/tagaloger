# Design Document: Question Editor

## Overview

The question editor feature adds the ability for users to modify individual exercises within lessons and persist those changes locally in the browser using IndexedDB. The system follows a "local overlay" pattern: static lesson JSON remains untouched, and user edits are stored in a separate IndexedDB database. At lesson load time, the system merges edits on top of the original data, producing the final lesson content the user sees.

Key design decisions:
- **IndexedDB over localStorage**: Exercises are structured objects that benefit from IndexedDB's object store model. IndexedDB also handles larger data volumes and provides transactional writes.
- **Overlay merge at load time**: Rather than duplicating entire lessons, we store only the edited exercises. This keeps storage minimal and makes reset trivial (just delete the record).
- **Validation at the editor layer**: Validation runs in the editor component before any write to IndexedDB, ensuring the database never contains invalid exercises.

## Architecture

```mermaid
graph TD
    subgraph Browser Storage
        IDB[(IndexedDB<br/>question-editor-db)]
    end

    subgraph Static Content
        JSON["/api/content/.../lessons/"]
    end

    subgraph Services
        EES[exerciseEditStore.ts]
        LM[lessonManager.ts]
        MERGE[mergeExerciseEdits]
    end

    subgraph UI Components
        LP[LessonPlayer]
        EO[EditOverlay]
        QE[QuestionEditorForm]
        EX[Exercise Components]
    end

    JSON -->|fetch| LM
    LM -->|static lesson| MERGE
    EES -->|edited exercises| MERGE
    MERGE -->|merged lesson| LP
    LP --> EX
    LP -->|open editor| EO
    EO --> QE
    QE -->|validate & save| EES
    EES -->|read/write| IDB
```

The architecture introduces two new service-level modules and two new UI components:

1. **exerciseEditStore** — a service that wraps IndexedDB operations (init, get, put, delete, getByLessonId)
2. **mergeExerciseEdits** — a pure function that takes a static lesson and a list of edited exercises and returns the merged lesson
3. **EditOverlay** — a modal component that hosts the editor form
4. **QuestionEditorForm** — the form component with type-aware fields and validation

## Components and Interfaces

### New Service: `exerciseEditStore.ts`

```typescript
// client/src/services/exerciseEditStore.ts

export interface ExerciseEditRecord {
  exerciseId: string;       // primary key
  lessonId: string;         // parent lesson ID (indexed)
  exercise: Exercise;       // the full modified Exercise object
  lastModified: string;     // ISO 8601 timestamp
}

/** Initialize the IndexedDB database. Called once at app startup. */
export function initEditDatabase(): Promise<IDBDatabase>;

/** Save or overwrite an edited exercise. */
export function saveExerciseEdit(record: ExerciseEditRecord): Promise<void>;

/** Get a single edit by exercise ID. Returns undefined if not found. */
export function getExerciseEdit(exerciseId: string): Promise<ExerciseEditRecord | undefined>;

/** Get all edits for a given lesson. */
export function getEditsForLesson(lessonId: string): Promise<ExerciseEditRecord[]>;

/** Delete a single edit (used for reset). */
export function deleteExerciseEdit(exerciseId: string): Promise<void>;

/** Check if an exercise has a local edit. */
export function hasEdit(exerciseId: string): Promise<boolean>;
```

### New Pure Function: `mergeExerciseEdits`

```typescript
// client/src/services/mergeExerciseEdits.ts

import type { Lesson } from '../types';
import type { ExerciseEditRecord } from './exerciseEditStore';

/**
 * Produces merged lesson content by replacing exercises that have
 * local edits. Preserves original exercise order.
 */
export function mergeExerciseEdits(
  lesson: Lesson,
  edits: ExerciseEditRecord[]
): Lesson;
```

### New UI Component: `EditOverlay`

```typescript
// client/src/components/EditOverlay.tsx

interface EditOverlayProps {
  exercise: Exercise;
  lessonId: string;
  hasLocalEdit: boolean;
  onSave: (updated: Exercise) => void;
  onReset: () => void;
  onCancel: () => void;
}
```

### New UI Component: `QuestionEditorForm`

```typescript
// client/src/components/QuestionEditorForm.tsx

interface QuestionEditorFormProps {
  exercise: Exercise;
  onSubmit: (updated: Exercise) => void;
  onCancel: () => void;
  showReset: boolean;
  onReset: () => void;
}
```

### Modified: `LessonPlayer.tsx`

The LessonPlayer will be extended to:
- Call `getEditsForLesson` after fetching the static lesson
- Call `mergeExerciseEdits` to produce the displayed lesson
- Render an "Edit" button on each exercise
- Track which exercise IDs have local edits (for the visual indicator)
- Open the `EditOverlay` when the edit button is clicked
- Refresh the displayed exercise after save or reset

## Data Models

### IndexedDB Schema

- **Database name**: `question-editor-db`
- **Version**: 1
- **Object store**: `exercise-edits`
  - **keyPath**: `exerciseId`
  - **Index**: `lessonId` (non-unique) — enables efficient lookup of all edits for a lesson

### ExerciseEditRecord

| Field | Type | Description |
|-------|------|-------------|
| `exerciseId` | `string` | Primary key, matches `Exercise.id` |
| `lessonId` | `string` | The parent lesson's ID |
| `exercise` | `Exercise` | The full modified exercise object (same shape as the existing `Exercise` type) |
| `lastModified` | `string` | ISO 8601 timestamp of the last save |

### Validation Rules (per exercise type)

| Rule | Applies To | Condition |
|------|-----------|-----------|
| Prompt non-empty | All types | `prompt.trim().length > 0` |
| Explanation non-empty | All types | `explanation.trim().length > 0` |
| Options ≥ 2 | `multiple_choice` | `options.length >= 2` |
| correctAnswer in options | `multiple_choice` | `options.includes(correctAnswer)` |
| correctAnswer ≥ 2 words | `sentence_reorder` | `correctAnswer.length >= 2` |
| correctAnswer non-empty string | `fill_in_blank`, `translation` | `typeof correctAnswer === 'string' && correctAnswer.trim().length > 0` |


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Exercise edit round trip

*For any* valid `ExerciseEditRecord`, saving it to the Exercise_Store and then retrieving it by exercise ID should return a record with identical `exerciseId`, `lessonId`, `exercise`, and `lastModified` fields.

**Validates: Requirements 1.2, 1.3**

### Property 2: Overwrite preserves latest edit

*For any* exercise ID and any two distinct `ExerciseEditRecord` values sharing that ID, saving the first then saving the second and then retrieving by that ID should return only the second record's data.

**Validates: Requirements 1.4**

### Property 3: Merge correctness

*For any* lesson and any set of `ExerciseEditRecord` entries, the result of `mergeExerciseEdits` should satisfy: (a) the exercise ID order is identical to the original lesson's exercise order, (b) each exercise whose ID appears in the edit set is replaced by the edited version, and (c) each exercise whose ID does not appear in the edit set is identical to the original.

**Validates: Requirements 2.1, 2.2, 2.3**

### Property 4: Save-unchanged round trip

*For any* lesson, if every exercise is saved to the Exercise_Store without modification and then `mergeExerciseEdits` is called with those records, the resulting lesson content should be deeply equal to the original static lesson content.

**Validates: Requirements 2.4**

### Property 5: Editor fields match exercise type

*For any* exercise, the set of editable fields rendered by the `QuestionEditorForm` should include `prompt`, `correctAnswer`, and `explanation` for all types, plus `options` if and only if the exercise type is `multiple_choice` or `sentence_reorder`.

**Validates: Requirements 3.3**

### Property 6: Validation rejects invalid exercises

*For any* exercise object, the validation function should reject the exercise if: the prompt is empty/whitespace, the explanation is empty/whitespace, a `multiple_choice` exercise has fewer than 2 options or its `correctAnswer` is not in the options list, a `sentence_reorder` exercise has fewer than 2 words in `correctAnswer`, or a `fill_in_blank`/`translation` exercise has an empty/whitespace `correctAnswer`. Conversely, if none of these conditions hold, validation should accept.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 7: Edit then reset restores original

*For any* exercise within a lesson, saving an edited version to the Exercise_Store and then deleting that record (reset) and re-merging should produce a lesson where that exercise is identical to the original static version.

**Validates: Requirements 5.2**

### Property 8: Visual indicator matches edit existence

*For any* lesson and any subset of its exercises that have records in the Exercise_Store, the visual edit indicator should be present on an exercise if and only if that exercise's ID has a corresponding record in the store.

**Validates: Requirements 6.1, 6.2, 6.3**

## Error Handling

| Scenario | Handling |
|----------|----------|
| IndexedDB not available (private browsing, old browser) | `initEditDatabase` rejects with a descriptive error. The app should catch this at startup and show a toast notification explaining that exercise editing is unavailable. Exercise viewing continues to work normally from static data. |
| IndexedDB write failure | `saveExerciseEdit` rejects. The `EditOverlay` catches the error and displays an inline error message: "Save failed. Please try again." The overlay remains open so the user doesn't lose their work. |
| IndexedDB read failure during merge | `getEditsForLesson` rejects. The `LessonPlayer` catches the error, falls back to the unmerged static lesson data, and shows a toast: "Could not load your edits." |
| Validation failure on save | The `QuestionEditorForm` displays inline error messages next to each invalid field. The save button remains disabled until all errors are resolved. No write to IndexedDB occurs. |
| Exercise ID not found during reset | `deleteExerciseEdit` resolves silently (no-op). The overlay closes and the original exercise is shown. |
| Corrupt data in IndexedDB | If a retrieved record fails to parse as a valid `ExerciseEditRecord`, the merge function skips it and uses the original exercise. A console warning is logged. |

## Testing Strategy

### Unit Tests

Unit tests cover specific examples, edge cases, and UI interactions:

- **initEditDatabase**: Verify the database and object store are created (Req 1.1)
- **EditOverlay open/close**: Click "Edit" → overlay opens with pre-populated data; click "Cancel" → overlay closes without saving (Req 3.2, 3.4, 3.5, 3.6)
- **Validation error display**: Submit an invalid exercise → inline error messages appear next to invalid fields (Req 4.6)
- **Reset button visibility**: Overlay for edited exercise shows "Reset to Original"; overlay for unedited exercise hides it (Req 5.1, 5.4)
- **Reset flow**: Click "Reset to Original" → overlay closes, original exercise displayed (Req 5.3)
- **IndexedDB error handling**: Simulate write failure → error message shown to user (Req 1.5)
- **Edit button presence**: Each exercise in LessonPlayer has an "Edit" button (Req 3.1)

### Property-Based Tests

Property-based tests use `fast-check` (already in devDependencies) with a minimum of 100 iterations per test. Each test references its design property.

| Test | Property | Tag |
|------|----------|-----|
| Save then retrieve returns identical record | Property 1 | `Feature: question-editor, Property 1: Exercise edit round trip` |
| Sequential saves keep only the latest | Property 2 | `Feature: question-editor, Property 2: Overwrite preserves latest edit` |
| Merge preserves order and substitutes edits | Property 3 | `Feature: question-editor, Property 3: Merge correctness` |
| Save-all-unchanged then merge equals original | Property 4 | `Feature: question-editor, Property 4: Save-unchanged round trip` |
| Form renders correct fields per exercise type | Property 5 | `Feature: question-editor, Property 5: Editor fields match exercise type` |
| Validation accepts valid and rejects invalid exercises | Property 6 | `Feature: question-editor, Property 6: Validation rejects invalid exercises` |
| Edit then delete then merge restores original | Property 7 | `Feature: question-editor, Property 7: Edit then reset restores original` |
| Indicator presence matches edit set membership | Property 8 | `Feature: question-editor, Property 8: Visual indicator matches edit existence` |

Each property-based test must:
- Run at least 100 iterations (`fc.assert(property, { numRuns: 100 })`)
- Use `fast-check` arbitraries to generate random exercises, lessons, and edit records
- Include a comment tag in the format: `// Feature: question-editor, Property N: <title>`
- Be implemented as a single property-based test per design property
