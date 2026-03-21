# Implementation Plan: Lessons Content Overhaul

## Overview

Simplify the Tagalog learning app to text-input-only exercises with tolerant answer validation, remove AI features and the Progress page, and convert all lesson JSON files to the new format. All changes are client-side TypeScript/React.

## Tasks

- [x] 1. Simplify type definitions in `types/index.ts`
  - [x] 1.1 Reduce `ExerciseType` to `'translation'` only, remove `options` from `Exercise`, change `correctAnswer` to `string`, remove AI fields from `AnswerResult`, simplify `QuizSession.answers` to `Record<string, string>`
    - Remove `'multiple_choice' | 'fill_in_blank' | 'sentence_reorder'` from `ExerciseType`
    - Remove `options?: string[]` from `Exercise` interface
    - Change `correctAnswer: string | string[]` to `correctAnswer: string`
    - Remove `confidenceScore`, `feedback`, `fallbackUsed` from `AnswerResult`
    - Change `AnswerResult.correctAnswer` to `string`
    - Change `QuizSession.answers` to `Record<string, string>`
    - _Requirements: 7.1, 7.2, 7.3_

- [x] 2. Update answer evaluation in `quizEngine.ts`
  - [x] 2.1 Implement case-insensitive, punctuation-insensitive normalization in `evaluateAnswer()`
    - Extract a `normalize(s: string)` helper that strips punctuation (`/[^\p{L}\p{N}\s]/gu`), lowercases, collapses whitespace, and trims
    - Update `evaluateAnswer()` to normalize both `correctAnswer` and `submitted` before comparison
    - Keep backward-compat: join arrays with spaces if received
    - Remove type-specific branching logic
    - _Requirements: 2.1, 2.2, 2.5, 7.4_

  - [x] 2.2 Write property test: Answer normalization equivalence
    - **Property 1: Answer normalization equivalence**
    - **Validates: Requirements 2.1, 2.2, 2.5**

  - [x] 2.3 Write property test: Normalization idempotence
    - **Property 2: Normalization idempotence**
    - **Validates: Requirements 2.1, 2.2, 2.5**

  - [x] 2.4 Write property test: Normalization symmetry
    - **Property 4: Normalization symmetry**
    - **Validates: Requirements 2.1, 2.2**

- [x] 3. Simplify `exerciseValidation.ts`
  - [x] 3.1 Remove validation branches for `multiple_choice`, `fill_in_blank`, and `sentence_reorder`; keep only `translation` validation (prompt non-empty, explanation non-empty, correctAnswer is non-empty string)
    - _Requirements: 7.5_

- [x] 4. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Remove AI features and Progress page
  - [x] 5.1 Delete AI service files and their tests
    - Delete `client/src/services/exerciseGeneratorClient.ts`
    - Delete `client/src/services/verificationService.ts`
    - Delete `client/src/__tests__/exercise-generator-client.unit.test.ts`
    - Delete `client/src/__tests__/verification-service.unit.test.ts`
    - _Requirements: 6.1, 6.2_

  - [x] 5.2 Delete `ProgressPage` and its CSS
    - Delete `client/src/pages/ProgressPage.tsx`
    - Delete `client/src/pages/ProgressPage.css`
    - _Requirements: 4.1_

  - [x] 5.3 Delete unused exercise components
    - Delete `client/src/components/exercises/MultipleChoice.tsx`
    - Delete `client/src/components/exercises/SentenceReorder.tsx`
    - Delete `client/src/components/exercises/FillInBlank.tsx`
    - _Requirements: 1.3_

  - [x] 5.4 Remove Progress link from `NavBar.tsx`
    - Remove `{ to: '/progress', label: 'Progress' }` from `NAV_LINKS`
    - _Requirements: 4.2_

  - [x] 5.5 Remove `/progress` route and `ProgressPage` import from `App.tsx`
    - Remove `import ProgressPage` and the `<Route path="/progress" ... />` element
    - _Requirements: 4.3_

- [x] 6. Simplify `LessonPlayer.tsx`
  - [x] 6.1 Remove all AI imports, state, and UI from `LessonPlayer.tsx`
    - Remove imports of `verifyAnswer`, `generateExercise`, `assessProficiency`, `checkLevelTransition`
    - Remove state variables: `generatedExercises`, `generating`, `generateError`, `verifying`, `transitionNotification`
    - Remove `handleGenerateExercise()` function
    - Simplify `handleAnswer()` to call `evaluateAnswer()` directly (no AI verification)
    - Remove "Checking your answer..." indicator, AI feedback display, generate button, AI badges, and transition notification from the quiz-complete screen
    - Remove exercise type branching; use `Translation` component for all exercises
    - Remove the `Array.isArray(correctAnswer)` coercion since `correctAnswer` is now always a string
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7, 1.4_

- [x] 7. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Convert lesson JSON files to translation-only format
  - [x] 8.1 Convert all lesson JSON files in `content/lessons/` to the new format
    - Set `type` to `"translation"` for every exercise
    - Remove `options` field from every exercise
    - Convert `correctAnswer` arrays to strings by joining with spaces
    - Rephrase `multiple_choice` prompts as open-ended questions (e.g., "What does X mean?" instead of presenting options)
    - Rephrase `sentence_reorder` prompts to ask the learner to type the complete sentence
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [x] 8.2 Write property test: Lesson content structural validity
    - **Property 3: Lesson content structural validity**
    - **Validates: Requirements 3.6, 3.7, 3.8**

- [x] 9. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- The project uses TypeScript, React, Vitest, and fast-check
- Test file: `client/src/__tests__/lessons-content-overhaul.property.test.ts`
