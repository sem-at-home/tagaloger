# Design Document

## Overview

This feature performs a comprehensive overhaul of the Tagalog learning app across four areas:

1. **Simplify exercises to text-input only**: Remove `MultipleChoice`, `SentenceReorder`, and `FillInBlank` components. All exercises use the `Translation` component with a text input field. The `ExerciseType` type is reduced to just `'translation'`.

2. **Tolerant answer validation**: The `evaluateAnswer()` function in `quizEngine.ts` becomes case-insensitive and punctuation-insensitive. Both the submitted answer and correct answer are lowercased, stripped of punctuation, and whitespace-normalized before comparison.

3. **Remove Progress page and AI features**: Delete `ProgressPage.tsx`, `exerciseGeneratorClient.ts`, `verificationService.ts`, and their test files. Remove the `/progress` route and NavBar link. Remove all AI-related UI from `LessonPlayer` (generate button, verification spinner, AI feedback).

4. **Restructure lesson content JSON files**: Convert all exercises in `content/lessons/` to `type: "translation"`, remove `options` fields, and ensure `correctAnswer` is always a string (joining arrays with spaces). Prompts are rephrased so learners type answers rather than select them.

Internal progress tracking (`progressTracker.ts`) and the lesson list status display remain intact.

## Architecture

All changes are client-side. No server or API changes are needed. The lesson JSON files on disk are modified in-place.

```mermaid
graph TD
    subgraph "Deleted"
        D1[MultipleChoice.tsx]
        D2[SentenceReorder.tsx]
        D3[FillInBlank.tsx]
        D4[ProgressPage.tsx + CSS]
        D5[exerciseGeneratorClient.ts]
        D6[verificationService.ts]
        D7[exercise-generator-client.unit.test.ts]
        D8[verification-service.unit.test.ts]
    end

    subgraph "Modified"
        M1[types/index.ts] -->|simplify ExerciseType, Exercise| M1
        M2[quizEngine.ts] -->|case+punctuation insensitive| M2
        M3[exerciseValidation.ts] -->|remove MC/FIB/SR branches| M3
        M4[LessonPlayer.tsx] -->|remove AI, use Translation only| M4
        M5[NavBar.tsx] -->|remove Progress link| M5
        M6[App.tsx] -->|remove /progress route, ProgressPage import| M6
        M7["content/lessons/**/*.json"] -->|convert all exercises| M7
    end

    subgraph "Unchanged"
        U1[progressTracker.ts]
        U2[lessonManager.ts]
        U3[LessonList.tsx]
        U4[Dashboard.tsx]
        U5[Translation.tsx]
    end
```

### Change Summary

| File | Change |
|------|--------|
| `types/index.ts` | `ExerciseType` becomes `'translation'` only; `Exercise.options` removed; `Exercise.correctAnswer` becomes `string` |
| `quizEngine.ts` | `evaluateAnswer()` strips punctuation, lowercases, normalizes whitespace before comparison; remove type-specific branching |
| `exerciseValidation.ts` | Remove `multiple_choice`, `fill_in_blank`, `sentence_reorder` validation branches; validate only `translation` |
| `LessonPlayer.tsx` | Remove imports/usage of `verifyAnswer`, `generateExercise`, AI state, AI UI; remove exercise type branching; use `Translation` for all |
| `NavBar.tsx` | Remove `{ to: '/progress', label: 'Progress' }` from `NAV_LINKS` |
| `App.tsx` | Remove `ProgressPage` import and `/progress` route |
| `content/lessons/**/*.json` | All exercises: `type` → `"translation"`, remove `options`, `correctAnswer` → string, rephrase prompts |
| Deleted files | `MultipleChoice.tsx`, `SentenceReorder.tsx`, `FillInBlank.tsx`, `ProgressPage.tsx`, `ProgressPage.css`, `exerciseGeneratorClient.ts`, `verificationService.ts`, related test files |

## Components and Interfaces

### Modified: `ExerciseType` and `Exercise` in `types/index.ts`

Before:
```typescript
export type ExerciseType = 'multiple_choice' | 'fill_in_blank' | 'translation' | 'sentence_reorder';

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
}
```

After:
```typescript
export type ExerciseType = 'translation';

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  correctAnswer: string;
  explanation: string;
}
```

