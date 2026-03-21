# Design Document

## Overview

This feature makes two targeted changes to the language learning app:

1. **Unlock all tiers**: Remove the tier progression gate so A2, B1, and B2 are all accessible from the start. The `getUnlockedTiers()` function and the `LessonList` component's unlock computation are simplified to always return all three tiers.

2. **Translation-only exercises**: All exercises render as translation exercises (English → target language), regardless of the `type` field stored in lesson data. The `LessonPlayer` renders only the `Translation` component, the `quizEngine` evaluates all answers as string comparisons, and the exercise generator only produces translation-type exercises.

Existing progress tracking, scoring, and lesson completion logic remain intact — only the gating and exercise-type branching are changed.

## Architecture

The changes are confined to the client-side React app. No server/API changes are needed. The data model (lesson JSON files) is untouched — the `type` field on exercises is simply ignored at render and evaluation time.

```mermaid
graph TD
    subgraph "Modified Components"
        A[LessonList.tsx] -->|always unlocked| B[Tier Tabs UI]
        C[LessonPlayer.tsx] -->|render all as| D[Translation Component]
        E[quizEngine.ts] -->|string compare all| F[evaluateAnswer]
        G[exerciseGeneratorClient.ts] -->|translation only| H[generateExercise]
        I[lessonManager.ts] -->|return all tiers| J[getUnlockedTiers]
    end

    subgraph "Unchanged"
        K[progressTracker.ts]
        L[verificationService.ts]
        M[Lesson JSON data]
    end
```

### Change Summary

| File | Change |
|------|--------|
| `lessonManager.ts` | `getUnlockedTiers()` returns `['A2', 'B1', 'B2']` always |
| `LessonList.tsx` | Remove unlock computation; set `unlockedTiers` to all tiers; remove lock icons |
| `LessonPlayer.tsx` | Remove `MultipleChoice`, `FillInBlank`, `SentenceReorder` rendering branches; render only `Translation`; convert `sentence_reorder` correctAnswer arrays to joined strings |
| `quizEngine.ts` | `evaluateAnswer()` treats all types as string comparison; joins array correctAnswers |
| `exerciseGeneratorClient.ts` | Hardcode `exerciseType` to `'translation'`; remove random type selection |
| `Translation.tsx` | No changes needed — already handles the translation UI |

## Components and Interfaces

### Modified: `getUnlockedTiers()` in `lessonManager.ts`

Current signature:
```typescript
function getUnlockedTiers(
  progress: ProgressState,
  allLessons: Record<'A2' | 'B1' | 'B2', Lesson[]>
): ('A2' | 'B1' | 'B2')[]
```

New behavior: Always returns `['A2', 'B1', 'B2']` regardless of arguments. The function signature is preserved for backward compatibility — callers don't need to change.

### Modified: `evaluateAnswer()` in `quizEngine.ts`

Current signature:
```typescript
function evaluateAnswer(
  exercise: Exercise,
  submitted: string | string[]
): AnswerResult
```

New behavior: All exercise types are evaluated as case-insensitive trimmed string comparison. If `correctAnswer` is an array (from `sentence_reorder` data), it is joined with spaces into a single string. The `submitted` value is always treated as a string.

### Modified: `LessonList` component

- `unlockedTiers` state initialized to `['A2', 'B1', 'B2']` and the `useEffect` that computes unlocked tiers based on progress is removed.
- Lock icons and `disabled` state on tier tabs are removed.
- All tier tabs are always clickable.

### Modified: `LessonPlayer` component

- Exercise rendering: only the `<Translation>` component is used for all exercises.
- For exercises where `correctAnswer` is a `string[]`, the answer is joined into a single string before passing to the Translation component.
- The quiz-complete screen also renders generated exercises using only `<Translation>`.
- Imports for `MultipleChoice`, `FillInBlank`, `SentenceReorder` are removed.

### Modified: `generateExercise()` in `exerciseGeneratorClient.ts`

