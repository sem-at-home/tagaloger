# Implementation Plan: Tagalog Learning App

## Overview

Implement a locally-deployed React/TypeScript SPA backed by a Node.js/Express server. Content is served from bundled JSON files; progress and vocabulary state are persisted to browser localStorage. Implementation proceeds component-by-component, wiring everything together in the final steps.

## Tasks

- [x] 1. Project scaffolding and shared types
  - Initialize a monorepo-style project with `client/` (Vite + React + TypeScript) and `server/` (Node.js + Express + TypeScript) directories
  - Create `src/types/index.ts` defining all shared interfaces: `Lesson`, `GrammarRule`, `ReadingPassage`, `LessonContent`, `LessonStatus`, `LessonManagerState`, `ExerciseType`, `Exercise`, `QuizSession`, `AnswerResult`, `WordEntry`, `VocabularyBankState`, `SRSEntry`, `RecallQuality`, `AudioPlayerState`, `ProgressState`
  - Add `fast-check` and `vitest` as dev dependencies; configure `vitest.config.ts`
  - Create the `content/` directory tree: `content/lessons/a2/`, `content/lessons/b1/`, `content/lessons/b2/`, `content/vocabulary/`, `content/audio/words/`, `content/audio/sentences/`
  - _Requirements: 8.1, 8.3_

- [x] 2. Bundled content — lessons and vocabulary
  - Author `master-word-list.json` with at least 30 `WordEntry` records spread across A2/B1/B2, each with `tagalog`, `english`, `exampleSentence`, `exampleSentenceTranslation`, `cefr`, `topic`, `phoneticTranscription`
  - Author at least 10 lesson JSON files per tier (30 total) conforming to the `Lesson` interface; ensure each tier has at least 1 grammar lesson per 5 lessons and at least 2 reading comprehension passages
  - Grammar lessons must include a `grammarRule` with `explanation` and at least 3 `examples`
  - Each lesson must include exercises covering all four types: `multiple_choice`, `fill_in_blank`, `translation`, `sentence_reorder`
  - _Requirements: 1.4, 2.1, 5.1, 5.2, 5.3, 7.1_

- [x] 3. Express server
  - Implement `server/src/index.ts`: create an Express app that serves `client/dist` as static files and mounts a `/api/content` router
  - Implement `server/src/routes/content.ts`: `GET /api/content/lessons/:tier` returns all lesson JSON for a tier; `GET /api/content/vocabulary` returns `master-word-list.json`; `GET /api/content/lessons/:tier/:id` returns a single lesson
  - Serve audio assets from `content/audio/` under `/audio/`
  - Add a `setup.sh` script that runs `npm install` and `npm run build` then starts the server; app must be accessible within 10 seconds
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 4. Lesson_Manager
  - [x] 4.1 Implement `src/services/lessonManager.ts`
    - `getLessonsForTier(tier)`: fetches lessons from `/api/content/lessons/:tier`, returns them sorted by `sequence` ascending
    - `getUnlockedTiers(progress)`: returns tiers where all lessons are `complete` plus the next tier; always includes A2
    - `getLastAccessedLesson(state)`: returns `lastAccessedLessonId` and `lastAccessedPosition` from state
    - `initLessonStatuses(lessons)`: returns a `Record<string, LessonStatus>` with every lesson ID set to `not_started`
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 9.2_

  - [x] 4.2 Write property test for Lesson_Manager — Property 1: Lessons are sequenced within tiers
    - **Property 1: Lessons are sequenced within tiers**
    - **Validates: Requirements 1.3**

  - [x] 4.3 Write property test for Lesson_Manager — Property 2: Tier unlock follows completion
    - **Property 2: Tier unlock follows completion**
    - **Validates: Requirements 1.2**

  - [x] 4.4 Write property test for Lesson_Manager — Property 10: Grammar lesson example count
    - **Property 10: Grammar lesson example count**
    - **Validates: Requirements 5.2**

  - [x] 4.5 Write property test for Lesson_Manager — Property 17: Mid-lesson position resume
    - **Property 17: Mid-lesson position resume**
    - **Validates: Requirements 9.2**

