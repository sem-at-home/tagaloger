import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { evaluateAnswer, normalize } from '../services/quizEngine';
import type { Exercise } from '../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Build a minimal translation exercise with the given correctAnswer */
function makeExercise(correctAnswer: string): Exercise {
  return {
    id: 'test-ex',
    type: 'translation',
    prompt: 'Translate this',
    correctAnswer,
    explanation: 'Test explanation',
  };
}

/** Arbitrary that produces non-empty strings (after normalization) */
const nonEmptyNormalizedArb = fc
  .string({ minLength: 1, maxLength: 80, unit: 'grapheme-ascii' })
  .filter((s) => normalize(s).length > 0);

/** Characters that are stripped by normalize (punctuation) */
const punctuationChars = '.,;:!?\'"-()[]{}…–—/\\@#$%^&*+=<>~`';

/** Whitespace variants */
const extraWhitespaceArb = fc.stringOf(
  fc.constantFrom(' ', '  ', '\t', '\n'),
  { minLength: 1, maxLength: 4 }
);

// ─── Property Tests ──────────────────────────────────────────────────────────

describe('Feature: lessons-content-overhaul, Property 1: Answer normalization equivalence', () => {
  /**
   * Validates: Requirements 2.1, 2.2, 2.5
   *
   * For any two strings a and b, evaluateAnswer() shall return correct: true
   * if and only if normalize(a) === normalize(b).
   */
  it('evaluateAnswer returns correct: true iff normalize(correctAnswer) === normalize(submitted)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 80, unit: 'grapheme-ascii' }),
        fc.string({ minLength: 0, maxLength: 80, unit: 'grapheme-ascii' }),
        (a, b) => {
          const exercise = makeExercise(a);
          const result = evaluateAnswer(exercise, b);
          const normalizedEqual = normalize(a) === normalize(b);

          expect(result.correct).toBe(normalizedEqual);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 2.1, 2.2, 2.5
   *
   * Pairs that differ only in case should match.
   */
  it('answers differing only in case are marked correct', () => {
    fc.assert(
      fc.property(nonEmptyNormalizedArb, (base) => {
        // Generate an upper-cased variant
        const upper = base.toUpperCase();
        const lower = base.toLowerCase();

        const exercise = makeExercise(upper);
        const result = evaluateAnswer(exercise, lower);

        expect(result.correct).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 2.1, 2.2, 2.5
   *
   * Pairs that differ only in punctuation should match.
   */
  it('answers differing only in punctuation are marked correct', () => {
    fc.assert(
      fc.property(
        nonEmptyNormalizedArb,
        fc.stringOf(fc.constantFrom(...punctuationChars.split('')), {
          minLength: 1,
          maxLength: 5,
        }),
        (base, punct) => {
          // One version has punctuation appended, the other doesn't
          const withPunct = base + punct;
          const exercise = makeExercise(withPunct);
          const result = evaluateAnswer(exercise, base);

          expect(result.correct).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 2.1, 2.2, 2.5
   *
   * Pairs that differ only in whitespace (extra spaces, tabs) should match.
   */
  it('answers differing only in whitespace are marked correct', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 15, unit: 'grapheme-ascii' }).filter(
            (s) => normalize(s).length > 0 && !/\s/.test(s)
          ),
          { minLength: 2, maxLength: 6 }
        ),
        extraWhitespaceArb,
        (words, ws) => {
          const normalSpaced = words.join(' ');
          const weirdSpaced = words.join(ws);

          const exercise = makeExercise(normalSpaced);
          const result = evaluateAnswer(exercise, weirdSpaced);

          expect(result.correct).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Feature: lessons-content-overhaul, Property 2: Normalization idempotence', () => {
  /**
   * Validates: Requirements 2.1, 2.2, 2.5
   *
   * For any string s, applying the normalization function twice shall produce
   * the same result as applying it once: normalize(normalize(s)) === normalize(s).
   */
  it('normalize is idempotent: normalize(normalize(s)) === normalize(s)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100, unit: 'grapheme-ascii' }),
        (s) => {
          const once = normalize(s);
          const twice = normalize(once);

          expect(twice).toBe(once);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Feature: lessons-content-overhaul, Property 4: Normalization symmetry', () => {
  /**
   * Validates: Requirements 2.1, 2.2
   *
   * For any two strings a and b, if evaluateAnswer() with correctAnswer = a
   * and submitted = b returns correct: true, then evaluateAnswer() with
   * correctAnswer = b and submitted = a shall also return correct: true.
   */
  it('evaluateAnswer is symmetric: if (a,b) is correct then (b,a) is correct', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 80, unit: 'grapheme-ascii' }),
        fc.string({ minLength: 0, maxLength: 80, unit: 'grapheme-ascii' }),
        (a, b) => {
          const resultAB = evaluateAnswer(makeExercise(a), b);
          const resultBA = evaluateAnswer(makeExercise(b), a);

          if (resultAB.correct) {
            expect(resultBA.correct).toBe(true);
          }
          if (resultBA.correct) {
            expect(resultAB.correct).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ─── Property 3: Lesson content structural validity ──────────────────────────

import * as fs from 'fs';
import * as path from 'path';

/** Recursively collect all .json files under a directory */
function collectJsonFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results;
}

describe('Feature: lessons-content-overhaul, Property 3: Lesson content structural validity', () => {
  /**
   * Validates: Requirements 3.6, 3.7, 3.8
   *
   * For any exercise in any lesson content JSON file in content/lessons/,
   * the exercise shall have type equal to "translation", shall not have an
   * options field, and correctAnswer shall be a string (not an array).
   */
  const lessonsDir = path.resolve(__dirname, '../../../content/lessons/');
  const jsonFiles = collectJsonFiles(lessonsDir);

  it('all lesson JSON files are found', () => {
    expect(jsonFiles.length).toBeGreaterThan(0);
  });

  it('every exercise has type "translation", no options field, and correctAnswer is a string', () => {
    for (const filePath of jsonFiles) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const lesson = JSON.parse(raw);
      const exercises: unknown[] = lesson.content?.exercises ?? [];
      const relPath = path.relative(lessonsDir, filePath);

      for (const ex of exercises) {
        const exercise = ex as Record<string, unknown>;

        expect(exercise.type).toBe('translation');
        expect(exercise).not.toHaveProperty('options');
        expect(typeof exercise.correctAnswer).toBe('string');
      }
    }
  });
});
