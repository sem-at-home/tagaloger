# Design Document: Expanded Lesson Content

## Overview

This feature expands the depth and quality of lesson content across all supported languages (Tagalog and Dutch) and CEFR levels (A2, B1, B2). The changes fall into three categories:

1. **Schema extensions** — add `vocabularyNotes` to `LessonContent` and tighten constraints on existing fields
2. **Content authoring** — expand all existing lessons to 20–25 exercises and add required notes; author 90 new lessons per language to reach the 100-lesson-per-tier minimum
3. **Validator enforcement** — update `content-validation.unit.test.ts` to assert all new constraints
4. **UI updates** — update `LessonPlayer.tsx` to render grammar notes, vocabulary notes, and always-visible introductions

The feature does not change the runtime data-fetching path (lessons are still served via `/api/content/:lang/lessons/:tier`) or the SRS/progress-tracking logic.

## Architecture

```mermaid
graph TD
    subgraph Content Layer
        A[content/lessons/a2…b2/*.json] -->|served by| B[Express /api/content]
        C[content/lessons/dutch/a2…b2/*.json] -->|served by| B
    end

    subgraph Validation Layer
        D[content-validation.unit.test.ts] -->|imports via glob| A
        D -->|imports via glob| C
        D -->|asserts schema rules| E[Vitest]
    end

    subgraph Client Layer
        B -->|fetch| F[LessonPlayer.tsx]
        F -->|renders| G[GrammarNotePanel]
        F -->|renders| H[VocabularyNotePanel]
        F -->|renders| I[Exercise Components]
    end
```

The validator runs at test time (CI / local `vitest --run`), not at runtime. No server-side schema enforcement is added — the test suite is the single source of truth for content correctness.

## Components and Interfaces

### TypeScript Type Changes (`client/src/types/index.ts`)

```typescript
// New type for vocabulary notes
export interface VocabularyNote {
  word: string;           // non-empty
  note: string;           // >= 30 characters
  relatedWords?: string[];
}

// Updated LessonContent — introduction is now required (was optional)
export interface LessonContent {
  introduction: string;   // required, >= 50 chars (was optional)
  exercises: Exercise[];  // 20–25 entries
  vocabularyNotes?: VocabularyNote[]; // required when lesson.type === 'vocabulary'
}

// GrammarRule already exists; add minimum constraints in validator only
// (no type change needed — constraints are enforced at test time)
```

### New UI Components

**`GrammarNotePanel`** (inline in `LessonPlayer.tsx` or extracted to `components/GrammarNotePanel.tsx`)
- Props: `grammarRule: GrammarRule`
- Renders `grammarRule.explanation` and all `grammarRule.examples` as a styled panel
- Shown before exercise index 0 for grammar lessons; accessible via a "Review Grammar" button during the lesson

**`VocabularyNotePanel`** (inline or `components/VocabularyNotePanel.tsx`)
- Props: `notes: VocabularyNote[]`, `onDismiss: () => void`
- Renders each note's `word`, `note`, and optional `relatedWords`
- Dismissible per-note; shown at lesson start or at the exercise where the word first appears

### Validator Changes (`content-validation.unit.test.ts`)

New test groups to add:

| Group | What it checks |
|---|---|
| Exercise count [20–25] | Each lesson has between 20 and 25 exercises |
| Exercise type validity | All exercise types are in the permitted set |
| Exercise type variety | Each lesson has ≥ 2 distinct types |
| Grammar lesson constraints | type=grammar → grammarRule present, explanation ≥ 50 chars, ≥ 3 examples |
| Vocabulary lesson constraints | type=vocabulary → vocabularyNotes present, ≥ 1 entry, each note ≥ 30 chars |
| Explanation length | Every exercise explanation ≥ 20 chars |
| Introduction length | Every lesson introduction ≥ 50 chars |
| Exercise ID uniqueness | No duplicate exercise IDs within a language |
| Lesson count per tier | Each (language, tier) has ≥ 100 lessons |

## Data Models

### Updated Lesson JSON Schema

