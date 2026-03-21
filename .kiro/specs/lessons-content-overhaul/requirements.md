# Requirements Document

## Introduction

This feature overhauls the Tagalog learning app's lesson content and UI. All exercise types are consolidated to text-input-only questions. Answer validation becomes case-insensitive and punctuation-insensitive. The dedicated Progress page and all AI-powered features (exercise generator, AI verification service) are removed. User progress per lesson continues to be tracked internally. Lesson exercises are restructured so that each lesson's questions directly reflect its grammar topic or theme.

## Glossary

- **App**: The Tagalog language learning client application built with React, TypeScript, and Vite.
- **Lesson**: A unit of learning content identified by a unique ID, belonging to a CEFR tier (A2, B1, or B2), containing an introduction, exercises, and optional vocabulary notes or grammar rules.
- **Exercise**: A single question within a Lesson that presents a prompt and expects a typed text answer from the Learner.
- **Learner**: A user of the App who completes lessons and exercises.
- **Lesson_Content_File**: A JSON file stored in `content/lessons/{tier}/` that defines a Lesson's metadata and exercises.
- **Answer_Validator**: The component responsible for comparing a Learner's submitted answer against the correct answer.
- **Progress_Tracker**: The service that records and persists per-lesson completion status for the Learner using localStorage.
- **Quiz_Engine**: The service that manages exercise sequencing, answer evaluation, and score calculation within a Lesson.
- **NavBar**: The main navigation component of the App.
- **LessonPlayer**: The page component that renders exercises and handles answer submission during a Lesson.
- **Exercise_Generator_Client**: The AI-powered service that generates exercises by calling a server endpoint.
- **Verification_Service**: The AI-powered service that verifies answers by calling a server endpoint.
- **Punctuation_Characters**: Characters that are not letters, digits, or whitespace (e.g., periods, commas, question marks, exclamation marks, hyphens, apostrophes).

## Requirements

### Requirement 1: Text-Input-Only Exercises

**User Story:** As a Learner, I want all exercises to be text-input questions, so that I practice active recall by typing answers rather than selecting from options.

#### Acceptance Criteria

1. THE App SHALL present every Exercise as a text input field where the Learner types an answer.
2. WHEN a Lesson_Content_File contains exercises of type `multiple_choice`, `sentence_reorder`, or `fill_in_blank`, THE App SHALL treat all exercises as text-input questions rendered with a single text input field and a submit button.
3. THE App SHALL remove the `MultipleChoice` component, the `SentenceReorder` component, and the `FillInBlank` component from the codebase.
4. THE App SHALL use a single unified exercise component for all exercises that renders a prompt and a text input field.
5. THE `ExerciseType` type definition SHALL be reduced to a single type value `translation`.

### Requirement 2: Case-Insensitive and Punctuation-Insensitive Answer Validation

**User Story:** As a Learner, I want my answers to be accepted regardless of capitalization or punctuation differences, so that I am not penalized for minor formatting variations.

#### Acceptance Criteria

1. WHEN the Answer_Validator compares a submitted answer to the correct answer, THE Answer_Validator SHALL convert both strings to lowercase before comparison.
2. WHEN the Answer_Validator compares a submitted answer to the correct answer, THE Answer_Validator SHALL strip all Punctuation_Characters from both strings before comparison.
3. WHEN a Learner submits "magandang umaga" and the correct answer is "Magandang umaga!", THE Answer_Validator SHALL mark the answer as correct.
4. WHEN a Learner submits "Ano ang pangalan mo" and the correct answer is "Ano ang pangalan mo?", THE Answer_Validator SHALL mark the answer as correct.
5. THE Answer_Validator SHALL preserve whitespace normalization by collapsing multiple consecutive spaces into a single space and trimming leading and trailing whitespace before comparison.

### Requirement 3: Lesson Content Overhaul

**User Story:** As a Learner, I want each lesson's exercises to directly reflect the lesson's grammar topic or theme, so that I practice relevant material in context.

#### Acceptance Criteria

