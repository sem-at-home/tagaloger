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
    it('A2 tier has at least 10 lessons', () => {
      expect(a2Lessons.length).toBeGreaterThanOrEqual(10);
    });

    it('B1 tier has at least 10 lessons', () => {
      expect(b1Lessons.length).toBeGreaterThanOrEqual(10);
    });

    it('B2 tier has at least 10 lessons', () => {
      expect(b2Lessons.length).toBeGreaterThanOrEqual(10);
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
    it('Dutch A2 tier has at least 10 lessons', () => {
      expect(dutchA2Lessons.length).toBeGreaterThanOrEqual(10);
    });

    it('Dutch B1 tier has at least 10 lessons', () => {
      expect(dutchB1Lessons.length).toBeGreaterThanOrEqual(10);
    });

    it('Dutch B2 tier has at least 10 lessons', () => {
      expect(dutchB2Lessons.length).toBeGreaterThanOrEqual(10);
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