```json
{
  "id": "a2-lesson-001",
  "tier": "A2",
  "sequence": 1,
  "type": "vocabulary",
  "title": "...",
  "content": {
    "introduction": "At least 50 characters of context-setting text...",
    "exercises": [
      {
        "id": "a2-001-ex-01",
        "type": "multiple_choice | fill_in_blank | translation | sentence_reorder",
        "prompt": "...",
        "options": ["..."],
        "correctAnswer": "...",
        "explanation": "At least 20 characters explaining the answer..."
      }
    ],
    "vocabularyNotes": [
      {
        "word": "kumusta",
        "note": "At least 30 characters of etymology, usage, or context...",
        "relatedWords": ["kamusta", "musta"]
      }
    ]
  },
  "grammarRule": {
    "explanation": "At least 50 characters describing the grammar rule...",
    "examples": ["Example 1", "Example 2", "Example 3"]
  }
}
```

### Field Constraints Summary

| Field | Constraint | Applies To |
|---|---|---|
| `content.introduction` | required, ≥ 50 chars | all lessons |
| `content.exercises` | 20–25 entries | all lessons |
| `exercise.type` | one of 4 permitted types | all exercises |
| `exercise.explanation` | required, ≥ 20 chars | all exercises |
| `content.vocabularyNotes` | required, ≥ 1 entry | vocabulary lessons |
| `vocabularyNote.note` | ≥ 30 chars | each note entry |
| `grammarRule` | required object | grammar lessons |
| `grammarRule.explanation` | ≥ 50 chars | grammar lessons |
| `grammarRule.examples` | ≥ 3 entries | grammar lessons |
| lessons per (language, tier) | ≥ 100 | all tiers, all languages |
| exercise `id` | unique within language | all exercises |

### Content Authoring Scale

Current state: 10 lessons per tier per language (60 total across 2 languages × 3 tiers).
Target: 100 lessons per tier per language (600 total).
New lessons to author: 90 per tier per language = 540 new lesson JSON files.

Each new lesson must satisfy all schema constraints from day one. A content generation script (`scripts/generate-lesson-stubs.ts`) will scaffold stub files with the correct structure, which content authors then fill in.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Exercise count is in range [20, 25]

*For any* lesson JSON file in any language's lesson directory, the number of entries in `content.exercises` must be greater than or equal to 20 and less than or equal to 25.

**Validates: Requirements 1.1, 1.3, 1.4**

### Property 2: All exercise types are from the permitted set

*For any* exercise in any lesson, the `type` field must be one of `multiple_choice`, `fill_in_blank`, `translation`, or `sentence_reorder`.

**Validates: Requirements 2.1, 2.2**

### Property 3: Each lesson contains at least 2 distinct exercise types

*For any* lesson, the set of distinct `type` values across all its exercises must have cardinality ≥ 2.

**Validates: Requirements 2.1, 2.3**

### Property 4: Grammar lessons have productive exercise types

*For any* lesson with `type === "grammar"`, at least one exercise must have type `fill_in_blank` or `sentence_reorder`.

**Validates: Requirements 2.4**

### Property 5: Vocabulary lessons have at least one translation exercise

*For any* lesson with `type === "vocabulary"`, at least one exercise must have type `translation`.

**Validates: Requirements 2.5**

### Property 6: Every exercise explanation is at least 20 characters

*For any* exercise in any lesson, the `explanation` field must be a non-empty string with length ≥ 20.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 7: Explanation visibility toggles on answer submission

*For any* exercise rendered in `LessonPlayer`, the explanation must not be visible before the learner submits an answer, and must be visible after submission regardless of whether the answer was correct or incorrect.

**Validates: Requirements 3.4, 3.5**

### Property 8: Grammar lessons have a complete grammarRule

*For any* lesson with `type === "grammar"`, the `grammarRule` object must be present, `grammarRule.explanation` must be ≥ 50 characters, and `grammarRule.examples` must contain ≥ 3 entries.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 9: Vocabulary lessons have complete vocabularyNotes

*For any* lesson with `type === "vocabulary"`, `content.vocabularyNotes` must be present, contain ≥ 1 entry, and each entry must have a non-empty `word` and a `note` of ≥ 30 characters.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

### Property 10: Every lesson introduction is at least 50 characters

*For any* lesson, `content.introduction` must be a non-empty string with length ≥ 50.

**Validates: Requirements 6.1, 6.2**

### Property 11: Invalid lesson schema produces a structured error report

