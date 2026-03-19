import type { SRSEntry, RecallQuality, VocabularyBankState } from '../types';

/**
 * Applies the SM-2 algorithm to an SRSEntry and returns a new updated entry.
 */
export function updateSRSEntry(entry: SRSEntry, quality: RecallQuality): SRSEntry {
  let { interval, easeFactor, repetitions } = entry;

  // Today's date for lastReviewDate
  const now = new Date();
  const lastReviewDate = now.toISOString().split('T')[0];

  if (quality >= 3) {
    // Correct recall
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    easeFactor = Math.max(1.3, easeFactor);
  } else {
    // Incorrect recall
    repetitions = 0;
    interval = 1;
  }

  // Compute nextReviewDate = today + interval days
  const reviewDate = new Date();
  reviewDate.setDate(reviewDate.getDate() + interval);
  const nextReviewDate = reviewDate.toISOString().split('T')[0];

  return {
    ...entry,
    interval,
    easeFactor,
    repetitions,
    nextReviewDate,
    lastReviewDate,
  };
}

/**
 * Returns all SRSEntry records from state.learnerWords where nextReviewDate <= today.
 * @param state - The VocabularyBankState containing learnerWords
 * @param today - ISO date string (YYYY-MM-DD)
 */
export function getDueWords(state: VocabularyBankState, today: string): SRSEntry[] {
  return Object.values(state.learnerWords).filter(
    (entry) => entry.nextReviewDate <= today
  );
}
