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
  progress: ProgressState,
  allLessons: Record<'A2' | 'B1' | 'B2', Lesson[]>
): ('A2' | 'B1' | 'B2')[] {
  const tierOrder: ('A2' | 'B1' | 'B2')[] = ['A2', 'B1', 'B2'];
  const unlocked: ('A2' | 'B1' | 'B2')[] = ['A2'];

  for (let i = 0; i < tierOrder.length - 1; i++) {
    const currentTier = tierOrder[i];
    const lessons = allLessons[currentTier];
    const allComplete =
      lessons.length > 0 &&
      lessons.every(
        (lesson) => progress.lessonStatuses[lesson.id] === 'complete'
      );
    if (allComplete) {
      unlocked.push(tierOrder[i + 1]);
    } else {
      break;
    }
  }

  return unlocked;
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