The function signature stays the same, but the caller in `LessonPlayer` always passes `'translation'` as the exercise type. The random type selection logic is removed.

### Unchanged: `Translation` component

The existing `Translation.tsx` component already handles the translation exercise UI correctly — no modifications needed.

## Data Models

No data model changes. The `Exercise` type retains its `type: ExerciseType` field and `correctAnswer: string | string[]` union. The lesson JSON files on disk are not modified.

The key runtime transformation is:
- When `exercise.type === 'sentence_reorder'` and `exercise.correctAnswer` is `string[]`, the system joins it to a single space-separated string for display and comparison purposes.


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: All tiers always unlocked

*For any* `ProgressState` with any combination of tier completion percentages and lesson statuses, `getUnlockedTiers()` shall return `['A2', 'B1', 'B2']`.

**Validates: Requirements 2.1, 2.3**

### Property 2: Uniform string evaluation for all exercise types

*For any* exercise of any type (`multiple_choice`, `fill_in_blank`, `translation`, `sentence_reorder`) and any submitted string, `evaluateAnswer()` shall return `correct: true` if and only if the trimmed lowercase submitted string equals the trimmed lowercase correct answer string (with array answers joined by spaces).

**Validates: Requirements 3.3, 4.1**

### Property 3: Sentence reorder answer array is joined to string

*For any* exercise where `type === 'sentence_reorder'` and `correctAnswer` is a `string[]`, `evaluateAnswer()` shall compare the submitted string against the space-joined correct answer array, and the result shall be equivalent to comparing against `correctAnswer.join(' ')`.

**Validates: Requirements 3.4, 4.2**

## Error Handling

| Scenario | Handling |
|----------|----------|
| Lesson JSON has `sentence_reorder` type with `string[]` correctAnswer | `evaluateAnswer()` joins the array to a string; `LessonPlayer` passes the joined string as the expected answer to the Translation component |
| Exercise has unexpected `type` value | Rendered as Translation regardless; evaluated as string comparison |
| `correctAnswer` is already a string for a `sentence_reorder` exercise | Treated as a normal string comparison — no join needed |
| AI verification service unavailable | Existing fallback to local `evaluateAnswer()` is preserved |
| Progress data missing or corrupt | All tiers still shown as unlocked; progress display may show zeros |

No new error states are introduced by this feature. The changes simplify existing branching logic, reducing the surface area for errors.

## Testing Strategy

### Property-Based Testing

Library: **fast-check** (already used in the project via `import * as fc from 'fast-check'`)

Each property test runs a minimum of 100 iterations. Each test is tagged with a comment referencing the design property.

| Property | Test Description |
|----------|-----------------|
| Property 1 | Generate random `ProgressState` objects with varying tier completions; assert `getUnlockedTiers()` always returns all three tiers |
| Property 2 | Generate random exercises of all four types with random correct answers and random submissions; assert `evaluateAnswer()` returns `correct: true` iff trimmed lowercase strings match |
| Property 3 | Generate random `sentence_reorder` exercises with `string[]` correct answers; assert evaluation matches against `correctAnswer.join(' ')` |

Tag format: `Feature: unlock-lessons-translation-only, Property {N}: {title}`

Each correctness property is implemented by a single property-based test.

### Unit Testing

Unit tests complement property tests for specific examples, edge cases, and UI behavior:

- **LessonList rendering**: All three tier tabs render without lock icons or disabled state
- **LessonPlayer rendering**: Exercises of all types render as Translation component
- **Quiz complete screen**: Generated exercises render as Translation component
- **Exercise generator**: `generateExercise` is called with `'translation'` type only
- **Edge case**: Empty string submission is handled correctly
- **Edge case**: Exercise with missing `correctAnswer` field

### Test Configuration

- Test runner: Vitest (already configured)
- Environment: jsdom (already configured)
- Property test iterations: 100 minimum per property
- Test files: `client/src/__tests__/unlock-lessons-translation-only.property.test.ts`
