import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  loadProgress,
  persistProgress,
  initProgressState,
  getDashboardData,
} from '../services/progressTracker';
import { assessProficiency } from '../services/proficiencyTracker';
import { getLessonsForTier } from '../services/lessonManager';
import { useLanguage } from '../context/LanguageContext';
import type { ProgressState } from '../types';
import './Dashboard.css';

type Tier = 'A2' | 'B1' | 'B2';

const TIER_LABELS: Record<Tier, string> = {
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper-Intermediate',
};

export default function Dashboard() {
  const { activeLanguage } = useLanguage();
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    const saved = loadProgress(activeLanguage.code);
    if (saved) {
      setProgress(saved);
    } else {
      setProgress(null);
      // null means missing or corrupted — notify learner per Req 6.5
      window.dispatchEvent(
        new CustomEvent('app-toast', {
          detail: {
            message: 'Previous progress could not be loaded. Starting fresh.',
            type: 'warning',
          },
        })
      );
    }
    setLoading(false);
  }, [activeLanguage]);

  async function handleSelectLevel(tier: Tier) {
    setSelecting(true);
    setError(null);
    try {
      const [a2, b1, b2] = await Promise.all([
        getLessonsForTier('A2', activeLanguage.code),
        getLessonsForTier('B1', activeLanguage.code),
        getLessonsForTier('B2', activeLanguage.code),
      ]);
      const allLessons = [...a2, ...b1, ...b2];
      const newProgress = initProgressState(tier, allLessons);
      persistProgress(newProgress, activeLanguage.code);
      setProgress(newProgress);
    } catch (e) {
      setError('Failed to load lessons. Please try again.');
    } finally {
      setSelecting(false);
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <p>Loading your progress…</p>
      </div>
    );
  }

  if (!progress) {
    return (
      <div className="level-selection">
        <h1>Welcome to {activeLanguage.displayName} Learning</h1>
        <p>Choose your starting CEFR level to begin your journey.</p>
        {error && <p style={{ color: '#dc3545' }}>{error}</p>}
        <div className="level-buttons">
          {(['A2', 'B1', 'B2'] as Tier[]).map((tier) => (
            <button
              key={tier}
              className="level-btn"
              onClick={() => handleSelectLevel(tier)}
              disabled={selecting}
              aria-label={`Start at ${tier} — ${TIER_LABELS[tier]}`}
            >
              <span className="level-code">{tier}</span>
              <span className="level-label">{TIER_LABELS[tier]}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const { currentTier, lastLessonAccessed, vocabularyCount } = getDashboardData(progress);
  const assessment = assessProficiency(progress, progress.proficiency ?? null);
  const displayLevel = assessment?.currentLevel ?? currentTier;

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <div className="dashboard-cards">
        <div className="dashboard-card">
          <span className="card-label">Current Level</span>
          <span className="card-value">{displayLevel}</span>
          <span className="card-sub">{TIER_LABELS[displayLevel]}</span>
          {displayLevel !== currentTier && (
            <span className="card-sub" style={{ fontStyle: 'italic', fontSize: '0.75rem' }}>
              Proficiency-assessed
            </span>
          )}
        </div>

        <div className="dashboard-card">
          <span className="card-label">Last Lesson</span>
          {lastLessonAccessed ? (
            <>
              <span className="card-value" style={{ fontSize: '1rem', wordBreak: 'break-word' }}>
                {lastLessonAccessed}
              </span>
              <Link
                to={`/lessons/${currentTier}/${lastLessonAccessed}`}
                className="resume-link"
              >
                Resume →
              </Link>
            </>
          ) : (
            <span className="card-sub">No lesson started yet</span>
          )}
        </div>

        <div className="dashboard-card">
          <span className="card-label">Words Learned</span>
          <span className="card-value">{vocabularyCount}</span>
          <span className="card-sub">vocabulary words</span>
        </div>
      </div>
    </div>
  );
}
