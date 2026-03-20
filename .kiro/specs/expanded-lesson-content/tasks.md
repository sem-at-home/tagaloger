# Implementation Plan: Expanded Lesson Content

## Overview

Expand lesson content depth across Tagalog and Dutch (A2/B1/B2) by updating TypeScript types, tightening the content validator, adding property-based tests, updating the LessonPlayer UI, expanding existing lessons to 20–25 exercises, and authoring 90 new lessons per tier per language to reach the 100-lesson minimum.

## Tasks

- [x] 1. Update TypeScript types
  - Add `VocabularyNote` interface with `word`, `note` (≥ 30 chars), and optional `relatedWords` fields to `client/src/types/index.ts`
  - Update `LessonContent` so `introduction` is required (not optional) and add optional `vocabularyNotes?: VocabularyNote[]`
  - _Requirements: 5.1, 6.1_

- [ ] 2. Update content validator — new constraint checks
  - [x] 2.1 Add exercise count [20–25] assertions for all six (language, tier) groups in `content-validation.unit.test.ts`
    - Assert `exercises.length >= 20` and `exercises.length <= 25` per lesson with lesson ID in the failure message
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [x] 2.2 Write property test for exercise count bounds (Property 1)
    - **Property 1: Exercise count is in range [20, 25]**
    - **Validates: Requirements 1.1, 1.3, 1.4**
    - Use `fc.array(exerciseArb, { minLength: 1, maxLength: 30 })` and assert validator rejects counts outside [20, 25]

  - [x] 2.3 Add exercise type validity and variety assertions
    - Assert each exercise type is one of the four permitted types
    - Assert each lesson has ≥ 2 distinct exercise types
    - Assert grammar lessons have at least one `fill_in_blank` or `sentence_reorder`
    - Assert vocabulary lessons have at least one `translation`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 2.4 Write property test for exercise type validity (Property 2)
    - **Property 2: All exercise types are from the permitted set**
    - **Validates: Requirements 2.1, 2.2**
    - Generate exercises with `fc.string()` as type and assert validator rejects unknown types

  - [x] 2.5 Write property test for exercise type variety (Property 3)
    - **Property 3: Each lesson contains at least 2 distinct exercise types**
    - **Validates: Requirements 2.1, 2.3**
    - Generate lessons where all exercises share one type and assert validator rejects

  - [x] 2.6 Add explanation length assertions (≥ 20 chars per exercise)
    - Assert every exercise `explanation` is non-empty and ≥ 20 characters, with exercise ID in failure message
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 2.7 Write property test for explanation length (Property 6)
    - **Property 6: Every exercise explanation is at least 20 characters**
    - **Validates: Requirements 3.1, 3.2, 3.3**
    - Use `fc.string({ maxLength: 19 })` as explanation and assert validator rejects

  - [x] 2.8 Add introduction length assertions (≥ 50 chars per lesson)
    - Assert every lesson `content.introduction` is non-empty and ≥ 50 characters, with lesson ID in failure message
    - _Requirements: 6.1, 6.2_

  - [x] 2.9 Write property test for introduction length (Property 10)
    - **Property 10: Every lesson introduction is at least 50 characters**
    - **Validates: Requirements 6.1, 6.2**
    - Use `fc.string({ maxLength: 49 })` as introduction and assert validator rejects

  - [x] 2.10 Add grammar lesson completeness assertions
    - Assert every `type === "grammar"` lesson has `grammarRule` present, `grammarRule.explanation` ≥ 50 chars, and `grammarRule.examples.length >= 3`
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 2.11 Write property test for grammar rule completeness (Property 8)
    - **Property 8: Grammar lessons have a complete grammarRule**
    - **Validates: Requirements 4.1, 4.2, 4.3**
    - Generate grammar lessons with short explanations or < 3 examples and assert validator rejects

  - [x] 2.12 Add vocabulary lesson notes assertions
    - Assert every `type === "vocabulary"` lesson has `content.vocabularyNotes` present with ≥ 1 entry, each entry having non-empty `word` and `note` ≥ 30 chars
    - _Requirements: 5.2, 5.3, 5.4_

  - [x] 2.13 Write property test for vocabulary notes completeness (Property 9)
    - **Property 9: Vocabulary lessons have complete vocabularyNotes**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**
    - Generate vocabulary lessons with missing or short notes and assert validator rejects

  - [x] 2.14 Add exercise ID uniqueness assertions per language
    - Collect all exercise IDs across all lessons for each language separately; assert no duplicates, reporting both file paths and the duplicate ID
    - _Requirements: 8.1, 8.2, 8.3_

  - [x] 2.15 Write property test for exercise ID uniqueness (Property 13)
    - **Property 13: Exercise IDs are unique within a language**
    - **Validates: Requirements 8.1, 8.2, 8.3**
    - Generate two lessons sharing an exercise ID and assert validator rejects

  - [x] 2.16 Update lesson count assertions from ≥ 10 to ≥ 100 for all six (language, tier) groups
    - _Requirements: 9.1, 9.2, 9.3_

