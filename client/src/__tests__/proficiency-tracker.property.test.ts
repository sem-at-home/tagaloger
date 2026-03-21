import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { computeProficiencyScore, checkLevelTransition } from '../services/proficiencyTracker';
import type { ProficiencyAssessment } from '../types';

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Proficiency_Tracker property tests', () => {
  // Property 1: Proficiency score is always 0–100
  // **Validates: Requirements 12.2**
  it('Property 1: computeProficiencyScore always returns a value between 0 and 100', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const),
        fc.array(fc.integer({ min: 0, max: 100 })),
        fc.integer({ min: 0, max: 100 }),
        (tier, quizScores, tierCompletion) => {
          const score = computeProficiencyScore(tier, quizScores, tierCompletion);
          return score >= 0 && score <= 100;
        }
      ),
      { numRuns: 200 }
    );
  });

  // Property 2: No transition triggered with fewer than 3 quizzes
  // **Validates: Requirements 13.5**
  it('Property 2: checkLevelTransition returns null when current tier has fewer than 3 quizzes', () => {
    const tierArb = fc.constantFrom('A2' as const, 'B1' as const, 'B2' as const);
    const tierScoreArb = fc.oneof(fc.constant(null), fc.integer({ min: 0, max: 100 }));

    const assessmentArb = fc.record({
      tierScores: fc.record({
        A2: tierScoreArb,
        B1: tierScoreArb,
        B2: tierScoreArb,
      }),
      currentLevel: tierArb,
      transitions: fc.constant([]),
    }) as fc.Arbitrary<ProficiencyAssessment>;

    fc.assert(
      fc.property(
        assessmentArb,
        tierArb,
        fc.integer({ min: 0, max: 2 }), // fewer than 3 quizzes for current tier
        fc.integer({ min: 0, max: 100 }), // quiz count for other tiers
        fc.integer({ min: 0, max: 100 }),
        (assessment, currentTier, quizCount, otherCount1, otherCount2) => {
          const otherTiers = (['A2', 'B1', 'B2'] as const).filter(t => t !== currentTier);
          const quizCountPerTier: Record<string, number> = {
            [currentTier]: quizCount,
            [otherTiers[0]]: otherCount1,
            [otherTiers[1]]: otherCount2,
          };

          const result = checkLevelTransition(assessment, currentTier, quizCountPerTier);
          return result === null;
        }
      ),
      { numRuns: 200 }
    );
  });
});