*For any* lesson JSON file that violates a schema constraint, the validator must produce an error that includes the file path, the failing field name, and a human-readable description of the violation.

**Validates: Requirements 7.2**

### Property 12: Existing valid lessons remain valid after schema update

*For any* lesson JSON file that was valid before this feature, it must still pass validation after the schema changes (backward compatibility).

**Validates: Requirements 7.3**

### Property 13: Exercise IDs are unique within a language

*For any* two exercises belonging to the same language's lesson directory tree, their `id` fields must be distinct.

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 14: Each CEFR tier per language has at least 100 lessons

*For any* (language, tier) combination supported by the app (Tagalog A2/B1/B2, Dutch A2/B1/B2), the count of valid lesson JSON files in the corresponding directory must be ≥ 100.

**Validates: Requirements 9.1, 9.2, 9.3**

## Error Handling

### Validator Errors

The content validator (`content-validation.unit.test.ts`) uses Vitest's `expect` with descriptive failure messages. Each assertion includes:
- The lesson ID or file path
- The field that failed
- The actual value vs. the expected constraint

Example pattern:
```typescript
expect(
  lesson.content.exercises.length,
  `Lesson ${lesson.id}: expected 20–25 exercises, got ${lesson.content.exercises.length}`
).toBeGreaterThanOrEqual(20);
```

### LessonPlayer Runtime Errors

- If a lesson is fetched without `content.introduction`, the introduction panel is simply not rendered (graceful degradation for legacy content during migration).
- If `grammarRule` is absent on a grammar lesson (should not happen post-validation), the grammar note panel is skipped.
- If `vocabularyNotes` is absent on a vocabulary lesson, the vocabulary note panel is skipped.
- All existing error states (fetch failure, 404) are unchanged.

### Content Authoring Errors

The stub generator script will validate its own output before writing files, so malformed stubs are caught at generation time rather than at test time.

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are used. Unit tests cover specific examples and integration points; property tests verify universal invariants across all generated inputs.

### Unit Tests (additions to `content-validation.unit.test.ts`)

These test concrete, enumerable facts about the actual lesson files on disk:

- Each (language, tier) directory has ≥ 100 lesson files
- All exercise IDs are unique within each language
- All existing lessons still pass the original checks (backward compatibility)
- `LessonPlayer` renders the introduction at exercise index 0
- `LessonPlayer` renders `GrammarNotePanel` before exercise index 0 for grammar lessons
- `LessonPlayer` renders `VocabularyNotePanel` for vocabulary lessons
- `LessonPlayer` hides explanation before answer, shows it after

### Property-Based Tests

The property-based testing library is **fast-check** (already used in the existing property test files in `client/src/__tests__/`).

Each property test runs a minimum of 100 iterations.

Tag format: `// Feature: expanded-lesson-content, Property N: <property text>`

| Property | Test description | fast-check arbitraries |
|---|---|---|
| P1 | Exercise count [20,25] | `fc.record({ exercises: fc.array(exerciseArb, {minLength: 1, maxLength: 30}) })` — assert validator rejects outside [20,25] |
| P2 | Exercise type validity | `fc.record({ type: fc.string() })` — assert validator rejects unknown types |
| P3 | ≥ 2 distinct exercise types | `fc.array(exerciseArb)` with single type — assert validator rejects |
| P6 | Explanation ≥ 20 chars | `fc.string({ maxLength: 19 })` as explanation — assert validator rejects |
| P8 | Grammar rule completeness | `fc.record({ grammarRule: ... })` with short explanation or < 3 examples — assert validator rejects |
| P9 | Vocabulary notes completeness | `fc.record({ vocabularyNotes: fc.array(...) })` with short notes — assert validator rejects |
| P10 | Introduction ≥ 50 chars | `fc.string({ maxLength: 49 })` as introduction — assert validator rejects |
| P13 | Exercise ID uniqueness | Generate two lessons sharing an exercise ID — assert validator rejects |

**Property Test Configuration:**
- Library: `fast-check` (import as `import * as fc from 'fast-check'`)
- Minimum iterations: `{ numRuns: 100 }` passed to `fc.assert`
- Each test references its design property in a comment

### Content Authoring Tests

The existing content-validation tests for lesson count will be updated from `>= 10` to `>= 100`. All other existing tests remain unchanged and continue to pass.
