# Tasks

## Task 1: Unlock all tiers in lessonManager.ts
- [x] 1.1 Modify `getUnlockedTiers()` in `client/src/services/lessonManager.ts` to always return `['A2', 'B1', 'B2']` regardless of progress or lesson data

## Task 2: Remove tier gating UI in LessonList.tsx
- [x] 2.1 Change `unlockedTiers` state initialization to `['A2', 'B1', 'B2']` in `client/src/pages/LessonList.tsx`
- [x] 2.2 Remove the `useEffect` that computes unlocked tiers based on `progress.tierCompletion`
- [x] 2.3 Remove the lock icon (`🔒`), `disabled` prop, and `locked` CSS class from tier tab buttons
- [x] 2.4 Remove the lock icon span (`🔒`) from lesson items for locked tiers

## Task 3: Convert LessonPlayer to translation-only rendering
- [x] 3.1 Remove imports of `MultipleChoice`, `FillInBlank`, and `SentenceReorder` components from `client/src/pages/LessonPlayer.tsx`
- [x] 3.2 Replace the exercise-type switch rendering block with a single `<Translation>` component for all exercises, joining `correctAnswer` arrays to strings for sentence_reorder exercises
- [x] 3.3 Replace the quiz-complete generated exercises rendering block to use only `<Translation>` for all generated exercises
- [x] 3.4 Change `handleGenerateExercise()` to always use `'translation'` as the exercise type instead of random selection

## Task 4: Update evaluateAnswer in quizEngine.ts
- [x] 4.1 Modify `evaluateAnswer()` in `client/src/services/quizEngine.ts` to treat all exercise types as string comparison — join `correctAnswer` arrays with spaces, treat `submitted` as string, and do case-insensitive trimmed comparison

## Task 5: Write property-based tests
- [x] 5.1 Create `client/src/__tests__/unlock-lessons-translation-only.property.test.ts` with Property 1: all tiers always unlocked — generate random ProgressState objects, assert `getUnlockedTiers()` returns `['A2', 'B1', 'B2']`
- [x] 5.2 Add Property 2: uniform string evaluation — generate random exercises of all types with random answers, assert `evaluateAnswer()` returns correct iff trimmed lowercase strings match
- [x] 5.3 Add Property 3: sentence reorder join — generate sentence_reorder exercises with string[] correctAnswer, assert evaluation matches `correctAnswer.join(' ')`
