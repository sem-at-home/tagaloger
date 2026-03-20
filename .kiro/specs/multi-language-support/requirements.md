# Requirements Document

## Introduction

This feature extends the existing Tagalog learning app to support multiple target languages. The app currently hard-codes Tagalog as the only target language. This feature introduces a language selection layer so learners can choose which language they want to study, starting with Dutch as the second supported language alongside Tagalog.

The change affects content organization (lessons and vocabulary scoped per language), progress tracking (separate progress per language), audio playback (language-appropriate TTS fallback), and the UI (language switcher and per-language navigation).

## Glossary

- **App**: The language learning application
- **Learner**: The user of the application who is studying a target language
- **Target_Language**: The language the Learner is currently studying (e.g. Tagalog, Dutch)
- **Language_Selector**: The UI component that allows the Learner to choose or switch the active Target_Language
- **Language_Profile**: A named configuration entry for a supported target language, including its code, display name, and TTS locale
- **Language_Manager**: The component responsible for managing available languages and the active Target_Language selection
- **Content_Router**: The server-side component that resolves lesson and vocabulary content for a given Target_Language
- **Progress_Tracker**: The component that records and displays the Learner's advancement through levels and lessons
- **Vocabulary_Bank**: The component that stores and manages the Learner's known and learning words
- **Lesson_Manager**: The component that organizes and sequences lessons by CEFR level
- **Audio_Player**: The component that plays pronunciation audio for target-language words and sentences
- **CEFR**: Common European Framework of Reference for Languages (A1–C2 scale)
- **TTS**: Text-to-speech synthesis provided by the browser's Web Speech API
- **SRS**: Spaced Repetition System — the algorithm that schedules vocabulary review
- **localStorage**: Browser-side key-value storage used to persist progress and vocabulary state

---

## Requirements

### Requirement 1: Language Selection

**User Story:** As a Learner, I want to choose which language I am studying, so that I can use the same app to learn Tagalog or Dutch.

#### Acceptance Criteria

1. THE Language_Manager SHALL maintain a list of supported Target_Languages, initially containing Tagalog and Dutch.
2. WHEN a Learner first launches the App, THE Language_Selector SHALL prompt the Learner to choose a Target_Language before any lesson content is displayed.
3. WHEN a Learner selects a Target_Language, THE App SHALL load lessons, vocabulary, and progress data scoped to that Target_Language.
4. THE Language_Selector SHALL be accessible from the main navigation so the Learner can switch Target_Language at any time.
5. WHEN a Learner switches Target_Language, THE App SHALL preserve the progress and vocabulary state of the previously active Target_Language.

---

### Requirement 2: Per-Language Content Organization

**User Story:** As a Learner, I want lessons and vocabulary specific to the language I am studying, so that I do not see content from other languages mixed in.

#### Acceptance Criteria

1. THE Content_Router SHALL organize lesson content under a language-scoped path, following the pattern `content/lessons/{language_code}/{tier}/`.
2. THE Content_Router SHALL organize vocabulary content under a language-scoped path, following the pattern `content/vocabulary/{language_code}/master-word-list.json`.
3. WHEN the Lesson_Manager requests lessons for a tier, THE Content_Router SHALL return only lessons belonging to the currently active Target_Language.
4. WHEN the Vocabulary_Bank loads words, THE Content_Router SHALL return only vocabulary entries belonging to the currently active Target_Language.
5. THE App SHALL include at least 10 lessons per CEFR tier for each supported Target_Language.

---

### Requirement 3: Per-Language Progress Isolation

**User Story:** As a Learner, I want my progress in Tagalog and Dutch to be tracked separately, so that completing Dutch lessons does not affect my Tagalog progress.

#### Acceptance Criteria

1. THE Progress_Tracker SHALL store progress state under a language-scoped localStorage key, following the pattern `tla_progress_{language_code}`.
2. THE Vocabulary_Bank SHALL store vocabulary state under a language-scoped localStorage key, following the pattern `tla_vocabulary_{language_code}`.
3. WHEN a Learner switches Target_Language, THE Progress_Tracker SHALL load the progress state for the newly selected Target_Language without modifying the state of any other Target_Language.
4. WHEN a Learner completes a lesson in one Target_Language, THE Progress_Tracker SHALL update only the progress state for that Target_Language.
5. IF progress data for a Target_Language is missing or corrupted, THEN THE Progress_Tracker SHALL initialize a fresh progress state for that Target_Language and notify the Learner that previous progress could not be loaded.

---

### Requirement 4: Dutch Language Content

**User Story:** As a Learner, I want Dutch lessons and vocabulary available in the app, so that I can start learning Dutch immediately after selecting it.