- [x] 5. Quiz_Engine
  - [x] 5.1 Implement `src/services/quizEngine.ts`
    - `evaluateAnswer(exercise, submitted)`: returns `AnswerResult` with `correct`, `correctAnswer`, and `explanation`; handles all four exercise types
    - `calculateScore(session)`: returns percentage of correct answers; marks session `complete` and sets `retry` flag if score < 70
    - `createQuizSession(lesson)`: builds a `QuizSession` from a lesson's exercises
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 5.4, 7.3, 7.4_

  - [x] 5.2 Write property test for Quiz_Engine — Property 3: Incorrect answer result is complete
    - **Property 3: Incorrect answer result is complete**
    - **Validates: Requirements 2.3, 7.4**

  - [x] 5.3 Write property test for Quiz_Engine — Property 4: Quiz completion threshold
    - **Property 4: Quiz completion threshold**
    - **Validates: Requirements 2.4, 2.5**

  - [x] 5.4 Write property test for Quiz_Engine — Property 11: Grammar quiz exercise count
    - **Property 11: Grammar quiz exercise count**
    - **Validates: Requirements 5.4**

  - [x] 5.5 Write property test for Quiz_Engine — Property 16: Reading quiz question count
    - **Property 16: Reading quiz question count**
    - **Validates: Requirements 7.3**

- [x] 6. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Vocabulary_Bank
  - [x] 7.1 Implement `src/services/vocabularyBank.ts`
    - `loadVocabulary()`: fetches `master-word-list.json` from `/api/content/vocabulary` and returns `Record<string, WordEntry>`
    - `addWord(state, entry)`: adds a `WordEntry` to `learnerWords` with a fresh `SRSEntry` (interval=1, easeFactor=2.5, repetitions=0, nextReviewDate=today)
    - `getWordById(state, id)`: returns the `WordEntry` for a given ID
    - `persistVocabularyState(state)`: serializes to `localStorage` under `tla_vocabulary`
    - `loadVocabularyState()`: deserializes from `localStorage`; returns fresh state on parse failure
    - _Requirements: 3.1, 3.2, 3.5_

  - [x] 7.2 Write property test for Vocabulary_Bank — Property 5: WordEntry structural completeness
    - **Property 5: WordEntry structural completeness**
    - **Validates: Requirements 3.1, 3.5**

  - [x] 7.3 Write property test for Vocabulary_Bank — Property 6: Vocabulary word addition round trip
    - **Property 6: Vocabulary word addition round trip**
    - **Validates: Requirements 3.2**

- [x] 8. Spaced_Repetition_System
  - [x] 8.1 Implement `src/services/srs.ts`
    - `updateSRSEntry(entry, quality)`: applies SM-2 algorithm — updates `interval`, `easeFactor`, `repetitions`, and `nextReviewDate`; clamps `easeFactor` to minimum 1.3
    - `getDueWords(state, today)`: returns all `SRSEntry` records where `nextReviewDate <= today`
    - _Requirements: 3.3, 3.4_

  - [x] 8.2 Write property test for SRS — Property 7: SRS interval direction invariant
    - **Property 7: SRS interval direction invariant**
    - **Validates: Requirements 3.3**

  - [x] 8.3 Write property test for SRS — Property 8: SRS due words filter
    - **Property 8: SRS due words filter**
    - **Validates: Requirements 3.4**

- [x] 9. Audio_Player
  - [x] 9.1 Implement `src/services/audioPlayer.ts`
    - `getAudioSource(entry)`: returns `{ type: 'prerecorded', src: string }` if `audioFile` is set, else `{ type: 'tts', text: string, lang: 'fil-PH' }` if Web Speech API is available, else `{ type: 'phonetic', text: string }`
    - `playAudio(source)`: plays the audio source; on MP3 load failure falls back to TTS, then phonetic display
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 9.2 Write property test for Audio_Player — Property 9: Audio fallback completeness
    - **Property 9: Audio fallback completeness**
    - **Validates: Requirements 4.1, 4.2, 4.4**

- [x] 10. Progress_Tracker
  - [x] 10.1 Implement `src/services/progressTracker.ts`
    - `initProgressState(startingLevel, lessons)`: creates a fresh `ProgressState` with all lesson statuses set to `not_started` and `tierCompletion` at 0
    - `updateLessonStatus(state, lessonId, status)`: updates `lessonStatuses` and recalculates `tierCompletion` percentages
    - `getTierCompletion(state, tier, lessons)`: returns `Math.round((completedCount / totalCount) * 100)`
    - `persistProgress(state)`: serializes to `localStorage` under `tla_progress`; on quota error displays a warning toast without crashing
    - `loadProgress()`: deserializes from `localStorage`; returns `null` on missing or parse failure (caller initializes fresh state and notifies learner)
    - `getDashboardData(state)`: returns `{ currentTier, lastLessonAccessed, vocabularyCount }`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 10.2 Write property test for Progress_Tracker — Property 12: Progress tracker covers all lessons
    - **Property 12: Progress tracker covers all lessons**
    - **Validates: Requirements 6.1**

  - [x] 10.3 Write property test for Progress_Tracker — Property 13: Tier completion percentage accuracy
    - **Property 13: Tier completion percentage accuracy**
    - **Validates: Requirements 6.2**

  - [x] 10.4 Write property test for Progress_Tracker — Property 14: Progress persistence round trip
    - **Property 14: Progress persistence round trip**
    - **Validates: Requirements 6.4**

  - [x] 10.5 Write property test for Progress_Tracker — Property 15: Corrupted storage yields fresh state
    - **Property 15: Corrupted storage yields fresh state**
    - **Validates: Requirements 6.5**

