# Design Document: Tagalog Learning App

## Overview

A locally-deployed, browser-based Tagalog language learning application that guides learners from A2 to B2 CEFR proficiency. The app runs as a Node.js/Express server serving a React single-page application, with all data persisted to the local filesystem (JSON files) and browser localStorage. No internet connection is required after initial setup.

The system is structured around five core components: Lesson_Manager, Quiz_Engine, Vocabulary_Bank, Spaced_Repetition_System, Audio_Player, and Progress_Tracker. Content (lessons, vocabulary, audio) is bundled with the application as static assets.

### Technology Stack

- **Frontend**: React (TypeScript), served as a compiled SPA
- **Backend**: Node.js + Express (TypeScript), serves static assets and a thin local API for file-based persistence
- **Storage**: Browser localStorage for session/progress state; JSON files on disk for lesson/vocabulary content
- **Audio**: Pre-recorded MP3 files served as static assets; Web Speech API (TTS) as fallback
- **Property-Based Testing**: fast-check (JavaScript/TypeScript)
- **Unit Testing**: Vitest

---

## Architecture

The application follows a client-heavy architecture. The Express server's primary role is to serve the compiled React app and static assets (audio files, content JSON). All application logic runs in the browser.

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    Server["Express Server (Node.js)"]
    FS["Local Filesystem\n(content JSON, audio MP3s)"]
    LS["Browser localStorage\n(progress, vocabulary state)"]

    Browser -->|"HTTP GET /api/content"| Server
    Server -->|"reads"| FS
    Server -->|"serves static assets"| Browser
    Browser -->|"read/write"| LS
```

### Component Interaction

```mermaid
graph LR
    LM["Lesson_Manager"]
    QE["Quiz_Engine"]
    VB["Vocabulary_Bank"]
    SRS["Spaced_Repetition_System"]
    AP["Audio_Player"]
    PT["Progress_Tracker"]

    LM -->|"lesson content"| QE
    LM -->|"new words"| VB
    QE -->|"score results"| PT
    VB -->|"word list"| SRS
    SRS -->|"due words"| VB
    AP -->|"plays audio for"| VB
    AP -->|"plays audio for"| LM
    PT -->|"completion status"| LM
```

---

## Components and Interfaces

### Lesson_Manager

Responsible for organizing, sequencing, and serving lesson content by CEFR tier.

```typescript
interface Lesson {
  id: string;
  tier: 'A2' | 'B1' | 'B2';
  sequence: number;          // order within tier
  type: 'vocabulary' | 'grammar' | 'reading' | 'conversation';
  title: string;
  content: LessonContent;
  grammarRule?: GrammarRule; // present for grammar lessons
  readingPassage?: ReadingPassage;
}

interface GrammarRule {
  explanation: string;
  examples: string[];        // at least 3
}

interface ReadingPassage {
  text: string;
  wordMap: Record<string, WordEntry>; // word -> translation/audio
}

interface LessonManagerState {
  currentTier: 'A2' | 'B1' | 'B2';
  unlockedTiers: ('A2' | 'B1' | 'B2')[];
  lessonProgress: Record<string, LessonStatus>; // lessonId -> status
  lastAccessedLessonId: string | null;
  lastAccessedPosition: number;  // exercise index for mid-lesson resume
}

type LessonStatus = 'not_started' | 'in_progress' | 'complete';
```

### Quiz_Engine

Generates, presents, and evaluates exercises.

```typescript
type ExerciseType = 'multiple_choice' | 'fill_in_blank' | 'translation' | 'sentence_reorder';

interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  options?: string[];         // for multiple_choice
  correctAnswer: string | string[]; // string[] for sentence_reorder
  explanation: string;
}

interface QuizSession {
  lessonId: string;
  exercises: Exercise[];
  answers: Record<string, string | string[]>;
  score: number | null;       // null until submitted
  complete: boolean;
}

interface AnswerResult {
  correct: boolean;
  correctAnswer: string | string[];
  explanation: string;
}
```

### Vocabulary_Bank

Stores and manages the learner's word list.

```typescript
interface WordEntry {
  id: string;
  tagalog: string;
  english: string;
  exampleSentence: string;
  exampleSentenceTranslation: string;
  cefr: 'A2' | 'B1' | 'B2';
  topic: string;
  audioFile?: string;         // relative path to MP3
  phoneticTranscription: string;
}

interface VocabularyBankState {
  words: Record<string, WordEntry>;       // wordId -> entry
  learnerWords: Record<string, SRSEntry>; // wordId -> SRS state
}
```

### Spaced_Repetition_System

Implements SM-2 algorithm for scheduling vocabulary reviews.

```typescript
interface SRSEntry {
  wordId: string;
  interval: number;      // days until next review
  easeFactor: number;    // SM-2 ease factor (starts at 2.5)
  repetitions: number;   // consecutive correct recalls
  nextReviewDate: string; // ISO date string
  lastReviewDate: string | null;
}

