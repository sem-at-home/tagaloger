import type { Lesson, LessonStatus, LessonManagerState, ProgressState } from '../types';

export async function getLessonsForTier(tier: 'A2' | 'B1' | 'B2', languageCode: string): Promise<Lesson[]> {
  const response = await fetch(`/api/content/${languageCode}/lessons/${tier}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch lessons for tier ${tier}: ${response.statusText}`);
  }
  const lessons: Lesson[] = await response.json();
  return lessons.slice().sort((a, b) => a.sequence - b.sequence);
}

export function getUnlockedTiers(
  _progress: ProgressState,
  _allLessons: Record<'A2' | 'B1' | 'B2', Lesson[]>
): ('A2' | 'B1' | 'B2')[] {
  return ['A2', 'B1', 'B2'];
}

export function getLastAccessedLesson(state: LessonManagerState): {
  lastAccessedLessonId: string | null;
  lastAccessedPosition: number;
} {
  return {
    lastAccessedLessonId: state.lastAccessedLessonId,
    lastAccessedPosition: state.lastAccessedPosition,
  };
}

export function initLessonStatuses(lessons: Lesson[]): Record<string, LessonStatus> {
  const statuses: Record<string, LessonStatus> = {};
  for (const lesson of lessons) {
    statuses[lesson.id] = 'not_started';
  }
  return statuses;
}