#### Acceptance Criteria

1. THE App SHALL include at least 10 Dutch lessons per CEFR tier (A2, B1, B2), covering vocabulary, grammar, and conversational topics appropriate to each level.
2. THE App SHALL include a Dutch master word list with at least 30 vocabulary entries, each tagged with CEFR level, topic, Dutch word, English translation, example sentence, example sentence translation, and phonetic transcription.
3. WHEN a Dutch grammar lesson is presented, THE Lesson_Manager SHALL display a structured explanation followed by at least three example sentences demonstrating the grammar rule.
4. WHEN a Learner completes a Dutch grammar lesson, THE Quiz_Engine SHALL present at least five exercises that specifically test the grammar rule taught in that lesson.
5. THE App SHALL include at least two Dutch reading comprehension passages per CEFR tier, with text length and complexity appropriate to the level.

---

### Requirement 5: Language-Appropriate Audio Playback

**User Story:** As a Learner, I want pronunciation audio that matches the language I am studying, so that I hear correct Dutch or Tagalog pronunciation.

#### Acceptance Criteria

1. WHEN the Audio_Player plays a word or sentence, THE Audio_Player SHALL use the TTS locale corresponding to the active Target_Language.
2. THE Language_Manager SHALL define a TTS locale for each supported Target_Language: `fil-PH` for Tagalog and `nl-NL` for Dutch.
3. IF a pre-recorded audio file is unavailable for a Dutch word, THEN THE Audio_Player SHALL attempt TTS playback using the `nl-NL` locale.
4. IF a pre-recorded audio file is unavailable for a Tagalog word, THEN THE Audio_Player SHALL attempt TTS playback using the `fil-PH` locale.
5. IF TTS is unavailable for the active Target_Language, THEN THE Audio_Player SHALL display the phonetic transcription for the word as a fallback.

---

### Requirement 6: Language Switcher UI

**User Story:** As a Learner, I want a clear way to switch between languages in the app, so that I can move between my Tagalog and Dutch study sessions easily.

#### Acceptance Criteria

1. THE Language_Selector SHALL display the name of the currently active Target_Language at all times in the navigation area.
2. WHEN a Learner activates the Language_Selector, THE Language_Selector SHALL present all supported Target_Languages as selectable options.
3. WHEN a Learner selects a different Target_Language from the Language_Selector, THE App SHALL reload the lesson list, vocabulary, and dashboard data for the newly selected Target_Language within 500ms.
4. THE Language_Selector SHALL be keyboard-navigable and meet the same accessibility requirements as other interactive elements in the App.
5. WHEN a Learner switches Target_Language, THE App SHALL display the dashboard for the newly selected Target_Language, showing the correct current tier, last lesson accessed, and vocabulary count for that language.

---

### Requirement 7: Language Configuration Extensibility

**User Story:** As a developer, I want the language system to be defined by configuration rather than hard-coded values, so that adding a third language in the future requires minimal code changes.

#### Acceptance Criteria

1. THE Language_Manager SHALL read the list of supported Target_Languages from a single configuration source rather than from scattered hard-coded values across the codebase.
2. WHEN a new Language_Profile is added to the configuration source, THE App SHALL support that language without requiring changes to the Lesson_Manager, Vocabulary_Bank, Progress_Tracker, or Quiz_Engine.
3. THE Language_Profile for each Target_Language SHALL include at minimum: a unique language code, a display name, and a TTS locale string.
4. THE Content_Router SHALL derive all content paths from the language code in the Language_Profile, with no language-specific path logic hard-coded outside the Content_Router.

---

### Requirement 8: Backward Compatibility with Existing Tagalog Content

**User Story:** As a Learner who has been using the app for Tagalog, I want my existing progress and content to remain intact after the update, so that I do not lose my learning history.

#### Acceptance Criteria

1. THE App SHALL migrate existing Tagalog lesson content from `content/lessons/{tier}/` to `content/lessons/tagalog/{tier}/` during the setup or first-run process.
2. THE App SHALL migrate existing Tagalog vocabulary content from `content/vocabulary/master-word-list.json` to `content/vocabulary/tagalog/master-word-list.json` during the setup or first-run process.
3. WHEN the App detects existing progress data stored under the legacy key `tla_progress`, THE App SHALL migrate that data to the language-scoped key `tla_progress_tagalog` and remove the legacy key.
4. WHEN the App detects existing vocabulary state stored under the legacy key `tla_vocabulary`, THE App SHALL migrate that data to the language-scoped key `tla_vocabulary_tagalog` and remove the legacy key.
5. IF migration of legacy data fails, THEN THE App SHALL retain the legacy data unchanged and notify the Learner that migration could not be completed.
