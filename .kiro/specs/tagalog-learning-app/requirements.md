# Requirements Document

## Introduction

A locally-deployed interactive Tagalog language learning application that guides learners from A2 to B2 proficiency on the CEFR scale. The app provides structured lessons, vocabulary building, grammar instruction, listening/reading comprehension, and progress tracking through an interactive web-based interface running entirely on the user's machine.

## Glossary

- **App**: The Tagalog language learning application
- **Learner**: The user of the application who is studying Tagalog
- **CEFR**: Common European Framework of Reference for Languages (A1–C2 scale)
- **A2**: CEFR elementary level — can understand and use familiar everyday expressions
- **B1**: CEFR intermediate level — can deal with most situations likely to arise while travelling
- **B2**: CEFR upper-intermediate level — can understand complex texts and interact with fluency
- **Lesson**: A structured learning unit covering vocabulary, grammar, or a skill area
- **Exercise**: An interactive activity within a lesson (e.g. fill-in-the-blank, multiple choice, translation)
- **Progress_Tracker**: The component that records and displays the Learner's advancement through levels and lessons
- **Vocabulary_Bank**: The component that stores and manages the Learner's known and learning words
- **Quiz_Engine**: The component that generates and evaluates exercises and quizzes
- **Lesson_Manager**: The component that organizes and sequences lessons by CEFR level
- **Audio_Player**: The component that plays pronunciation audio for Tagalog words and sentences
- **Spaced_Repetition_System**: The algorithm that schedules vocabulary review based on the Learner's recall performance

---

## Requirements

### Requirement 1: CEFR-Structured Curriculum

**User Story:** As a Learner, I want lessons organized by CEFR level from A2 to B2, so that I can follow a clear progression path that matches my current proficiency.

#### Acceptance Criteria

1. THE Lesson_Manager SHALL organize all lessons into three CEFR tiers: A2, B1, and B2.
2. WHEN a Learner completes all lessons in a CEFR tier, THE Lesson_Manager SHALL unlock the next tier.
3. WHILE a Learner is in a CEFR tier, THE Lesson_Manager SHALL present lessons in a defined sequence within that tier.
4. THE Lesson_Manager SHALL provide at least 10 lessons per CEFR tier, covering vocabulary, grammar, and conversational topics relevant to that level.
5. WHEN a Learner first launches the App, THE App SHALL allow the Learner to select a starting CEFR level (A2, B1, or B2).

---

### Requirement 2: Interactive Exercises

**User Story:** As a Learner, I want interactive exercises in each lesson, so that I can actively practice rather than passively read.

#### Acceptance Criteria

1. THE Quiz_Engine SHALL support at least four exercise types: multiple-choice, fill-in-the-blank, translation (Tagalog to English and English to Tagalog), and sentence reordering.
2. WHEN a Learner submits an answer, THE Quiz_Engine SHALL immediately display whether the answer is correct or incorrect.
3. IF a Learner submits an incorrect answer, THEN THE Quiz_Engine SHALL display the correct answer along with a brief explanation.
4. THE Quiz_Engine SHALL require a minimum score of 70% to mark a lesson as complete.
5. WHEN a Learner scores below 70% on a lesson, THE Quiz_Engine SHALL allow the Learner to retry the lesson.

---

### Requirement 3: Vocabulary Building with Spaced Repetition

**User Story:** As a Learner, I want a vocabulary review system that adapts to what I know and don't know, so that I can retain words more effectively over time.

#### Acceptance Criteria

1. THE Vocabulary_Bank SHALL store all words introduced across all lessons, tagged by CEFR level and topic.
2. WHEN a Learner encounters a new word in a lesson, THE Vocabulary_Bank SHALL add that word to the Learner's personal word list.
3. THE Spaced_Repetition_System SHALL schedule each word for review based on the Learner's recall performance, using intervals that increase after correct recalls and decrease after incorrect recalls.
4. WHEN a Learner opens the vocabulary review session, THE Spaced_Repetition_System SHALL present only words that are due for review on that day.
5. THE Vocabulary_Bank SHALL display the Tagalog word, its English translation, an example sentence, and its CEFR level for each entry.

---

### Requirement 4: Pronunciation Audio

**User Story:** As a Learner, I want to hear correct Tagalog pronunciation, so that I can develop accurate speaking and listening skills.

#### Acceptance Criteria