1. THE App SHALL restructure all Lesson_Content_Files so that every exercise prompt and expected answer relate to the Lesson's stated title and topic.
2. WHEN a Lesson covers a grammar topic (e.g., verb conjugation, sentence structure), THE Lesson_Content_File SHALL contain exercises that require the Learner to apply that grammar rule in typed answers.
3. WHEN a Lesson covers a vocabulary topic (e.g., greetings, numbers, food), THE Lesson_Content_File SHALL contain exercises that require the Learner to translate or produce vocabulary words and phrases from that topic.
4. THE App SHALL convert all existing `multiple_choice` exercises into text-input exercises by rephrasing the prompt so the Learner types the answer instead of selecting it.
5. THE App SHALL convert all existing `sentence_reorder` exercises into text-input exercises by rephrasing the prompt so the Learner types the complete sentence.
6. THE App SHALL set the `type` field of every exercise in every Lesson_Content_File to `translation`.
7. THE App SHALL remove the `options` field from all exercises in all Lesson_Content_Files.
8. THE App SHALL ensure that every exercise `correctAnswer` field is a string (not an array) in all Lesson_Content_Files.
9. WHEN a Lesson_Content_File contains a `sentence_reorder` exercise with a `correctAnswer` array, THE App SHALL join the array elements with spaces to produce a single string `correctAnswer`.

### Requirement 4: Remove Progress Page from UI

**User Story:** As a Learner, I want a simplified navigation without a dedicated progress page, so that the interface is streamlined.

#### Acceptance Criteria

1. THE App SHALL remove the `ProgressPage` component and its associated CSS file from the codebase.
2. THE NavBar SHALL remove the "Progress" link from the navigation menu.
3. THE App SHALL remove the `/progress` route from the router configuration.
4. WHEN a Learner navigates to `/progress` directly, THE App SHALL display the default route (Dashboard) or a not-found indication.

### Requirement 5: Retain Internal Progress Tracking Per Lesson

**User Story:** As a Learner, I want my lesson completion status to be tracked, so that I can see which lessons I have completed, which are in progress, and which I have not started when browsing the lesson list.

#### Acceptance Criteria

1. THE Progress_Tracker SHALL continue to persist lesson statuses (`not_started`, `in_progress`, `complete`) to localStorage.
2. WHEN a Learner opens a Lesson, THE Progress_Tracker SHALL update that Lesson's status to `in_progress`.
3. WHEN a Learner completes a Lesson with a score of 70 percent or higher, THE Progress_Tracker SHALL update that Lesson's status to `complete`.
4. THE LessonList page SHALL display each Lesson's current status (`Not Started`, `In Progress`, `Complete`) using the persisted progress data.
5. THE Dashboard SHALL continue to display the Learner's current tier level and summary information using persisted progress data.

### Requirement 6: Remove AI Features

**User Story:** As a Learner, I want the app to work entirely offline without AI dependencies, so that answer checking is instant and predictable.

#### Acceptance Criteria

1. THE App SHALL remove the Exercise_Generator_Client service and its associated test files from the codebase.
2. THE App SHALL remove the Verification_Service and its associated test files from the codebase.
3. THE LessonPlayer SHALL evaluate all answers locally using the Quiz_Engine without making server calls for answer verification.
4. THE LessonPlayer SHALL remove the "Generate More Practice" button and all AI exercise generation UI from the lesson completion screen.
5. THE LessonPlayer SHALL remove the "Checking your answer..." loading state and all AI verification UI indicators.
6. THE LessonPlayer SHALL remove the AI feedback display section that shows `result.feedback` text.
7. THE Quiz_Engine `evaluateAnswer` function SHALL be the sole mechanism for determining answer correctness.

### Requirement 7: Clean Up Unused Exercise Types from Type Definitions

**User Story:** As a developer, I want the type system to reflect the simplified exercise model, so that the codebase is consistent and maintainable.

#### Acceptance Criteria

1. THE `ExerciseType` union type SHALL contain only the value `translation`.
2. THE `Exercise` interface SHALL remove the optional `options` field.
3. THE `Exercise` interface SHALL define `correctAnswer` as type `string` (not `string | string[]`).
4. THE Quiz_Engine SHALL remove branching logic for `multiple_choice`, `fill_in_blank`, and `sentence_reorder` exercise types.
5. THE `exerciseValidation` service SHALL remove validation branches for `multiple_choice`, `fill_in_blank`, and `sentence_reorder` exercise types.
