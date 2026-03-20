# Requirements Document

## Introduction

This feature expands the content depth of existing lessons across all supported languages (Tagalog and Dutch) and CEFR levels (A2, B1, B2). Currently each lesson contains 5–7 exercises with brief post-answer explanations. The expansion adds more exercises per lesson, richer inline explanations, and structured grammar/vocabulary notes so learners get more practice and better understand the material being taught.

## Glossary

- **Lesson**: A JSON file in `content/lessons/` representing a single learning unit with a type, tier, exercises, and optional grammar rule or reading passage.
- **Exercise**: A single interactive challenge within a lesson (multiple_choice, fill_in_blank, translation, or sentence_reorder).
- **Explanation**: Text shown to the learner after answering an exercise, describing why the answer is correct and providing linguistic context.
- **Grammar_Note**: A structured block within a lesson that explains a grammar concept with a rule description and worked examples, distinct from per-exercise explanations.
- **Vocabulary_Note**: A structured block that provides word-level detail (etymology, usage tips, related words) for key vocabulary introduced in a lesson.
- **Lesson_Introduction**: The optional `introduction` field in `LessonContent` shown at the start of a lesson before the first exercise.
- **LessonPlayer**: The React component (`LessonPlayer.tsx`) that renders lessons and exercises to the learner.
- **Content_Validator**: The test suite (`content-validation.unit.test.ts`) that validates lesson JSON files against the expected schema.
- **Exercise_Count**: The number of exercises in a single lesson's `content.exercises` array.
- **CEFR**: Common European Framework of Reference for Languages — the A2/B1/B2 proficiency tiers used by the app.

## Requirements

### Requirement 1: Minimum Exercise Count Per Lesson

**User Story:** As a language learner, I want each lesson to contain enough exercises to give me meaningful practice, so that I build confidence and retention before moving on.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce a minimum Exercise_Count of 20 exercises per lesson.
2. WHEN a lesson JSON file contains fewer than 20 exercises, THE Content_Validator SHALL report a validation error identifying the lesson ID and the actual count.
3. THE Lesson JSON schema SHALL permit a maximum of 25 exercises per lesson to keep sessions focused.
4. WHEN a lesson JSON file contains more than 25 exercises, THE Content_Validator SHALL report a validation error.

---

### Requirement 2: Exercise Type Variety Within a Lesson

**User Story:** As a language learner, I want each lesson to use multiple exercise types, so that I practice the material from different angles and avoid monotony.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that each lesson contains at least 2 distinct exercise types drawn exclusively from: `multiple_choice`, `fill_in_blank`, `translation`, `sentence_reorder`.
2. WHEN a lesson contains an exercise with a type outside the four permitted types, THE Content_Validator SHALL report a validation error identifying the lesson ID and the invalid type.
3. WHEN a lesson contains only one exercise type, THE Content_Validator SHALL report a validation error identifying the lesson ID and the single type used.
4. WHERE a lesson is of type `grammar`, THE Content_Validator SHALL enforce that at least one exercise is of type `fill_in_blank` or `sentence_reorder` to test productive use of the grammar rule.
5. WHERE a lesson is of type `vocabulary`, THE Content_Validator SHALL enforce that at least one exercise is of type `translation`.

---

### Requirement 3: Meaningful Per-Exercise Explanations

**User Story:** As a language learner, I want to see a clear explanation after each exercise, so that I understand why my answer was right or wrong and learn the underlying rule.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that every exercise has a non-empty `explanation` field.
2. THE Content_Validator SHALL enforce that every `explanation` field contains at least 20 characters.
3. WHEN an exercise `explanation` is missing or fewer than 20 characters, THE Content_Validator SHALL report a validation error with the exercise ID.
4. WHEN a learner submits an answer, THE LessonPlayer SHALL display the exercise's `explanation` text regardless of whether the answer was correct or incorrect.
5. WHILE a learner has not yet submitted an answer for the current exercise, THE LessonPlayer SHALL NOT display the explanation for that exercise.

---

### Requirement 4: Grammar Notes for Grammar Lessons

**User Story:** As a language learner, I want grammar lessons to include a structured grammar note, so that I have a clear reference for the rule being practiced.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that every lesson with `type` equal to `grammar` includes a `grammarRule` object.
2. THE Content_Validator SHALL enforce that the `grammarRule.explanation` field is non-empty and contains at least 50 characters.
3. THE Content_Validator SHALL enforce that `grammarRule.examples` contains at least 3 entries.
4. WHEN a learner starts a grammar lesson, THE LessonPlayer SHALL display the `grammarRule.explanation` and all `grammarRule.examples` before the first exercise.
5. WHEN a learner navigates back to the grammar note panel, THE LessonPlayer SHALL display the same `grammarRule` content without reloading the lesson.