1. THE Audio_Player SHALL provide audio playback for every vocabulary word in the Vocabulary_Bank.
2. THE Audio_Player SHALL provide audio playback for all example sentences used in lessons and exercises.
3. WHEN a Learner selects a word or sentence, THE Audio_Player SHALL play the corresponding Tagalog pronunciation audio within 500ms.
4. IF an audio file is unavailable, THEN THE Audio_Player SHALL display a text-based phonetic transcription (using standard Filipino romanization) as a fallback.
5. WHERE the Learner's device supports text-to-speech, THE Audio_Player SHALL use the device's Tagalog TTS engine as a fallback when pre-recorded audio is unavailable.

---

### Requirement 5: Grammar Instruction

**User Story:** As a Learner, I want clear grammar explanations with examples, so that I can understand the rules behind the language and form correct sentences.

#### Acceptance Criteria

1. THE Lesson_Manager SHALL include at least one grammar-focused lesson per five lessons within each CEFR tier.
2. WHEN a grammar lesson is presented, THE Lesson_Manager SHALL display a structured explanation followed by at least three example sentences demonstrating the grammar rule.
3. THE Lesson_Manager SHALL cover grammar topics appropriate to each CEFR level: A2 topics include basic sentence structure, verb focus system, and common markers; B1 topics include aspect markers (completed, ongoing, contemplated), ligatures, and linkers; B2 topics include complex clause construction, formal register, and idiomatic expressions.
4. WHEN a Learner completes a grammar lesson, THE Quiz_Engine SHALL present at least five exercises that specifically test the grammar rule taught in that lesson.

---

### Requirement 6: Progress Tracking

**User Story:** As a Learner, I want to see my progress across levels and lessons, so that I can stay motivated and know what to study next.

#### Acceptance Criteria

1. THE Progress_Tracker SHALL record the completion status (not started, in progress, complete) for every lesson.
2. THE Progress_Tracker SHALL calculate and display an overall completion percentage for each CEFR tier.
3. WHEN a Learner opens the App, THE App SHALL display a dashboard showing the Learner's current CEFR tier, the last lesson accessed, and the number of vocabulary words learned.
4. THE Progress_Tracker SHALL persist all progress data to local storage so that progress is retained between sessions.
5. IF local storage data is corrupted or missing, THEN THE Progress_Tracker SHALL initialize a fresh progress state and notify the Learner that previous progress could not be loaded.

---

### Requirement 7: Reading Comprehension

**User Story:** As a Learner, I want to read Tagalog texts at my level, so that I can practice understanding written Tagalog in context.

#### Acceptance Criteria

1. THE Lesson_Manager SHALL include at least two reading comprehension passages per CEFR tier, with text length and complexity appropriate to the level.
2. WHEN a reading passage is displayed, THE App SHALL allow the Learner to tap or click any word to view its English translation and pronunciation.
3. THE Quiz_Engine SHALL present at least three comprehension questions after each reading passage.
4. WHEN a Learner answers a comprehension question, THE Quiz_Engine SHALL indicate whether the answer is correct and reference the relevant sentence in the passage.

---

### Requirement 8: Local Deployment

**User Story:** As a Learner, I want the app to run entirely on my local machine, so that I can use it without an internet connection.

#### Acceptance Criteria

1. THE App SHALL run as a locally-served web application accessible via a browser at a localhost address.
2. THE App SHALL not require any external API calls or network connectivity for core learning functionality (lessons, exercises, vocabulary review, progress tracking).
3. THE App SHALL include a setup script that installs all dependencies and starts the local server with a single command.
4. WHEN the App starts, THE App SHALL be accessible within 10 seconds on standard consumer hardware.
5. WHERE audio is provided as pre-recorded files, THE App SHALL serve all audio assets from the local filesystem.

---

### Requirement 9: User Interface and Navigation

**User Story:** As a Learner, I want a clear and intuitive interface, so that I can focus on learning without struggling with navigation.

#### Acceptance Criteria

1. THE App SHALL provide a persistent navigation menu that allows the Learner to access the dashboard, lesson list, vocabulary bank, and progress view from any screen.
2. WHEN a Learner is mid-lesson and navigates away, THE App SHALL save the Learner's position so the lesson can be resumed from the same point.
3. THE App SHALL render correctly on screen widths between 768px and 1920px.
4. WHEN an exercise is submitted, THE App SHALL display feedback within 200ms.
5. THE App SHALL support keyboard navigation for all interactive elements.
