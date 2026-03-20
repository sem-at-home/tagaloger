import type { Lesson, LessonStatus, ProgressState } from '../types';

export function initProgressState(
  startingLevel: 'A2' | 'B1' | 'B2',
  lessons: Lesson[]
): ProgressState {
  const lessonStatuses: Record<string, LessonStatus> = {};
  for (const lesson of lessons) {
    lessonStatuses[lesson.id] = 'not_started';
  }

  return {
    learnerProfile: {
      startingLevel,
      createdAt: new Date().toISOString(),
    },
    lessonStatuses,
    tierCompletion: { A2: 0, B1: 0, B2: 0 },
    vocabularyCount: 0,
    quizScores: {},
  };
}

export function updateLessonStatus(
  state: ProgressState,
  lessonId: string,
  status: LessonStatus,
  lessons: Lesson[]
): ProgressState {
  const lessonStatuses = { ...state.lessonStatuses, [lessonId]: status };

  const tierCompletion: Record<'A2' | 'B1' | 'B2', number> = {
    A2: getTierCompletionFromStatuses(lessonStatuses, 'A2', lessons),
    B1: getTierCompletionFromStatuses(lessonStatuses, 'B1', lessons),
    B2: getTierCompletionFromStatuses(lessonStatuses, 'B2', lessons),
  };

  return { ...state, lessonStatuses, tierCompletion };
}

function getTierCompletionFromStatuses(
  lessonStatuses: Record<string, LessonStatus>,
  tier: 'A2' | 'B1' | 'B2',
  lessons: Lesson[]
): number {
  const tierLessons = lessons.filter((l) => l.tier === tier);
  if (tierLessons.length === 0) return 0;
  const completedCount = tierLessons.filter(
    (l) => lessonStatuses[l.id] === 'complete'
  ).length;
  return Math.round((completedCount / tierLessons.length) * 100);
}

export function getTierCompletion(
  state: ProgressState,
  tier: 'A2' | 'B1' | 'B2',
  lessons: Lesson[]
): number {
  return getTierCompletionFromStatuses(state.lessonStatuses, tier, lessons);
}

export function persistProgress(state: ProgressState, languageCode: string): void {
  const key = `tla_progress_${languageCode}`;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      console.warn('Storage quota exceeded. Progress may not be saved.');
      window.dispatchEvent(
        new CustomEvent('app-toast', {
          detail: {
            message: 'Storage is full. Progress may not be saved.',
            type: 'warning',
          },
        })
      );
    } else {
      throw e;
    }
  }
}

export function loadProgress(languageCode: string): ProgressState | null {
  try {
    const raw = localStorage.getItem(`tla_progress_${languageCode}`);
    if (raw === null) return null;
    return JSON.parse(raw) as ProgressState;
  } catch {
    return null;
  }
}

export function getDashboardData(state: ProgressState): {
  currentTier: 'A2' | 'B1' | 'B2';
  lastLessonAccessed: string | null;
  vocabularyCount: number;
} {
  return {
    currentTier: state.learnerProfile.startingLevel,
    lastLessonAccessed: null,
    vocabularyCount: state.vocabularyCount,
  };
}