### Modified: `evaluateAnswer()` in `quizEngine.ts`

Signature unchanged:
```typescript
function evaluateAnswer(exercise: Exercise, submitted: string | string[]): AnswerResult
```

New behavior: Both `correctAnswer` and `submitted` are normalized by:
1. Converting to string (join arrays with spaces if needed for backward compat)
2. Stripping all punctuation characters (anything not a letter, digit, or whitespace)
3. Converting to lowercase
4. Collapsing multiple spaces to single space and trimming

Returns `correct: true` if normalized strings are equal.

### Modified: `AnswerResult` in `types/index.ts`

Remove AI-specific optional fields:
```typescript
export interface AnswerResult {
  correct: boolean;
  correctAnswer: string;
  explanation: string;
}
```

The `confidenceScore`, `feedback`, and `fallbackUsed` fields are removed since AI verification is deleted.

### Modified: `QuizSession` in `types/index.ts`

The `answers` field type simplifies since all answers are strings:
```typescript
export interface QuizSession {
  lessonId: string;
  exercises: Exercise[];
  answers: Record<string, string>;
  score: number | null;
  complete: boolean;
}
```

### Modified: `validateExercise()` in `exerciseValidation.ts`

Only validates `translation` type: prompt non-empty, explanation non-empty, correctAnswer is a non-empty string.

### Modified: `LessonPlayer.tsx`

- Remove imports: `verifyAnswer`, `generateExercise`, `assessProficiency`, `checkLevelTransition`
- Remove state: `generatedExercises`, `generating`, `generateError`, `verifying`, `transitionNotification`
- Remove `handleGenerateExercise()` function
- Simplify `handleAnswer()`: call `evaluateAnswer()` directly, no AI verification
- Remove AI UI from quiz-complete screen (generate button, AI badges, AI feedback)
- Remove "Checking your answer..." indicator
- Remove `result.feedback` display

### Modified: `NavBar.tsx`

Remove the Progress link from `NAV_LINKS`:
```typescript
const NAV_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/lessons', label: 'Lessons' },
  { to: '/vocabulary', label: 'Vocabulary' },
] as const;
```

### Modified: `App.tsx`

Remove `ProgressPage` import and the `/progress` route from `<Routes>`.

### Deleted Components

- `client/src/components/exercises/MultipleChoice.tsx`
- `client/src/components/exercises/SentenceReorder.tsx`
- `client/src/components/exercises/FillInBlank.tsx`
- `client/src/pages/ProgressPage.tsx`
- `client/src/pages/ProgressPage.css`
- `client/src/services/exerciseGeneratorClient.ts`
- `client/src/services/verificationService.ts`
- `client/src/__tests__/exercise-generator-client.unit.test.ts`
- `client/src/__tests__/verification-service.unit.test.ts`

## Data Models

### Lesson JSON Structure (After)

Each exercise in every lesson JSON file follows this structure:

```json
{
  "id": "a2-001-ex-01",
  "type": "translation",
  "prompt": "What is the Tagalog word for 'Good morning'?",
  "correctAnswer": "Magandang umaga",
  "explanation": "'Magandang umaga' literally means 'beautiful morning'..."
}
```

Changes from current format:
- `type` is always `"translation"`
- `options` field is removed entirely
- `correctAnswer` is always a string (arrays are joined with spaces)
- Prompts for former `multiple_choice` exercises are rephrased as open-ended questions
- Prompts for former `sentence_reorder` exercises ask the learner to type the complete sentence

### Answer Normalization Pipeline