// SM-2 quality ratings: 0-5
type RecallQuality = 0 | 1 | 2 | 3 | 4 | 5;
```

### Audio_Player

Handles audio playback with fallback chain.

```typescript
interface AudioPlayerState {
  currentAudio: string | null; // wordId or sentenceId
  playing: boolean;
  fallbackMode: 'prerecorded' | 'tts' | 'phonetic';
}
```

### Progress_Tracker

Records and persists all learner progress.

```typescript
interface ProgressState {
  learnerProfile: {
    startingLevel: 'A2' | 'B1' | 'B2';
    createdAt: string;
  };
  lessonStatuses: Record<string, LessonStatus>;
  tierCompletion: Record<'A2' | 'B1' | 'B2', number>; // 0-100 percentage
  vocabularyCount: number;
  quizScores: Record<string, number>; // lessonId -> last score
}
```

---

## Data Models

### Content Data (bundled JSON, read-only)

All lesson and vocabulary content is stored as JSON files in `content/` and served by Express.

```
content/
  lessons/
    a2/
      lesson-001.json
      ...
    b1/
      lesson-001.json
      ...
    b2/
      lesson-001.json
      ...
  vocabulary/
    master-word-list.json
  audio/
    words/
      <wordId>.mp3
    sentences/
      <sentenceId>.mp3
```

Each `lesson-XXX.json` conforms to the `Lesson` interface. The `master-word-list.json` is a `Record<string, WordEntry>`.

### Persisted State (localStorage)

Two localStorage keys are used:

| Key | Type | Description |
|-----|------|-------------|
| `tla_progress` | `ProgressState` | All lesson/tier progress |
| `tla_vocabulary` | `VocabularyBankState` | Learner word list + SRS entries |

On load, the app reads both keys. If either is missing or fails JSON.parse, the app initializes fresh state and notifies the learner (Requirement 6.5).

### SM-2 Algorithm

The SRS uses the SM-2 algorithm:

```
if quality >= 3 (correct recall):
  if repetitions == 0: interval = 1
  if repetitions == 1: interval = 6
  else: interval = round(interval * easeFactor)
  repetitions += 1
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  easeFactor = max(1.3, easeFactor)
else (incorrect recall):
  repetitions = 0
  interval = 1

nextReviewDate = today + interval days
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Lessons are sequenced within tiers

*For any* tier, the list of lessons returned by Lesson_Manager for that tier should be ordered by ascending `sequence` number with no gaps or duplicates.

**Validates: Requirements 1.3**

---

### Property 2: Tier unlock follows completion

*For any* progress state where all lessons in tier T are marked `complete`, the Lesson_Manager should include the next tier in `unlockedTiers`.

**Validates: Requirements 1.2**

---

### Property 3: Incorrect answer result is complete

*For any* exercise and any submitted answer that is incorrect, the `AnswerResult` returned by Quiz_Engine should contain a non-empty `correctAnswer` and a non-empty `explanation` string.

**Validates: Requirements 2.3, 7.4**

---

### Property 4: Quiz completion threshold

*For any* quiz session, the session should be marked `complete` if and only if the score is >= 70, and the retry flag should be set if and only if the score is < 70.

**Validates: Requirements 2.4, 2.5**

---

### Property 5: WordEntry structural completeness

*For any* `WordEntry` in the Vocabulary_Bank, the entry should have non-empty values for `tagalog`, `english`, `exampleSentence`, `cefr`, `topic`, and `phoneticTranscription`.

**Validates: Requirements 3.1, 3.5**

---

### Property 6: Vocabulary word addition round trip

*For any* `WordEntry`, after calling `addWord(entry)` on the Vocabulary_Bank, querying the bank by that word's ID should return the same entry.

**Validates: Requirements 3.2**

---

### Property 7: SRS interval direction invariant

*For any* `SRSEntry` and a recall quality >= 3 (correct), the resulting interval should be >= the previous interval. For any `SRSEntry` and a recall quality < 3 (incorrect), the resulting interval should be reset to 1 and repetitions reset to 0.

**Validates: Requirements 3.3**

---

### Property 8: SRS due words filter

*For any* vocabulary bank state, `getDueWords(today)` should return only words where `nextReviewDate <= today`, and should never return words where `nextReviewDate > today`.

**Validates: Requirements 3.4**

---

### Property 9: Audio fallback completeness

*For any* `WordEntry` in the Vocabulary_Bank, the Audio_Player should be able to produce an audio source (either `audioFile` path or phonetic transcription string) — the result should never be null/empty.

**Validates: Requirements 4.1, 4.2, 4.4**

---

### Property 10: Grammar lesson example count

*For any* lesson of type `grammar`, the `grammarRule.examples` array should have length >= 3.

**Validates: Requirements 5.2**

---

### Property 11: Grammar quiz exercise count

*For any* grammar lesson, the quiz session generated by Quiz_Engine should contain >= 5 exercises.

**Validates: Requirements 5.4**

---

### Property 12: Progress tracker covers all lessons

*For any* set of lessons loaded by Lesson_Manager, the `lessonStatuses` map in ProgressState should contain an entry for every lesson ID.

**Validates: Requirements 6.1**

---

### Property 13: Tier completion percentage accuracy

