import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getLessonsForTier } from '../services/lessonManager';
import { loadProgress, persistProgress } from '../services/progressTracker';
import { useLanguage } from '../context/LanguageContext';
import type { Lesson, LessonStatus, ProgressState } from '../types';
import './LessonList.css';

type Tier = 'A2' | 'B1' | 'B2';
const ALL_TIERS: Tier[] = ['A2', 'B1', 'B2'];
const TIER_KEY = 'tla_last_tier';

const STATUS_LABELS: Record<LessonStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  complete: 'Complete',
};

export default function LessonList() {
  const { activeLanguage } = useLanguage();
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [activeTier, setActiveTier] = useState<Tier>(() => {
    const saved = localStorage.getItem(TIER_KEY);
    if (saved && ALL_TIERS.includes(saved as Tier)) return saved as Tier;
    return 'A2';
  });
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [_unlockedTiers] = useState<Tier[]>(['A2', 'B1', 'B2']);

  // Load progress (don't override saved tier)
  useEffect(() => {
    const saved = loadProgress(activeLanguage.code);
    if (saved) {
      setProgress(saved);
    }
  }, [activeLanguage]);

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

  function handleRestart(lessonId: string) {
    // Clear saved lesson position
    localStorage.removeItem('tla_lesson_state');
    // Reset lesson status to not_started so LessonPlayer treats it fresh
    if (progress) {
      const updated: ProgressState = {
        ...progress,
        lessonStatuses: { ...progress.lessonStatuses, [lessonId]: 'not_started' },
      };
      setProgress(updated);
      persistProgress(updated, activeLanguage.code);
    }
  }

  return (
    <div className="lesson-list">
      <h1>Lessons</h1>

      {/* Tier tabs */}
      <div className="tier-tabs" role="tablist" aria-label="CEFR tiers">
        {ALL_TIERS.map((tier) => {
          return (
            <button
              key={tier}
              role="tab"
              aria-selected={activeTier === tier}
              className={`tier-tab${activeTier === tier ? ' active' : ''}`}
              onClick={() => {
                setActiveTier(tier);
                localStorage.setItem(TIER_KEY, tier);
              }}
              aria-label={tier}
            >
              {tier}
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
                  <Link
                    to={`/lessons/${activeTier}/${lesson.id}`}
                    className="lesson-link"
                    aria-label={`Open lesson: ${lesson.title}`}
                  >
                    {status === 'complete' ? 'Review' : status === 'in_progress' ? 'Continue' : 'Start'}
                  </Link>
                  {(status === 'in_progress' || status === 'complete') && (
                    <Link
                      to={`/lessons/${activeTier}/${lesson.id}?restart=1`}
                      className="lesson-link lesson-restart"
                      aria-label={`Restart lesson: ${lesson.title}`}
                      onClick={() => handleRestart(lesson.id)}
                    >
                      Restart
                    </Link>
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
