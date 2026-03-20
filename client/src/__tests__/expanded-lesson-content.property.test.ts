import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import type { Exercise, ExerciseType, VocabularyNote } from '../types';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const exerciseTypeArb = fc.constantFrom<ExerciseType>(
  'multiple_choice',
  'fill_in_blank',
  'translation',
  'sentence_reorder'
);

const exerciseArb: fc.Arbitrary<Exercise> = fc.record({
  id: fc.uuid(),
  type: exerciseTypeArb,
  prompt: fc.string({ minLength: 1, maxLength: 100 }),
  correctAnswer: fc.string({ minLength: 1, maxLength: 100 }),
  explanation: fc.string({ minLength: 20, maxLength: 200 }),
});

// ─── Inline validators ───────────────────────────────────────────────────────

function isValidExerciseCount(exercises: Exercise[]): boolean {
  return exercises.length >= 20 && exercises.length <= 25;
}

function validateIntroductionLength(lesson: { content: { introduction: string } }): boolean {
  return lesson.content.introduction.length >= 50;
}

const PERMITTED_EXERCISE_TYPES: ExerciseType[] = [
  'multiple_choice',
  'fill_in_blank',
  'translation',
  'sentence_reorder',
];

function validateExerciseType(exercise: { type: string }): boolean {
  return (PERMITTED_EXERCISE_TYPES as string[]).includes(exercise.type);
}

function validateExerciseTypeVariety(exercises: Exercise[]): boolean {
  const distinctTypes = new Set(exercises.map((e) => e.type));
  return distinctTypes.size >= 2;
}

function validateExplanationLength(exercise: { explanation: string }): boolean {
  return exercise.explanation.length >= 20;
}

function validateGrammarRule(lesson: {
  type: string;
  grammarRule?: { explanation: string; examples: string[] };
}): boolean {
  if (lesson.type !== 'grammar') return true;
  if (!lesson.grammarRule) return false;
  return (
    lesson.grammarRule.explanation.length >= 50 &&
    lesson.grammarRule.examples.length >= 3
  );
}

function validateVocabularyNotes(lesson: {
  type: string;
  content: { vocabularyNotes?: VocabularyNote[] };
}): boolean {
  if (lesson.type !== 'vocabulary') return true;
  const notes = lesson.content.vocabularyNotes;
  if (!notes || notes.length === 0) return false;
  return notes.every((n) => n.word.length > 0 && n.note.length >= 30);
}

function validateExerciseIdUniqueness(lessons: Array<{ content: { exercises: Exercise[] } }>): boolean {
  const seen = new Set<string>();
  for (const lesson of lessons) {
    for (const exercise of lesson.content.exercises) {
      if (seen.has(exercise.id)) return false;
      seen.add(exercise.id);
    }
  }
  return true;
}

// ─── Tests ───────────────────────────────────────────────────────────────────