*For any* progress state, the `tierCompletion` percentage for a tier should equal `(count of complete lessons in tier / total lessons in tier) * 100`, rounded to the nearest integer.

**Validates: Requirements 6.2**

---

### Property 14: Progress persistence round trip

*For any* `ProgressState`, serializing it to localStorage and then deserializing it should produce a structurally equivalent state.

**Validates: Requirements 6.4**

---

### Property 15: Corrupted storage yields fresh state

*For any* invalid or malformed string stored under the progress localStorage key, loading the app should produce a valid default `ProgressState` (not throw an error).

**Validates: Requirements 6.5** *(edge case)*

---

### Property 16: Reading quiz question count

*For any* reading comprehension lesson, the quiz session generated by Quiz_Engine should contain >= 3 exercises.

**Validates: Requirements 7.3**

---

### Property 17: Mid-lesson position resume

*For any* lesson session at exercise index N, saving state and then reloading should restore the session to exercise index N.

**Validates: Requirements 9.2**

---

## Error Handling

### Storage Errors

- On `localStorage.getItem` returning `null` or throwing: initialize fresh `ProgressState` / `VocabularyBankState` and display a non-blocking toast notification to the learner.
- On `JSON.parse` failure: same as above (covers corrupted data, Requirement 6.5).
- On `localStorage.setItem` throwing (quota exceeded): display a warning that progress may not be saved; do not crash.

### Audio Errors

- If the pre-recorded MP3 fails to load (404 or network error): attempt Web Speech API TTS with `lang: 'fil-PH'`.
- If TTS is unavailable (`speechSynthesis` not in window, or no Tagalog voice): display the `phoneticTranscription` string inline (Requirement 4.4).

### Content Loading Errors

- If a lesson JSON fails to load from the Express server: display an error message and offer a retry button. Do not advance lesson state.
- If a lesson JSON is malformed (fails schema validation): log the error and skip that lesson, displaying a notice to the learner.

### Quiz Errors

- If an exercise has no `correctAnswer` defined (content authoring error): mark the exercise as skipped and exclude it from score calculation.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and edge cases.
- **Property tests** verify universal invariants across randomly generated inputs.

### Property-Based Testing

**Library**: `fast-check` (npm package, TypeScript-native)

Each correctness property from the design document maps to exactly one property-based test. Tests run a minimum of 100 iterations each.

Tag format for each test:
```
// Feature: tagalog-learning-app, Property N: <property_text>
```

Example:

```typescript
// Feature: tagalog-learning-app, Property 7: SRS interval direction invariant
it('correct recall increases interval', () => {
  fc.assert(
    fc.property(srsEntryArbitrary, fc.integer({ min: 3, max: 5 }), (entry, quality) => {
      const updated = updateSRSEntry(entry, quality);
      return updated.interval >= entry.interval;
    }),
    { numRuns: 100 }
  );
});
```

Properties to implement as property-based tests:
- Property 1: Lesson sequencing (Lesson_Manager)
- Property 2: Tier unlock logic (Lesson_Manager)
- Property 3: Incorrect answer result completeness (Quiz_Engine)
- Property 4: Quiz completion threshold (Quiz_Engine)
- Property 5: WordEntry structural completeness (Vocabulary_Bank)
- Property 6: Vocabulary word addition round trip (Vocabulary_Bank)
- Property 7: SRS interval direction invariant (SRS)
- Property 8: SRS due words filter (SRS)
- Property 9: Audio fallback completeness (Audio_Player)
- Property 10: Grammar lesson example count (Lesson_Manager)
- Property 11: Grammar quiz exercise count (Quiz_Engine)
- Property 12: Progress tracker covers all lessons (Progress_Tracker)
- Property 13: Tier completion percentage accuracy (Progress_Tracker)
- Property 14: Progress persistence round trip (Progress_Tracker)
- Property 15: Corrupted storage yields fresh state (Progress_Tracker) — edge case
- Property 16: Reading quiz question count (Quiz_Engine)
- Property 17: Mid-lesson position resume (Lesson_Manager / Progress_Tracker)

### Unit Tests

Unit tests focus on:

- **Content validation**: Verify the bundled content JSON has >= 10 lessons per tier (Req 1.4), >= 2 reading passages per tier (Req 7.1), and >= 1 grammar lesson per 5 lessons per tier (Req 5.1).
- **Exercise type coverage**: Verify all four exercise types (multiple_choice, fill_in_blank, translation, sentence_reorder) are handled by the Quiz_Engine evaluator (Req 2.1).
- **Dashboard data**: Verify the dashboard data object contains `currentTier`, `lastLessonAccessed`, and `vocabularyCount` fields (Req 6.3).
- **Error boundary**: Verify that loading the app with no localStorage keys produces a valid initial state without errors.

### Test File Structure

```
src/
  __tests__/
    lesson-manager.property.test.ts
    quiz-engine.property.test.ts
    vocabulary-bank.property.test.ts
    srs.property.test.ts
    audio-player.property.test.ts
    progress-tracker.property.test.ts
    content-validation.unit.test.ts
```