- [x] 11. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Unit tests for content validation and integration points
  - [x] 12.1 Write unit tests in `src/__tests__/content-validation.unit.test.ts`
    - Verify bundled content has >= 10 lessons per tier
    - Verify >= 2 reading passages per tier
    - Verify >= 1 grammar lesson per 5 lessons per tier
    - Verify all four exercise types are present across lessons
    - Verify `getDashboardData` returns `currentTier`, `lastLessonAccessed`, and `vocabularyCount`
    - Verify loading with no localStorage keys produces valid initial state without errors
    - _Requirements: 1.4, 2.1, 5.1, 6.3_

- [x] 13. React UI — Shell, routing, and navigation
  - Implement `client/src/App.tsx` with React Router: routes for `/` (dashboard), `/lessons`, `/lessons/:tier/:id`, `/vocabulary`, `/progress`
  - Implement `client/src/components/NavBar.tsx`: persistent navigation menu linking to all four main views; keyboard-navigable
  - Implement responsive layout (768px–1920px) using CSS or a utility framework
  - _Requirements: 9.1, 9.3, 9.5_

- [x] 14. React UI — Dashboard
  - Implement `client/src/pages/Dashboard.tsx`: displays current CEFR tier, last lesson accessed (with resume link), and vocabulary words learned count
  - On first launch, render a level-selection screen (A2 / B1 / B2) that calls `initProgressState` with the chosen level
  - _Requirements: 1.5, 6.3_

- [x] 15. React UI — Lesson list and lesson player
  - Implement `client/src/pages/LessonList.tsx`: fetches lessons for the current tier, renders them in sequence order with status badges; locked tiers are shown but not clickable
  - Implement `client/src/pages/LessonPlayer.tsx`: renders lesson content and exercises one at a time; resumes from `lastAccessedPosition`; saves position on navigation away; calls `updateLessonStatus` on completion
  - Implement exercise components for each type: `MultipleChoice`, `FillInBlank`, `Translation`, `SentenceReorder`
  - On answer submission, call `evaluateAnswer` and display feedback within 200ms; show correct answer and explanation on incorrect
  - On quiz completion, call `calculateScore`; if score < 70 show retry option; if >= 70 mark lesson complete and unlock next
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 9.2, 9.4_

- [x] 16. React UI — Reading comprehension view
  - Implement inline word-tap/click in `LessonPlayer` for reading passages: clicking a word calls `getWordById` and shows a popover with English translation and an audio play button
  - After the passage, render comprehension questions using the Quiz_Engine; on answer, highlight the relevant sentence in the passage
  - _Requirements: 7.2, 7.3, 7.4_

- [x] 17. React UI — Vocabulary Bank and SRS review
  - Implement `client/src/pages/VocabularyPage.tsx`: lists all learner words with Tagalog, English, example sentence, CEFR level, and an audio play button per entry
  - Implement `client/src/pages/ReviewSession.tsx`: calls `getDueWords(today)`, presents each word as a recall card, accepts a quality rating (0–5), calls `updateSRSEntry`, and persists updated state
  - _Requirements: 3.1, 3.3, 3.4, 3.5, 4.1_

- [x] 18. React UI — Progress view
  - Implement `client/src/pages/ProgressPage.tsx`: displays per-tier completion percentages and a list of all lessons with their statuses
  - _Requirements: 6.1, 6.2_

- [x] 19. Audio_Player integration in UI
  - Integrate `playAudio` into vocabulary entries, lesson example sentences, and reading passage words
  - Implement the phonetic fallback display inline when `getAudioSource` returns `type: 'phonetic'`
  - Ensure audio plays within 500ms of user interaction
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 20. Error handling and notifications
  - Implement a `ToastNotification` component for non-blocking alerts
  - Wire storage load failures (missing/corrupted localStorage) to show a toast and initialize fresh state
  - Wire `localStorage.setItem` quota errors to show a warning toast without crashing
  - Wire lesson JSON load failures to show an error with a retry button; do not advance lesson state
  - _Requirements: 6.5, 8.2_

- [x] 21. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties defined in the design document
- Unit tests validate specific examples, content constraints, and edge cases