// Feature: expanded-lesson-content, Property 1: Exercise count is in range [20, 25]
describe('expanded-lesson-content property tests', () => {
  it('Property 1: validator rejects exercise arrays with count outside [20, 25]', () => {
    // Validates: Requirements 1.1, 1.3, 1.4
    fc.assert(
      fc.property(
        fc.array(exerciseArb, { minLength: 1, maxLength: 30 }).filter(
          (exercises) => exercises.length < 20 || exercises.length > 25
        ),
        (exercises) => {
          return !isValidExerciseCount(exercises);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 1: validator accepts exercise arrays with count in [20, 25]', () => {
    // Validates: Requirements 1.1, 1.3, 1.4
    fc.assert(
      fc.property(
        fc.integer({ min: 20, max: 25 }).chain((count) =>
          fc.array(exerciseArb, { minLength: count, maxLength: count })
        ),
        (exercises) => {
          return isValidExerciseCount(exercises);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 3: Each lesson contains at least 2 distinct exercise types
  it('Property 3: validator rejects lessons where all exercises share one type', () => {
    // Validates: Requirements 2.1, 2.3
    fc.assert(
      fc.property(
        fc.constantFrom<ExerciseType>(
          'multiple_choice',
          'fill_in_blank',
          'translation',
          'sentence_reorder'
        ).chain((singleType) =>
          fc.array(
            fc.record({
              id: fc.uuid(),
              type: fc.constant(singleType),
              prompt: fc.string({ minLength: 1, maxLength: 100 }),
              correctAnswer: fc.string({ minLength: 1, maxLength: 100 }),
              explanation: fc.string({ minLength: 20, maxLength: 200 }),
            }),
            { minLength: 20, maxLength: 25 }
          )
        ),
        (exercises) => {
          return !validateExerciseTypeVariety(exercises);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 6: Every exercise explanation is at least 20 characters
  it('Property 6: validator rejects exercises with explanation shorter than 20 characters', () => {
    // Validates: Requirements 3.1, 3.2, 3.3
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          type: exerciseTypeArb,
          prompt: fc.string({ minLength: 1, maxLength: 100 }),
          correctAnswer: fc.string({ minLength: 1, maxLength: 100 }),
          explanation: fc.string({ maxLength: 19 }),
        }),
        (exercise) => {
          return !validateExplanationLength(exercise);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 10: Every lesson introduction is at least 50 characters
  it('Property 10: validator rejects lessons with introduction shorter than 50 characters', () => {
    // Validates: Requirements 6.1, 6.2
    fc.assert(
      fc.property(
        fc.string({ maxLength: 49 }),
        (shortIntroduction) => {
          const lesson = { content: { introduction: shortIntroduction } };
          return !validateIntroductionLength(lesson);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 8: Grammar lessons have a complete grammarRule
  it('Property 8: validator rejects grammar lessons with incomplete grammarRule', () => {
    // Validates: Requirements 4.1, 4.2, 4.3
    const incompleteGrammarRuleArb = fc.oneof(
      // short explanation (< 50 chars), valid examples count
      fc.record({
        explanation: fc.string({ maxLength: 49 }),
        examples: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 3, maxLength: 10 }),
      }),
      // valid explanation, too few examples (< 3)
      fc.record({
        explanation: fc.string({ minLength: 50, maxLength: 200 }),
        examples: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 2 }),
      })
    );

    fc.assert(
      fc.property(
        incompleteGrammarRuleArb,
        (grammarRule) => {
          const lesson = { type: 'grammar' as const, grammarRule };
          return !validateGrammarRule(lesson);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 2: All exercise types are from the permitted set
  it('Property 2: validator rejects exercises with unknown types', () => {
    // Validates: Requirements 2.1, 2.2
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          type: fc.string().filter(
            (s) => !['multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder'].includes(s)
          ),
          prompt: fc.string({ minLength: 1, maxLength: 100 }),
          correctAnswer: fc.string({ minLength: 1, maxLength: 100 }),
          explanation: fc.string({ minLength: 20, maxLength: 200 }),
        }),
        (exercise) => {
          return !validateExerciseType(exercise);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 13: Exercise IDs are unique within a language
  it('Property 13: validator rejects two lessons that share at least one exercise ID', () => {
    // Validates: Requirements 8.1, 8.2, 8.3
    fc.assert(
      fc.property(
        // Generate a shared exercise ID and two lessons that both contain it
        fc.uuid().chain((sharedId) => {
          const sharedExerciseArb = fc.record({
            id: fc.constant(sharedId),
            type: exerciseTypeArb,
            prompt: fc.string({ minLength: 1, maxLength: 100 }),
            correctAnswer: fc.string({ minLength: 1, maxLength: 100 }),
            explanation: fc.string({ minLength: 20, maxLength: 200 }),
          });

          const lessonWithSharedIdArb = fc.record({
            content: fc.record({
              introduction: fc.string({ minLength: 50, maxLength: 200 }),
              exercises: fc.tuple(
                sharedExerciseArb,
                fc.array(exerciseArb, { minLength: 0, maxLength: 5 })
              ).map(([shared, rest]) => [shared, ...rest]),
            }),
          });

          return fc.tuple(lessonWithSharedIdArb, lessonWithSharedIdArb);
        }),
        ([lesson1, lesson2]) => {
          return !validateExerciseIdUniqueness([lesson1, lesson2]);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: expanded-lesson-content, Property 9: Vocabulary lessons have complete vocabularyNotes
  it('Property 9: validator rejects vocabulary lessons with missing or short vocabularyNotes', () => {
    // Validates: Requirements 5.1, 5.2, 5.3, 5.4
    const vocabularyNoteArb = fc.record({
      word: fc.string({ minLength: 1, maxLength: 30 }),
      note: fc.string({ minLength: 1, maxLength: 29 }), // always short (< 30 chars)
    });

    const invalidVocabLessonArb = fc.oneof(
      // Missing vocabularyNotes (undefined)
      fc.constant({ type: 'vocabulary' as const, content: { vocabularyNotes: undefined } }),
      // Empty vocabularyNotes array
      fc.constant({ type: 'vocabulary' as const, content: { vocabularyNotes: [] } }),
      // At least one note with a note shorter than 30 chars
      fc.array(vocabularyNoteArb, { minLength: 1, maxLength: 5 }).map((notes) => ({
        type: 'vocabulary' as const,
        content: { vocabularyNotes: notes },
      }))
    );

    fc.assert(
      fc.property(
        invalidVocabLessonArb,
        (lesson) => {
          return !validateVocabularyNotes(lesson);
        }
      ),
      { numRuns: 100 }
    );
  });
});