- [x] 3. Checkpoint — validator tests pass on current content
  - Ensure all existing validator tests still pass before modifying lesson files. Ask the user if questions arise.

- [ ] 4. Update LessonPlayer.tsx to render new content panels
  - [x] 4.1 Add `GrammarNotePanel` rendering for grammar lessons
    - Render `grammarRule.explanation` and all `grammarRule.examples` before exercise index 0 for grammar lessons
    - Add a "Review Grammar" button accessible during the lesson to re-display the panel
    - _Requirements: 4.4, 4.5_

  - [x] 4.2 Add `VocabularyNotePanel` rendering for vocabulary lessons
    - Render each `vocabularyNote` entry (`word`, `note`, optional `relatedWords`) as a dismissible panel
    - Show at lesson start or at the exercise where the word first appears
    - _Requirements: 5.5, 5.6_

  - [x] 4.3 Update introduction rendering to always show at exercise index 0
    - Remove the `currentIndex === 0` guard so introduction is always visible above exercise 1 when navigating back
    - _Requirements: 6.3, 6.4_

- [ ] 5. Expand existing Tagalog lessons to 20–25 exercises
  - [x] 5.1 Expand all 10 Tagalog A2 lessons (`content/lessons/a2/lesson-001.json` through `lesson-010.json`)
    - Bring each lesson to 20–25 exercises with ≥ 2 distinct types, all explanations ≥ 20 chars
    - Add `introduction` ≥ 50 chars if missing or too short
    - Add `vocabularyNotes` (≥ 1 entry, note ≥ 30 chars) to all vocabulary-type lessons
    - Ensure `grammarRule` is present and complete on all grammar-type lessons
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

  - [x] 5.2 Expand all 10 Tagalog B1 lessons (`content/lessons/b1/lesson-001.json` through `lesson-010.json`)
    - Same constraints as 5.1
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

  - [x] 5.3 Expand all 10 Tagalog B2 lessons (`content/lessons/b2/lesson-001.json` through `lesson-010.json`)
    - Same constraints as 5.1
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

- [x] 6. Expand existing Dutch lessons to 20–25 exercises
  - [x] 6.1 Expand all 10 Dutch A2 lessons (`content/lessons/dutch/a2/lesson-001.json` through `lesson-010.json`)
    - Same constraints as 5.1; use Dutch language content
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

  - [x] 6.2 Expand all 10 Dutch B1 lessons (`content/lessons/dutch/b1/lesson-001.json` through `lesson-010.json`)
    - Same constraints as 5.1; use Dutch language content
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

  - [x] 6.3 Expand all 10 Dutch B2 lessons (`content/lessons/dutch/b2/lesson-001.json` through `lesson-010.json`)
    - Same constraints as 5.1; use Dutch language content
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1_

- [x] 7. Checkpoint — expanded lessons pass all validator checks
  - Ensure all 60 expanded lessons pass the updated validator before authoring new lessons. Ask the user if questions arise.

- [x] 8. Author 90 new Tagalog A2 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/a2/`
  - Each lesson must satisfy all schema constraints: introduction ≥ 50 chars, 20–25 exercises, ≥ 2 distinct types, all explanations ≥ 20 chars, vocabularyNotes on vocabulary lessons, grammarRule on grammar lessons, unique exercise IDs prefixed `a2-0NN-ex-NN`
  - Distribute lesson types: vocabulary, grammar, reading, conversation across the 90 lessons
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 9. Author 90 new Tagalog B1 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/b1/`
  - Same constraints as task 8; use B1-level Tagalog content; exercise IDs prefixed `b1-0NN-ex-NN`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 10. Author 90 new Tagalog B2 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/b2/`
  - Same constraints as task 8; use B2-level Tagalog content; exercise IDs prefixed `b2-0NN-ex-NN`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 11. Author 90 new Dutch A2 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/dutch/a2/`
  - Same constraints as task 8; use Dutch A2 content; exercise IDs prefixed `dutch-a2-0NN-ex-NN`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 12. Author 90 new Dutch B1 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/dutch/b1/`
  - Same constraints as task 8; use Dutch B1 content; exercise IDs prefixed `dutch-b1-0NN-ex-NN`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 13. Author 90 new Dutch B2 lessons (`lesson-011.json` through `lesson-100.json`)
  - Create 90 new lesson JSON files in `content/lessons/dutch/b2/`
  - Same constraints as task 8; use Dutch B2 content; exercise IDs prefixed `dutch-b2-0NN-ex-NN`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.2, 6.1, 9.1_

- [x] 14. Final checkpoint — all tests pass
  - Ensure all validator tests pass (lesson counts ≥ 100, all schema constraints, ID uniqueness). Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests use `fast-check` (`import * as fc from 'fast-check'`) with `{ numRuns: 100 }`
- Each property test file should include a comment: `// Feature: expanded-lesson-content, Property N: <property text>`
- Exercise ID uniqueness is checked per-language, not globally across languages
- The validator is the single source of truth — no runtime schema enforcement is added
