# Requirements Document

## Introduction

This feature modifies the Tagalog/Dutch language learning app in two ways: (1) all lesson tiers (A2, B1, B2) are unlocked and accessible from the start, removing the tier progression gate, and (2) all exercises are converted to translation-only format where the user translates from English to the target language (Dutch or Tagalog). Multiple choice, fill-in-the-blank, and sentence reorder exercise types are removed.

## Glossary

- **App**: The Tagalog/Dutch language learning web application
- **Tier**: A CEFR proficiency level grouping of lessons (A2, B1, or B2)
- **Tier_Tab**: A clickable tab in the lesson list UI that allows navigation to a specific tier's lessons
- **Lesson_List_Page**: The page displaying all available lessons organized by tier
- **Lesson_Player**: The page that renders exercises for a given lesson and handles quiz flow
- **Exercise**: A single practice item within a lesson that the learner must answer
- **Translation_Exercise**: An exercise where the prompt displays an English phrase and the learner types the translation in the target language
- **Quiz_Engine**: The service that evaluates submitted answers against correct answers
- **Exercise_Generator**: The service that generates additional practice exercises on demand
- **Target_Language**: The language the learner is studying (Tagalog or Dutch)

## Requirements

### Requirement 1: All Tiers Unlocked by Default

**User Story:** As a learner, I want all lesson tiers (A2, B1, B2) to be accessible from the start, so that I can study any tier without completing previous tiers first.

#### Acceptance Criteria

1. THE Lesson_List_Page SHALL display all Tier_Tabs (A2, B1, B2) as unlocked and clickable regardless of lesson completion progress.
2. THE Lesson_List_Page SHALL render no lock icons on any Tier_Tab.
3. WHEN a learner selects any Tier_Tab, THE Lesson_List_Page SHALL load and display the lessons for that tier.
4. WHEN a learner navigates to a lesson in any tier, THE Lesson_Player SHALL load and render that lesson without requiring completion of lessons in other tiers.

### Requirement 2: Remove Tier Progression Gating Logic

**User Story:** As a learner, I want tier access to be independent of my completion progress, so that I am never blocked from accessing content.

#### Acceptance Criteria

1. THE App SHALL treat all tiers as unlocked without evaluating tier completion percentages.
2. THE App SHALL retain lesson completion tracking and tier completion percentage calculations for informational display purposes only.
3. WHEN progress data is loaded, THE Lesson_List_Page SHALL set the unlocked tiers to all three tiers (A2, B1, B2) without checking prior tier completion.

### Requirement 3: Translation-Only Exercise Rendering

**User Story:** As a learner, I want all exercises to be English-to-target-language translation exercises, so that I practice active recall of the target language consistently.

#### Acceptance Criteria

1. THE Lesson_Player SHALL render every exercise using the Translation_Exercise component, regardless of the exercise type stored in the lesson data.
2. THE Translation_Exercise SHALL display the prompt text (in English) and provide a text input for the learner to type the translation in the Target_Language.
3. WHEN a learner submits an answer to any exercise, THE Quiz_Engine SHALL evaluate the answer using case-insensitive string comparison against the correct answer.
4. IF the exercise type in the lesson data is "sentence_reorder", THEN THE Lesson_Player SHALL join the correct answer array into a single string for use as the expected translation answer.

### Requirement 4: Translation-Only Answer Evaluation

**User Story:** As a learner, I want my translation answers to be evaluated consistently, so that I receive accurate feedback on every exercise.

#### Acceptance Criteria

1. THE Quiz_Engine SHALL evaluate all exercise answers as string comparisons (case-insensitive, trimmed) regardless of the original exercise type.
2. WHEN the original exercise type is "sentence_reorder", THE Quiz_Engine SHALL convert the correct answer array to a space-joined string before comparison.
3. THE Quiz_Engine SHALL continue to support optional AI-based answer verification for translation answers.

### Requirement 5: Translation-Only Exercise Generation

**User Story:** As a learner, I want generated practice exercises to also be translation exercises, so that the additional practice matches the translation-only format.

#### Acceptance Criteria

1. WHEN the Exercise_Generator creates a new practice exercise, THE Exercise_Generator SHALL generate only translation-type exercises.
2. THE generated Translation_Exercise SHALL present an English prompt and expect a Target_Language answer.

### Requirement 6: Consistent Exercise Display in Quiz Complete Screen

**User Story:** As a learner, I want generated exercises on the quiz complete screen to also appear as translation exercises, so that the experience is uniform throughout the app.

#### Acceptance Criteria

1. WHEN the quiz complete screen renders generated exercises, THE Lesson_Player SHALL render each generated exercise using the Translation_Exercise component.