---

### Requirement 5: Vocabulary Notes for Vocabulary Lessons

**User Story:** As a language learner, I want vocabulary lessons to include word-level notes for key terms, so that I understand etymology, usage, and related words beyond just the translation.

#### Acceptance Criteria

1. THE Lesson JSON schema SHALL support a `vocabularyNotes` array on `LessonContent`, where each entry contains: `word` (string), `note` (string of at least 30 characters), and an optional `relatedWords` array of strings.
2. THE Content_Validator SHALL enforce that every lesson with `type` equal to `vocabulary` includes a `vocabularyNotes` array containing at least one entry.
3. WHEN a vocabulary lesson is missing a `vocabularyNotes` array or the array is empty, THE Content_Validator SHALL report a validation error identifying the lesson ID.
4. THE Content_Validator SHALL enforce that each `vocabularyNotes` entry has a non-empty `word` and a `note` of at least 30 characters.
5. WHERE a lesson includes `vocabularyNotes`, THE LessonPlayer SHALL display each vocabulary note at the point in the exercise sequence where the noted word first appears, or grouped at the start of the lesson if no specific exercise references the word.
6. WHERE a lesson includes `vocabularyNotes`, THE LessonPlayer SHALL make each note dismissible so the learner can hide it and focus on the exercise.

---

### Requirement 6: Enriched Lesson Introduction

**User Story:** As a language learner, I want each lesson to open with a clear introduction that sets context for what I'm about to learn, so that I understand the topic before diving into exercises.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that every lesson includes a non-empty `introduction` field in `LessonContent`.
2. THE Content_Validator SHALL enforce that every `introduction` contains at least 50 characters.
3. WHEN a learner opens a lesson, THE LessonPlayer SHALL display the `introduction` text before the first exercise.
4. WHEN a learner has already seen the introduction and navigates back to exercise 1, THE LessonPlayer SHALL still display the introduction above the first exercise.

---

### Requirement 7: Content Authoring — Lesson JSON Schema Validity

**User Story:** As a content author, I want a clear and validated JSON schema for lesson files, so that I can add new exercises and notes without introducing structural errors.

#### Acceptance Criteria

1. THE Content_Validator SHALL validate all lesson JSON files in `content/lessons/` against the lesson schema on every test run.
2. WHEN a lesson JSON file fails schema validation, THE Content_Validator SHALL report the file path, the failing field, and a human-readable error message.
3. THE Lesson JSON schema SHALL be backward-compatible: existing fields (`id`, `tier`, `sequence`, `type`, `title`, `content.introduction`, `content.exercises`, `grammarRule`, `readingPassage`) SHALL remain valid without modification.
4. THE Content_Validator SHALL validate lesson files for both Tagalog (`content/lessons/`) and Dutch (`content/lessons/dutch/`) directory trees.

---

### Requirement 8: Exercise ID Uniqueness

**User Story:** As a content author, I want exercise IDs to be unique across all lessons, so that progress tracking and quiz scoring work correctly.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that every exercise `id` is unique across all lesson files for a given language.
2. WHEN a duplicate exercise `id` is detected, THE Content_Validator SHALL report both file paths and the duplicate ID.
3. THE Content_Validator SHALL check ID uniqueness separately for each language's lesson directory.

---

### Requirement 9: Minimum Lesson Count Per CEFR Level Per Language

**User Story:** As a language learner, I want each proficiency level to contain a substantial number of lessons, so that I have enough material to genuinely progress through the curriculum.

#### Acceptance Criteria

1. THE Content_Validator SHALL enforce that each CEFR level (A2, B1, B2) contains at least 100 lessons per supported language (Tagalog and Dutch).
2. WHEN a CEFR level for a given language contains fewer than 100 lessons, THE Content_Validator SHALL report a validation error identifying the language, the CEFR level, and the actual lesson count.
3. THE Content_Validator SHALL count lessons by enumerating valid lesson JSON files in the corresponding directory (e.g., `content/lessons/a2/` for Tagalog A2, `content/lessons/dutch/a2/` for Dutch A2).
4. WHEN a lesson JSON file fails schema validation, THE Content_Validator SHALL exclude it from the lesson count and report both the schema error and the resulting count shortfall separately.
