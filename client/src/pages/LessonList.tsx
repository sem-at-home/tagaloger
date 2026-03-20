import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getLessonsForTier } from '../services/lessonManager';
import { loadProgress } from '../services/progressTracker';
import { useLanguage } from '../context/LanguageContext';
import type { Lesson, LessonStatus, ProgressState } from '../types';
import './LessonList.css';

type Tier = 'A2' | 'B1' | 'B2';
const ALL_TIERS: Tier[] = ['A2', 'B1', 'B2'];

const STATUS_LABELS: Record<LessonStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  complete: 'Complete',
};

export default function LessonList() {
  const { activeLanguage } = useLanguage();
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [activeTier, setActiveTier] = useState<Tier>('A2');
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlockedTiers, setUnlockedTiers] = useState<Tier[]>(['A2']);

  // Load progress and determine current tier
  useEffect(() => {
    const saved = loadProgress(activeLanguage.code);
    if (saved) {
      setProgress(saved);
      setActiveTier(saved.learnerProfile.startingLevel);
    }
  }, [activeLanguage]);

  // Compute unlocked tiers whenever progress changes
  useEffect(() => {
    if (!progress) return;
    // We need all lessons to compute unlocked tiers; use a simplified approach
    // based on tierCompletion: a tier is unlocked if the previous tier is 100%
    const tierOrder: Tier[] = ['A2', 'B1', 'B2'];
    const unlocked: Tier[] = ['A2'];
    for (let i = 0; i < tierOrder.length - 1; i++) {
      if (progress.tierCompletion[tierOrder[i]] === 100) {
        unlocked.push(tierOrder[i + 1]);
      } else {
        break;
      }
    }
    setUnlockedTiers(unlocked);
  }, [progress]);

  // Fetch lessons for the active tier
  useEffect(() => {
    setLoading(true);
    setError(null);
    getLessonsForTier(activeTier, activeLanguage.code)
      .then((data) => {
        setLessons(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load lessons. Please try again.');
        setLoading(false);
      });
  }, [activeTier, activeLanguage]);

  function getStatus(lessonId: string): LessonStatus {
    return progress?.lessonStatuses[lessonId] ?? 'not_started';
  }

  return (
    <div className="lesson-list">
      <h1>Lessons</h1>

      {/* Tier tabs */}
      <div className="tier-tabs" role="tablist" aria-label="CEFR tiers">
        {ALL_TIERS.map((tier) => {
          const isUnlocked = unlockedTiers.includes(tier);
          return (
            <button
              key={tier}
              role="tab"
              aria-selected={activeTier === tier}
              className={`tier-tab${activeTier === tier ? ' active' : ''}${!isUnlocked ? ' locked' : ''}`}
              onClick={() => isUnlocked && setActiveTier(tier)}
              disabled={!isUnlocked}
              aria-label={`${tier}${isUnlocked ? '' : ' (locked)'}`}
            >
              {tier}
              {!isUnlocked && <span className="lock-icon" aria-hidden="true"> 🔒</span>}
            </button>
          );
        })}
      </div>

      {/* Lesson list */}
      {loading && <p className="loading-msg">Loading lessons…</p>}
      {error && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <ul className="lessons-ul" role="list">
          {lessons.map((lesson) => {
            const status = getStatus(lesson.id);
            const isCurrentTier = unlockedTiers.includes(activeTier);
            return (
              <li key={lesson.id} className={`lesson-item status-${status}`}>
                <div className="lesson-info">
                  <span className="lesson-seq">#{lesson.sequence}</span>
                  <div className="lesson-meta">
                    <span className="lesson-title">{lesson.title}</span>
                    <span className="lesson-type">{lesson.type}</span>
                  </div>
                </div>
                <div className="lesson-right">
                  <span className={`status-badge badge-${status}`}>
                    {STATUS_LABELS[status]}
                  </span>
                  {isCurrentTier ? (
                    <Link
                      to={`/lessons/${activeTier}/${lesson.id}`}
                      className="lesson-link"
                      aria-label={`Open lesson: ${lesson.title}`}
                    >
                      {status === 'complete' ? 'Review' : status === 'in_progress' ? 'Continue' : 'Start'}
                    </Link>
                  ) : (
                    <span className="lesson-locked" aria-label="Lesson locked">🔒</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