```
Input string
  → strip punctuation (remove chars matching /[^\p{L}\p{N}\s]/gu)
  → lowercase
  → collapse whitespace (replace /\s+/g with ' ')
  → trim
  → compare
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Answer normalization equivalence

*For any* two strings `a` and `b`, `evaluateAnswer()` shall return `correct: true` if and only if `normalize(a) === normalize(b)`, where `normalize` strips all punctuation characters, converts to lowercase, collapses multiple spaces to a single space, and trims leading/trailing whitespace.

This combines the case-insensitivity (2.1), punctuation-insensitivity (2.2), and whitespace normalization (2.5) requirements into a single property. The normalization function is the core new behavior of this feature.

**Validates: Requirements 2.1, 2.2, 2.5**

### Property 2: Normalization idempotence

*For any* string `s`, applying the normalization function twice shall produce the same result as applying it once: `normalize(normalize(s)) === normalize(s)`.

This ensures the normalization pipeline is stable and doesn't produce unexpected results when applied to already-normalized input.

**Validates: Requirements 2.1, 2.2, 2.5**

### Property 3: Lesson content structural validity

*For any* exercise in any lesson content JSON file in `content/lessons/`, the exercise shall have `type` equal to `"translation"`, shall not have an `options` field, and `correctAnswer` shall be a string (not an array).

This validates the content migration was performed correctly across all ~100+ lesson files.

**Validates: Requirements 3.6, 3.7, 3.8**

### Property 4: Normalization symmetry

*For any* two strings `a` and `b`, if `evaluateAnswer()` with `correctAnswer = a` and `submitted = b` returns `correct: true`, then `evaluateAnswer()` with `correctAnswer = b` and `submitted = a` shall also return `correct: true`.

This ensures the comparison is symmetric — the order of correct answer vs submitted answer doesn't matter for the equality check.

**Validates: Requirements 2.1, 2.2**

## Error Handling

| Scenario | Handling |
|----------|----------|
| Learner submits empty string | `evaluateAnswer()` compares normalized empty string against correct answer; returns `correct: false` unless correct answer also normalizes to empty |
| Learner submits string of only punctuation | After stripping punctuation, becomes empty/whitespace; compared normally |
| Lesson JSON has legacy `options` field | After migration, this field is removed. If somehow present at runtime, it is ignored since the `Exercise` type no longer includes it |
| Lesson JSON has `correctAnswer` as array | After migration, all are strings. The `evaluateAnswer()` function includes backward-compat logic to join arrays with spaces during the transition |
| Navigating to `/progress` | Route is removed; React Router shows the default route or no match |
| `exerciseGeneratorClient` or `verificationService` imported elsewhere | These files are deleted; any remaining imports will cause build errors caught at compile time |
| localStorage quota exceeded | Existing `persistProgress` error handling is preserved (shows toast warning) |
| Lesson fetch fails | Existing error handling in `LessonPlayer` is preserved (shows error message with retry button) |

## Testing Strategy

### Property-Based Testing

Library: **fast-check** (already used in the project)

Each property test runs a minimum of 100 iterations. Each test is tagged with a comment referencing the design property.

| Property | Test Description |
|----------|-----------------|
| Property 1 | Generate random pairs of strings; normalize both; assert `evaluateAnswer()` returns `correct: true` iff normalized forms are equal. Also generate pairs that differ only in case/punctuation/whitespace and assert they match. |
| Property 2 | Generate random strings; assert `normalize(normalize(s)) === normalize(s)` |
| Property 3 | Load all lesson JSON files from `content/lessons/`; for each exercise, assert `type === "translation"`, `options` is undefined, and `typeof correctAnswer === "string"` |
| Property 4 | Generate random string pairs; when `evaluateAnswer(exercise_a_b)` is correct, assert `evaluateAnswer(exercise_b_a)` is also correct |

Tag format: `Feature: lessons-content-overhaul, Property {N}: {title}`

Each correctness property is implemented by a single property-based test.

### Unit Testing

Unit tests complement property tests for specific examples and edge cases:

- **Example (2.3)**: `evaluateAnswer()` with submitted `"magandang umaga"` and correct `"Magandang umaga!"` returns `correct: true`
- **Example (2.4)**: `evaluateAnswer()` with submitted `"Ano ang pangalan mo"` and correct `"Ano ang pangalan mo?"` returns `correct: true`
- **Edge case**: Submitted answer is empty string
- **Edge case**: Submitted answer is only punctuation characters
- **Edge case**: Correct answer contains Unicode characters (Tagalog words with special characters)
- **Example (4.2)**: NavBar does not render a "Progress" link
- **Example (6.4)**: LessonPlayer quiz-complete screen does not render "Generate More Practice" button

### Test Configuration

- Test runner: Vitest (already configured)
- Environment: jsdom (already configured)
- Property test iterations: 100 minimum per property
- Test file: `client/src/__tests__/lessons-content-overhaul.property.test.ts`
