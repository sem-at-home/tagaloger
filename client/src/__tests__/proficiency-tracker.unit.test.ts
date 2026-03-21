import { describe, it, expect } from 'vitest';
import {
  computeProficiencyScore,
  assessProficiency,
  checkLevelTransition,
} from '../services/proficiencyTracker';
import type { ProgressState, ProficiencyAssessment } from '../types';

// ─── Helper ──────────────────────────────────────────────────────────────────

function buildProgressState(
  overrides: Partial<ProgressState> = {}
): ProgressState {
  return {
    learnerProfile: {
      startingLevel: 'A2',
      createdAt: '2024-01-01T00:00:00Z',
    },
    lessonStatuses: {},
    tierCompletion: { A2: 0, B1: 0, B2: 0 },
    vocabularyCount: 0,
    quizScores: {},
    quizScoresPerTier: { A2: [], B1: [], B2: [] },
    ...overrides,
  };
}

// ─── computeProficiencyScore ─────────────────────────────────────────────────

describe('computeProficiencyScore', () => {
  it('computes weighted average: 60% quiz avg + 40% completion', () => {
    // quiz avg = (80+90)/2 = 85, completion = 60
    // expected = 85*0.6 + 60*0.4 = 51 + 24 = 75
    const score = computeProficiencyScore('A2', [80, 90], 60);
    expect(score).toBe(75);
  });

  it('uses only completion component when quiz scores are empty', () => {
    // expected = 50 * 0.4 = 20
    const score = computeProficiencyScore('B1', [], 50);
    expect(score).toBe(20);
  });

  it('clamps result to 0 when inputs would produce negative', () => {
    const score = computeProficiencyScore('A2', [], 0);
    expect(score).toBe(0);
  });

  it('clamps result to 100 when inputs would exceed 100', () => {
    // quiz avg = 100, completion = 100 → 100*0.6 + 100*0.4 = 100
    const score = computeProficiencyScore('B2', [100], 100);
    expect(score).toBeLessThanOrEqual(100);
  });
});

// ─── assessProficiency ───────────────────────────────────────────────────────

describe('assessProficiency', () => {
  it('classifies currentLevel as highest tier with score >= 70', () => {
    // A2: quiz avg 60, completion 50 → 60*0.6 + 50*0.4 = 36+20 = 56 (< 70)
    // B1: quiz avg 90, completion 80 → 90*0.6 + 80*0.4 = 54+32 = 86 (>= 70)
    const state = buildProgressState({
      quizScoresPerTier: { A2: [60], B1: [90], B2: [] },
      tierCompletion: { A2: 50, B1: 80, B2: 0 },
    });

    const result = assessProficiency(state, null);
    expect(result.currentLevel).toBe('B1');
  });

  it('defaults to starting level when no quiz history exists', () => {
    const state = buildProgressState({
      learnerProfile: { startingLevel: 'B1', createdAt: '2024-01-01T00:00:00Z' },
      quizScoresPerTier: { A2: [], B1: [], B2: [] },
    });

    const result = assessProficiency(state, null);
    expect(result.currentLevel).toBe('B1');
    expect(result.tierScores.A2).toBeNull();
    expect(result.tierScores.B1).toBeNull();
    expect(result.tierScores.B2).toBeNull();
  });

  it('picks B2 when all tiers have scores and B2 >= 70', () => {
    const state = buildProgressState({
      quizScoresPerTier: { A2: [80], B1: [80], B2: [90] },
      tierCompletion: { A2: 80, B1: 80, B2: 80 },
    });

    const result = assessProficiency(state, null);
    // B2 score = 90*0.6 + 80*0.4 = 54+32 = 86 (>= 70)
    expect(result.currentLevel).toBe('B2');
  });

  it('preserves existing transitions from previous assessment', () => {
    const existingTransitions = [
      {
        timestamp: '2024-06-01T00:00:00Z',
        fromTier: 'A2' as const,
        toTier: 'B1' as const,
        reason: 'promotion' as const,
      },
    ];
    const existing: ProficiencyAssessment = {
      tierScores: { A2: 80, B1: null, B2: null },
      currentLevel: 'A2',
      transitions: existingTransitions,
    };

    const state = buildProgressState({
      quizScoresPerTier: { A2: [80], B1: [], B2: [] },
      tierCompletion: { A2: 80, B1: 0, B2: 0 },
    });

    const result = assessProficiency(state, existing);
    expect(result.transitions).toBe(existingTransitions);
    expect(result.transitions).toHaveLength(1);
  });
});

// ─── checkLevelTransition ────────────────────────────────────────────────────

describe('checkLevelTransition', () => {
  it('returns promotion when current tier score >= 80 with 3+ quizzes', () => {
    const assessment: ProficiencyAssessment = {
      tierScores: { A2: 85, B1: null, B2: null },
      currentLevel: 'A2',
      transitions: [],
    };

    const result = checkLevelTransition(assessment, 'A2', { A2: 3, B1: 0, B2: 0 });
    expect(result).not.toBeNull();
    expect(result!.fromTier).toBe('A2');
    expect(result!.toTier).toBe('B1');
    expect(result!.reason).toBe('promotion');
    expect(result!.timestamp).toBeTruthy();
  });

  it('returns review_recommendation when score < 50 with 3+ quizzes', () => {
    const assessment: ProficiencyAssessment = {
      tierScores: { A2: null, B1: 40, B2: null },
      currentLevel: 'B1',
      transitions: [],
    };

    const result = checkLevelTransition(assessment, 'B1', { A2: 0, B1: 3, B2: 0 });
    expect(result).not.toBeNull();
    expect(result!.fromTier).toBe('B1');
    expect(result!.toTier).toBe('A2');
    expect(result!.reason).toBe('review_recommendation');
  });

  it('returns null when score is between 50 and 79 (no transition)', () => {
    const assessment: ProficiencyAssessment = {
      tierScores: { A2: null, B1: 65, B2: null },
      currentLevel: 'B1',
      transitions: [],
    };

    const result = checkLevelTransition(assessment, 'B1', { A2: 0, B1: 5, B2: 0 });
    expect(result).toBeNull();
  });

  it('returns null at highest tier (B2) with score >= 80 (no next tier)', () => {
    const assessment: ProficiencyAssessment = {
      tierScores: { A2: 90, B1: 90, B2: 90 },
      currentLevel: 'B2',
      transitions: [],
    };

    const result = checkLevelTransition(assessment, 'B2', { A2: 5, B1: 5, B2: 5 });
    expect(result).toBeNull();
  });

  it('returns null at lowest tier (A2) with score < 50 (no lower tier)', () => {
    const assessment: ProficiencyAssessment = {
      tierScores: { A2: 30, B1: null, B2: null },
      currentLevel: 'A2',
      transitions: [],
    };

    const result = checkLevelTransition(assessment, 'A2', { A2: 5, B1: 0, B2: 0 });
    expect(result).toBeNull();
  });
});
