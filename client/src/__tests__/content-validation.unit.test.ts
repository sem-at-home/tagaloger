import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getDashboardData, loadProgress, initProgressState } from '../services/progressTracker';
import { loadVocabularyState } from '../services/vocabularyBank';
import type { Lesson } from '../types';
import dutchVocabulary from '../../../content/vocabulary/dutch/master-word-list.json';

// Import all lesson JSON files via Vite's import.meta.glob
const a2Modules = import.meta.glob('../../../content/lessons/a2/*.json', { eager: true });
const b1Modules = import.meta.glob('../../../content/lessons/b1/*.json', { eager: true });
const b2Modules = import.meta.glob('../../../content/lessons/b2/*.json', { eager: true });

const dutchA2Modules = import.meta.glob('../../../content/lessons/dutch/a2/*.json', { eager: true });
const dutchB1Modules = import.meta.glob('../../../content/lessons/dutch/b1/*.json', { eager: true });
const dutchB2Modules = import.meta.glob('../../../content/lessons/dutch/b2/*.json', { eager: true });

function getLessons(modules: Record<string, unknown>): Lesson[] {
  return Object.values(modules)
    .map((mod) => (mod as { default: Lesson }).default)
    .filter(Boolean);
}

const a2Lessons = getLessons(a2Modules);
const b1Lessons = getLessons(b1Modules);
const b2Lessons = getLessons(b2Modules);

const dutchA2Lessons = getLessons(dutchA2Modules);
const dutchB1Lessons = getLessons(dutchB1Modules);
const dutchB2Lessons = getLessons(dutchB2Modules);

// ─── localStorage mock ───────────────────────────────────────────────────────

