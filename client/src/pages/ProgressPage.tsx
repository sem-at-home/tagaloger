import { useState, useEffect } from 'react';
import { loadProgress, getTierCompletion } from '../services/progressTracker';
import { getLessonsForTier } from '../services/lessonManager';
import { useLanguage } from '../context/LanguageContext';
import type { Lesson, LessonStatus, ProgressState } from '../types';
import './ProgressPage.css';

type Tier = 'A2' | 'B1' | 'B2';
const ALL_TIERS: Tier[] = ['A2', 'B1', 'B2'];

const STATUS_LABELS: Record<LessonStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  complete: 'Complete',
};

interface TierData {
  tier: Tier;
  lessons: Lesson[];
  completion: number;
}

export default function ProgressPage() {
  const { activeLanguage } = useLanguage();
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [tierData, setTierData] = useState<TierData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = loadProgress(activeLanguage.code);
    setProgress(saved);

    Promise.all(
      ALL_TIERS.map((tier) =>
        getLessonsForTier(tier, activeLanguage.code).then((lessons) => ({ tier, lessons }))
      )
    )
      .then((results) => {
        const data: TierData[] = results.map(({ tier, lessons }) => ({
          tier,
          lessons,
          completion: saved
            ? getTierCompletion(saved, tier, lessons)
            : 0,
        }));
        setTierData(data);
      })
      .finally(() => setLoading(false));
  }, [activeLanguage]);

  if (loading) {
    return (
      <div className="progress-page">
        <h1>Progress</h1>
        <p className="progress-loading">Loading progress…</p>
      </div>
    );
  }

  if (!progress) {
    return (
      <div className="progress-page">
        <h1>Progress</h1>
        <p className="progress-empty">
          No progress data found. Start a lesson to begin tracking your progress.
        </p>
      </div>
    );
  }

  return (
    <div className="progress-page">
      <h1>Progress</h1>

      {/* Per-tier progress bars */}
      <section className="tier-progress-section" aria-label="Tier completion">
        <h2>Tier Completion</h2>
        <div className="tier-bars">
          {tierData.map(({ tier, completion }) => (
            <div key={tier} className="tier-bar-row">
              <span className="tier-label">{tier}</span>
              <div
                className="progress-bar-track"
                role="progressbar"
                aria-valuenow={completion}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${tier} completion: ${completion}%`}
              >
                <div
                  className="progress-bar-fill"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <span className="tier-pct">{completion}%</span>
            </div>
          ))}
        </div>
      </section>

      {/* Lessons grouped by tier */}
      <section className="lessons-section" aria-label="Lesson statuses">
        <h2>All Lessons</h2>
        {tierData.map(({ tier, lessons }) => (
          <div key={tier} className="tier-group">
            <h3 className="tier-group-heading">{tier}</h3>
            {lessons.length === 0 ? (
              <p className="no-lessons">No lessons available.</p>
            ) : (
              <ul className="lesson-status-list" role="list">
                {lessons.map((lesson) => {
                  const status: LessonStatus =
                    progress.lessonStatuses[lesson.id] ?? 'not_started';
                  return (
                    <li key={lesson.id} className={`lesson-status-item status-${status}`}>
                      <span className="lesson-seq">#{lesson.sequence}</span>
                      <span className="lesson-title">{lesson.title}</span>
                      <span className={`status-badge badge-${status}`}>
                        {STATUS_LABELS[status]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
