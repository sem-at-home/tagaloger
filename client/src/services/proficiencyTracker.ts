import type {
  ProgressState,
  ProficiencyAssessment,
  LevelTransition,
} from '../types';

type Tier = 'A2' | 'B1' | 'B2';

const TIER_ORDER: Tier[] = ['A2', 'B1', 'B2'];

/**
 * Compute a proficiency score for a single tier.
 * Weighted average: 60% quiz average, 40% tier completion.
 * If no quiz scores, only the completion component is used.
 * Result is clamped to 0–100.
 */
export function computeProficiencyScore(
  _tier: Tier,
  quizScores: number[],
  tierCompletion: number
): number {
  let score: number;

  if (quizScores.length === 0) {
    score = tierCompletion * 0.4;
  } else {
    const avg =
      quizScores.reduce((sum, s) => sum + s, 0) / quizScores.length;
    score = avg * 0.6 + tierCompletion * 0.4;
  }

  return Math.min(100, Math.max(0, score));
}

/**
 * Assess proficiency across all tiers based on the current progress state.
 * - Computes per-tier scores (null when no quiz data exists for a tier).
 * - Classifies currentLevel as the highest tier with score >= 70.
 * - Falls back to the learner's starting level when no tier qualifies.
 * - Preserves existing transition history.
 */
export function assessProficiency(
  progressState: ProgressState,
  existingAssessment: ProficiencyAssessment | null
): ProficiencyAssessment {
  const tierScores: Record<Tier, number | null> = { A2: null, B1: null, B2: null };

  for (const tier of TIER_ORDER) {
    const scores = progressState.quizScoresPerTier?.[tier] ?? [];
    if (scores.length === 0) {
      tierScores[tier] = null;
      continue;
    }
    const completion = progressState.tierCompletion[tier] ?? 0;
    tierScores[tier] = computeProficiencyScore(tier, scores, completion);
  }

  // Determine currentLevel: highest tier with score >= 70 (check B2 first)
  let currentLevel: Tier = progressState.learnerProfile.startingLevel;
  for (let i = TIER_ORDER.length - 1; i >= 0; i--) {
    const score = tierScores[TIER_ORDER[i]];
    if (score !== null && score >= 70) {
      currentLevel = TIER_ORDER[i];
      break;
    }
  }

  return {
    tierScores,
    currentLevel,
    transitions: existingAssessment?.transitions ?? [],
  };
}

/**
 * Check whether a level transition should occur based on the current assessment.
 * - Promote: current tier score >= 80, next tier exists, min 3 quizzes in current tier.
 * - Review: current tier score < 50, lower tier exists, min 3 quizzes in current tier.
 * Returns a LevelTransition record or null if no transition is warranted.
 */
export function checkLevelTransition(
  assessment: ProficiencyAssessment,
  currentTier: Tier,
  quizCountPerTier: Record<string, number>
): LevelTransition | null {
  const currentIndex = TIER_ORDER.indexOf(currentTier);
  const currentScore = assessment.tierScores[currentTier];
  const quizCount = quizCountPerTier[currentTier] ?? 0;

  // Need at least 3 quizzes before any transition
  if (quizCount < 3) return null;

  // No score available — no transition
  if (currentScore === null) return null;

  // Promotion: score >= 80 and a higher tier exists
  if (currentScore >= 80 && currentIndex < TIER_ORDER.length - 1) {
    return {
      timestamp: new Date().toISOString(),
      fromTier: currentTier,
      toTier: TIER_ORDER[currentIndex + 1],
      reason: 'promotion',
    };
  }

  // Review recommendation: score < 50 and a lower tier exists
  if (currentScore < 50 && currentIndex > 0) {
    return {
      timestamp: new Date().toISOString(),
      fromTier: currentTier,
      toTier: TIER_ORDER[currentIndex - 1],
      reason: 'review_recommendation',
    };
  }

  return null;
}