function makeEmptyLocalStorage() {
  return {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(() => null),
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Content validation — bundled lessons', () => {
  // Validates: Requirement 1.4
  describe('Lesson count per tier', () => {
    it('A2 tier has at least 100 lessons', () => {
      expect(a2Lessons.length).toBeGreaterThanOrEqual(100);
    });

    it('B1 tier has at least 100 lessons', () => {
      expect(b1Lessons.length).toBeGreaterThanOrEqual(100);
    });

    it('B2 tier has at least 100 lessons', () => {
      expect(b2Lessons.length).toBeGreaterThanOrEqual(100);
    });
  });

  // Validates: Requirement 7.1
  describe('Reading passages per tier', () => {
    it('A2 tier has at least 2 reading lessons', () => {
      const count = a2Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });

    it('B1 tier has at least 2 reading lessons', () => {
      const count = b1Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });

    it('B2 tier has at least 2 reading lessons', () => {
      const count = b2Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });
  });

  // Validates: Requirement 5.1
  describe('Grammar lesson ratio per tier', () => {
    it('A2 tier has at least 1 grammar lesson per 5 lessons', () => {
      const grammarCount = a2Lessons.filter((l) => l.type === 'grammar').length;
      const required = Math.floor(a2Lessons.length / 5);
      expect(grammarCount).toBeGreaterThanOrEqual(required);
    });

    it('B1 tier has at least 1 grammar lesson per 5 lessons', () => {
      const grammarCount = b1Lessons.filter((l) => l.type === 'grammar').length;
      const required = Math.floor(b1Lessons.length / 5);
      expect(grammarCount).toBeGreaterThanOrEqual(required);
    });

    it('B2 tier has at least 1 grammar lesson per 5 lessons', () => {
      const grammarCount = b2Lessons.filter((l) => l.type === 'grammar').length;
      const required = Math.floor(b2Lessons.length / 5);
      expect(grammarCount).toBeGreaterThanOrEqual(required);
    });
  });

  // Validates: Requirement 2.1
  describe('Exercise type coverage per tier', () => {
    const REQUIRED_TYPES = ['multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder'] as const;

    function getExerciseTypes(lessons: Lesson[]): Set<string> {
      const types = new Set<string>();
      for (const lesson of lessons) {
        for (const exercise of lesson.content.exercises) {
          types.add(exercise.type);
        }
      }
      return types;
    }

    it('A2 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(a2Lessons);
      for (const t of REQUIRED_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in A2 tier`).toBe(true);
      }
    });

    it('B1 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(b1Lessons);
      for (const t of REQUIRED_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in B1 tier`).toBe(true);
      }
    });

    it('B2 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(b2Lessons);
      for (const t of REQUIRED_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in B2 tier`).toBe(true);
      }
    });
  });
});

// Validates: Requirement 6.3
describe('getDashboardData', () => {
  it('returns currentTier, lastLessonAccessed, and vocabularyCount fields', () => {
    const state = initProgressState('A2', a2Lessons);
    const dashboard = getDashboardData(state);

    expect(dashboard).toHaveProperty('currentTier');
    expect(dashboard).toHaveProperty('lastLessonAccessed');
    expect(dashboard).toHaveProperty('vocabularyCount');
  });

  it('currentTier matches the starting level', () => {
    const state = initProgressState('B1', b1Lessons);
    const dashboard = getDashboardData(state);
    expect(dashboard.currentTier).toBe('B1');
  });

  it('vocabularyCount is a non-negative number', () => {
    const state = initProgressState('A2', a2Lessons);
    const dashboard = getDashboardData(state);
    expect(typeof dashboard.vocabularyCount).toBe('number');
    expect(dashboard.vocabularyCount).toBeGreaterThanOrEqual(0);
  });
});

// Validates: Requirement 6.5
describe('Initial state with no localStorage keys', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeEmptyLocalStorage());
  });

  it('loadProgress returns null when no progress key exists', () => {
    const result = loadProgress('tagalog');
    expect(result).toBeNull();
  });

  it('loadVocabularyState returns empty words and learnerWords when no key exists', () => {
    const result = loadVocabularyState('tagalog');
    expect(result).toEqual({ words: {}, learnerWords: {} });
  });

  it('initProgressState produces a valid state without errors', () => {
    expect(() => {
      const state = initProgressState('A2', a2Lessons);
      expect(state).toBeDefined();
      expect(state.learnerProfile.startingLevel).toBe('A2');
      expect(typeof state.vocabularyCount).toBe('number');
      expect(state.tierCompletion).toEqual({ A2: 0, B1: 0, B2: 0 });
    }).not.toThrow();
  });
});

// ─── Exercise Count [20–25] Validation ───────────────────────────────────────

// Validates: Requirements 1.1, 1.2, 1.3, 1.4
describe('Exercise count per lesson [20–25]', () => {
  function assertExerciseCount(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons) {
      const count = lesson.content.exercises.length;
      expect(
        count,
        `${groupLabel} — Lesson ${lesson.id}: expected >= 20 exercises, got ${count}`
      ).toBeGreaterThanOrEqual(20);
      expect(
        count,
        `${groupLabel} — Lesson ${lesson.id}: expected <= 25 exercises, got ${count}`
      ).toBeLessThanOrEqual(25);
    }
  }

  it('Tagalog A2: every lesson has 20–25 exercises', () => {
    assertExerciseCount(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: every lesson has 20–25 exercises', () => {
    assertExerciseCount(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: every lesson has 20–25 exercises', () => {
    assertExerciseCount(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: every lesson has 20–25 exercises', () => {
    assertExerciseCount(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: every lesson has 20–25 exercises', () => {
    assertExerciseCount(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: every lesson has 20–25 exercises', () => {
    assertExerciseCount(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Exercise Type Validity and Variety Validation ───────────────────────────

// Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
describe('Exercise type validity and variety per lesson', () => {
  const PERMITTED_TYPES = new Set(['multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder']);

  function assertExerciseTypeValidity(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons) {
      for (const exercise of lesson.content.exercises) {
        expect(
          PERMITTED_TYPES.has(exercise.type),
          `${groupLabel} — Lesson ${lesson.id}: exercise ${exercise.id} has invalid type '${exercise.type}'`
        ).toBe(true);
      }
    }
  }

  function assertExerciseTypeVariety(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons) {
      const types = new Set(lesson.content.exercises.map((e) => e.type));
      expect(
        types.size,
        `${groupLabel} — Lesson ${lesson.id}: expected >= 2 distinct exercise types, got ${types.size} (${[...types].join(', ')})`
      ).toBeGreaterThanOrEqual(2);
    }
  }

  function assertGrammarLessonProductiveTypes(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons.filter((l) => l.type === 'grammar')) {
      const hasProductiveType = lesson.content.exercises.some(
        (e) => e.type === 'fill_in_blank' || e.type === 'sentence_reorder'
      );
      expect(
        hasProductiveType,
        `${groupLabel} — Lesson ${lesson.id}: grammar lesson must have at least one 'fill_in_blank' or 'sentence_reorder' exercise`
      ).toBe(true);
    }
  }

  function assertVocabularyLessonTranslation(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons.filter((l) => l.type === 'vocabulary')) {
      const hasTranslation = lesson.content.exercises.some((e) => e.type === 'translation');
      expect(
        hasTranslation,
        `${groupLabel} — Lesson ${lesson.id}: vocabulary lesson must have at least one 'translation' exercise`
      ).toBe(true);
    }
  }

  it('Tagalog A2: all exercise types are valid', () => {
    assertExerciseTypeValidity(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog A2: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog A2: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog A2: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: all exercise types are valid', () => {
    assertExerciseTypeValidity(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B1: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B1: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B1: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: all exercise types are valid', () => {
    assertExerciseTypeValidity(b2Lessons, 'Tagalog B2');
  });

  it('Tagalog B2: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(b2Lessons, 'Tagalog B2');
  });

  it('Tagalog B2: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(b2Lessons, 'Tagalog B2');
  });

  it('Tagalog B2: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: all exercise types are valid', () => {
    assertExerciseTypeValidity(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch A2: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch A2: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch A2: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: all exercise types are valid', () => {
    assertExerciseTypeValidity(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B1: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B1: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B1: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: all exercise types are valid', () => {
    assertExerciseTypeValidity(dutchB2Lessons, 'Dutch B2');
  });

  it('Dutch B2: every lesson has >= 2 distinct exercise types', () => {
    assertExerciseTypeVariety(dutchB2Lessons, 'Dutch B2');
  });

  it('Dutch B2: grammar lessons have fill_in_blank or sentence_reorder', () => {
    assertGrammarLessonProductiveTypes(dutchB2Lessons, 'Dutch B2');
  });

  it('Dutch B2: vocabulary lessons have at least one translation exercise', () => {
    assertVocabularyLessonTranslation(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Dutch Content Validation ─────────────────────────────────────────────────

// Validates: Requirements 4.1, 4.2, 2.5
describe('Content validation — Dutch lessons', () => {
  const REQUIRED_EXERCISE_TYPES = ['multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder'] as const;

  function getExerciseTypes(lessons: Lesson[]): Set<string> {
    const types = new Set<string>();
    for (const lesson of lessons) {
      for (const exercise of lesson.content.exercises) {
        types.add(exercise.type);
      }
    }
    return types;
  }

  // Validates: Requirement 4.1
  describe('Dutch lesson count per tier', () => {
    it('Dutch A2 tier has at least 100 lessons', () => {
      expect(dutchA2Lessons.length).toBeGreaterThanOrEqual(100);
    });

    it('Dutch B1 tier has at least 100 lessons', () => {
      expect(dutchB1Lessons.length).toBeGreaterThanOrEqual(100);
    });

    it('Dutch B2 tier has at least 100 lessons', () => {
      expect(dutchB2Lessons.length).toBeGreaterThanOrEqual(100);
    });
  });

  // Validates: Requirement 4.2
  describe('Dutch vocabulary count', () => {
    it('Dutch master word list has at least 30 entries', () => {
      expect(Object.keys(dutchVocabulary).length).toBeGreaterThanOrEqual(30);
    });
  });

  // Validates: Requirement 4.5
  describe('Dutch reading passages per tier', () => {
    it('Dutch A2 tier has at least 2 reading lessons', () => {
      const count = dutchA2Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });

    it('Dutch B1 tier has at least 2 reading lessons', () => {
      const count = dutchB1Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });

    it('Dutch B2 tier has at least 2 reading lessons', () => {
      const count = dutchB2Lessons.filter((l) => l.type === 'reading').length;
      expect(count).toBeGreaterThanOrEqual(2);
    });
  });

  // Validates: Requirement 2.5
  describe('Dutch exercise type coverage per tier', () => {
    it('Dutch A2 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(dutchA2Lessons);
      for (const t of REQUIRED_EXERCISE_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in Dutch A2 tier`).toBe(true);
      }
    });

    it('Dutch B1 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(dutchB1Lessons);
      for (const t of REQUIRED_EXERCISE_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in Dutch B1 tier`).toBe(true);
      }
    });

    it('Dutch B2 tier contains all four exercise types across lessons', () => {
      const types = getExerciseTypes(dutchB2Lessons);
      for (const t of REQUIRED_EXERCISE_TYPES) {
        expect(types.has(t), `Missing exercise type '${t}' in Dutch B2 tier`).toBe(true);
      }
    });
  });
});

// ─── Explanation Length Validation ───────────────────────────────────────────

// Validates: Requirements 3.1, 3.2, 3.3
describe('Exercise explanation length per lesson [>= 20 chars]', () => {
  function assertExplanationLength(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons) {
      for (const exercise of lesson.content.exercises) {
        const len = (exercise.explanation ?? '').length;
        expect(
          len,
          `${groupLabel} — Lesson ${lesson.id}, exercise ${exercise.id}: explanation must be >= 20 chars, got ${len}`
        ).toBeGreaterThanOrEqual(20);
      }
    }
  }

  it('Tagalog A2: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: every exercise explanation is >= 20 chars', () => {
    assertExplanationLength(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Introduction Length Validation ──────────────────────────────────────────

// Validates: Requirements 6.1, 6.2
describe('Introduction length per lesson [>= 50 chars]', () => {
  function assertIntroductionLength(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons) {
      const intro = lesson.content.introduction ?? '';
      const len = intro.length;
      expect(
        len,
        `${groupLabel} — Lesson ${lesson.id}: introduction must be non-empty and >= 50 chars, got ${len}`
      ).toBeGreaterThanOrEqual(50);
    }
  }

  it('Tagalog A2: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: every lesson introduction is >= 50 chars', () => {
    assertIntroductionLength(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Vocabulary Lesson Notes Validation ──────────────────────────────────────

// Validates: Requirements 5.2, 5.3, 5.4
describe('Vocabulary lesson notes', () => {
  function assertVocabularyNotes(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons.filter((l) => l.type === 'vocabulary')) {
      const notes = lesson.content.vocabularyNotes;
      expect(
        notes,
        `${groupLabel} — Lesson ${lesson.id}: vocabulary lesson must have a vocabularyNotes array`
      ).toBeDefined();

      expect(
        notes!.length,
        `${groupLabel} — Lesson ${lesson.id}: vocabularyNotes must have >= 1 entry, got ${notes!.length}`
      ).toBeGreaterThanOrEqual(1);

      for (const entry of notes!) {
        expect(
          entry.word.length,
          `${groupLabel} — Lesson ${lesson.id}: vocabularyNotes entry has empty word`
        ).toBeGreaterThan(0);

        expect(
          entry.note.length,
          `${groupLabel} — Lesson ${lesson.id}: vocabularyNotes entry for word '${entry.word}' has note < 30 chars, got ${entry.note.length}`
        ).toBeGreaterThanOrEqual(30);
      }
    }
  }

  it('Tagalog A2: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: every vocabulary lesson has valid vocabularyNotes', () => {
    assertVocabularyNotes(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Grammar Lesson Completeness Validation ──────────────────────────────────

// Validates: Requirements 4.1, 4.2, 4.3
describe('Grammar lesson completeness', () => {
  function assertGrammarLessonCompleteness(lessons: Lesson[], groupLabel: string) {
    for (const lesson of lessons.filter((l) => l.type === 'grammar')) {
      expect(
        lesson.grammarRule,
        `${groupLabel} — Lesson ${lesson.id}: grammar lesson must have a grammarRule object`
      ).toBeDefined();

      const explanation = lesson.grammarRule?.explanation ?? '';
      expect(
        explanation.length,
        `${groupLabel} — Lesson ${lesson.id}: grammarRule.explanation must be >= 50 chars, got ${explanation.length}`
      ).toBeGreaterThanOrEqual(50);

      const examplesCount = lesson.grammarRule?.examples?.length ?? 0;
      expect(
        examplesCount,
        `${groupLabel} — Lesson ${lesson.id}: grammarRule.examples must have >= 3 entries, got ${examplesCount}`
      ).toBeGreaterThanOrEqual(3);
    }
  }

  it('Tagalog A2: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(a2Lessons, 'Tagalog A2');
  });

  it('Tagalog B1: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(b1Lessons, 'Tagalog B1');
  });

  it('Tagalog B2: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(b2Lessons, 'Tagalog B2');
  });

  it('Dutch A2: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(dutchA2Lessons, 'Dutch A2');
  });

  it('Dutch B1: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(dutchB1Lessons, 'Dutch B1');
  });

  it('Dutch B2: every grammar lesson has a complete grammarRule', () => {
    assertGrammarLessonCompleteness(dutchB2Lessons, 'Dutch B2');
  });
});

// ─── Exercise ID Uniqueness Validation ───────────────────────────────────────

// Validates: Requirements 8.1, 8.2, 8.3
describe('Exercise ID uniqueness per language', () => {
  function collectExerciseIds(modules: Record<string, unknown>[]): Map<string, string[]> {
    // Returns a map of exerciseId -> array of lesson IDs where it appears
    const idToLessons = new Map<string, string[]>();
    for (const moduleGroup of modules) {
      for (const [, mod] of Object.entries(moduleGroup)) {
        const lesson = (mod as { default: Lesson }).default;
        if (!lesson) continue;
        for (const exercise of lesson.content.exercises) {
          const existing = idToLessons.get(exercise.id);
          if (existing) {
            existing.push(lesson.id);
          } else {
            idToLessons.set(exercise.id, [lesson.id]);
          }
        }
      }
    }
    return idToLessons;
  }

  it('Tagalog: all exercise IDs are unique across A2 + B1 + B2 lessons', () => {
    const idToLessons = collectExerciseIds([a2Modules, b1Modules, b2Modules]);
    for (const [exerciseId, lessonIds] of idToLessons) {
      expect(
        lessonIds.length,
        `Tagalog — duplicate exercise ID '${exerciseId}' found in lessons: ${lessonIds.join(', ')}`
      ).toBe(1);
    }
  });

  it('Dutch: all exercise IDs are unique across A2 + B1 + B2 lessons', () => {
    const idToLessons = collectExerciseIds([dutchA2Modules, dutchB1Modules, dutchB2Modules]);
    for (const [exerciseId, lessonIds] of idToLessons) {
      expect(
        lessonIds.length,
        `Dutch — duplicate exercise ID '${exerciseId}' found in lessons: ${lessonIds.join(', ')}`
      ).toBe(1);
    }
  });
});
