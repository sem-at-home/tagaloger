import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  loadProgress,
  persistProgress,
  updateLessonStatus,
} from '../services/progressTracker';
import { getLessonsForTier } from '../services/lessonManager';
import {
  createQuizSession,
  evaluateAnswer,
  calculateScore,
} from '../services/quizEngine';
import { useLanguage } from '../context/LanguageContext';
import type { Lesson, Exercise, AnswerResult, QuizSession } from '../types';
import MultipleChoice from '../components/exercises/MultipleChoice';
import FillInBlank from '../components/exercises/FillInBlank';
import Translation from '../components/exercises/Translation';
import SentenceReorder from '../components/exercises/SentenceReorder';
import ReadingPassageView from '../components/ReadingPassageView';
import './LessonPlayer.css';

const LESSON_STATE_KEY = 'tla_lesson_state';

interface LessonState {
  lessonId: string;
  position: number;
}

function saveLessonState(lessonId: string, position: number) {
  try {
    const state: LessonState = { lessonId, position };
    localStorage.setItem(LESSON_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function loadLessonState(): LessonState | null {
  try {
    const raw = localStorage.getItem(LESSON_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LessonState;
  } catch {
    return null;
  }
}

export default function LessonPlayer() {
  const { tier, id } = useParams<{ tier: string; id: string }>();
  const { activeLanguage } = useLanguage();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [session, setSession] = useState<QuizSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<Record<string, AnswerResult>>({});
  const [quizDone, setQuizDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  // For reading lessons: collect explanations of answered exercises to highlight sentences
  const [highlightedExplanations, setHighlightedExplanations] = useState<string[]>([]);
  // For grammar lessons: show/hide the grammar note panel
  const [showGrammarPanel, setShowGrammarPanel] = useState(true);
  // For vocabulary lessons: show/hide the vocabulary note panel
  const [showVocabPanel, setShowVocabPanel] = useState(true);

  // Fetch lesson
  useEffect(() => {
    if (!tier || !id) return;
    setLoading(true);
    setError(null);
    fetch(`/api/content/${activeLanguage.code}/lessons/${tier}/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Lesson>;
      })
      .then((data) => {
        setLesson(data);
        const newSession = createQuizSession(data);
        setSession(newSession);

        // Resume from saved position
        const saved = loadLessonState();
        if (saved && saved.lessonId === data.id) {
          const pos = Math.min(saved.position, data.content.exercises.length - 1);
          setCurrentIndex(pos >= 0 ? pos : 0);
        } else {
          setCurrentIndex(0);
        }

        // Mark as in_progress
        const progress = loadProgress(activeLanguage.code);
        if (progress) {
          const allLessons = [data]; // minimal — just need this lesson for status update
          const updated = updateLessonStatus(progress, data.id, 'in_progress', allLessons);
          persistProgress(updated, activeLanguage.code);
        }

        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load lesson. Please try again.');
        setLoading(false);
      });
  }, [tier, id, activeLanguage]);

  // Save position on unmount / navigation away
  const savePosition = useCallback(() => {
    if (lesson) {
      saveLessonState(lesson.id, currentIndex);
    }
  }, [lesson, currentIndex]);

  useEffect(() => {
    const handleBeforeUnload = () => savePosition();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      savePosition();
    };
  }, [savePosition]);

  function handleAnswer(exercise: Exercise, submitted: string | string[]) {
    const result = evaluateAnswer(exercise, submitted);
    const updatedResults = { ...results, [exercise.id]: result };
    setResults(updatedResults);

    // Record answer in session
    if (session) {
      setSession({
        ...session,
        answers: { ...session.answers, [exercise.id]: submitted },
      });
    }

    // For reading lessons, highlight the relevant sentence after answering
    if (lesson?.type === 'reading' && exercise.explanation) {
      setHighlightedExplanations((prev) => {
        if (prev.includes(exercise.explanation)) return prev;
        return [...prev, exercise.explanation];
      });
    }
  }

  function handleNext() {
    if (!lesson || !session) return;
    const nextIndex = currentIndex + 1;
    if (nextIndex >= lesson.content.exercises.length) {
      // All exercises done — calculate score
      const finalSession = calculateScore({
        ...session,
        answers: Object.fromEntries(
          lesson.content.exercises.map((ex) => [
            ex.id,
            session.answers[ex.id] ?? '',
          ])
        ),
      });
      setFinalScore(finalSession.score ?? 0);
      setQuizDone(true);

      if ((finalSession.score ?? 0) >= 70) {
        // Mark complete
        const progress = loadProgress(activeLanguage.code);
        if (progress) {
          const updated = updateLessonStatus(progress, lesson.id, 'complete', [lesson]);
          persistProgress(updated, activeLanguage.code);
        }
        // Clear saved position
        localStorage.removeItem(LESSON_STATE_KEY);
      }
    } else {
      setCurrentIndex(nextIndex);
      saveLessonState(lesson.id, nextIndex);
    }
  }

  function handleRetry() {
    if (!lesson) return;
    const newSession = createQuizSession(lesson);
    setSession(newSession);
    setResults({});
    setCurrentIndex(0);
    setQuizDone(false);
    setFinalScore(null);
    setHighlightedExplanations([]);
    saveLessonState(lesson.id, 0);
  }

  if (loading) {
    return <div className="lesson-player"><p className="loading-msg">Loading lesson…</p></div>;
  }

  if (error) {
    return (
      <div className="lesson-player">
        <p className="error-msg">{error}</p>
        <button className="btn-submit" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  if (!lesson || !session) return null;

  const exercises = lesson.content.exercises;
  const currentExercise: Exercise | undefined = exercises[currentIndex];
  const currentResult = currentExercise ? results[currentExercise.id] : undefined;
  const hasAnswered = currentExercise ? !!results[currentExercise.id] : false;

  // Quiz complete screen
  if (quizDone && finalScore !== null) {
    const passed = finalScore >= 70;
    return (
      <div className="lesson-player">
        <div className="quiz-complete">
          <h2>{passed ? '🎉 Lesson Complete!' : 'Quiz Finished'}</h2>
          <p className="score-display">Score: <strong>{finalScore}%</strong></p>
          {passed ? (
            <div className="complete-actions">
              <p>Great work! You passed this lesson.</p>
              <NextLessonButton lesson={lesson} tier={tier!} languageCode={activeLanguage.code} />
              <Link to="/lessons" className="btn-secondary">Back to Lessons</Link>
            </div>
          ) : (
            <div className="retry-actions">
              <p>You need 70% to pass. Keep practicing!</p>
              <button className="btn-submit" onClick={handleRetry}>Retry Lesson</button>
              <Link to="/lessons" className="btn-secondary">Back to Lessons</Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="lesson-player">
      <div className="lesson-header">
        <Link to="/lessons" className="back-link">← Lessons</Link>
        <h1 className="lesson-title">{lesson.title}</h1>
        <span className="lesson-tier-badge">{lesson.tier}</span>
      </div>

      {lesson.content.introduction && (
        <div className="lesson-intro">
          <p>{lesson.content.introduction}</p>
        </div>
      )}

      {/* Grammar note panel — shown for grammar lessons */}
      {lesson.type === 'grammar' && lesson.grammarRule && (
        <>
          <button
            className="btn-review-grammar"
            onClick={() => setShowGrammarPanel((v) => !v)}
          >
            {showGrammarPanel ? 'Hide Grammar' : 'Review Grammar'}
          </button>
          {showGrammarPanel && (
            <div className="grammar-note-panel">
              <h3>Grammar Note</h3>
              <p>{lesson.grammarRule.explanation}</p>
              <ul className="examples">
                {lesson.grammarRule.examples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Vocabulary note panel — shown for vocabulary lessons */}
      {lesson.type === 'vocabulary' && lesson.content.vocabularyNotes && lesson.content.vocabularyNotes.length > 0 && (
        <>
          <button
            className="btn-review-vocab"
            onClick={() => setShowVocabPanel((v) => !v)}
          >
            {showVocabPanel ? 'Hide Vocabulary' : 'Review Vocabulary'}
          </button>
          {showVocabPanel && (
            <div className="vocab-note-panel">
              <h3>Vocabulary Notes</h3>
              {lesson.content.vocabularyNotes.map((entry, i) => (
                <div key={i} className="vocab-note-entry">
                  <span className="vocab-note-word">{entry.word}</span>
                  <p className="vocab-note-text">{entry.note}</p>
                  {entry.relatedWords && entry.relatedWords.length > 0 && (
                    <p className="vocab-note-related">Related: {entry.relatedWords.join(', ')}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Reading passage — shown for reading lessons, stays visible while answering */}
      {lesson.type === 'reading' && lesson.readingPassage && (
        <ReadingPassageView
          passage={lesson.readingPassage}
          highlightedExplanations={highlightedExplanations}
        />
      )}

      <div className="progress-bar-wrap" aria-label={`Exercise ${currentIndex + 1} of ${exercises.length}`}>
        <div
          className="progress-bar-fill"
          style={{ width: `${((currentIndex + 1) / exercises.length) * 100}%` }}
        />
        <span className="progress-label">{currentIndex + 1} / {exercises.length}</span>
      </div>

      {currentExercise && (
        <div className="exercise-wrap">
          {currentExercise.type === 'multiple_choice' && (
            <MultipleChoice
              exercise={currentExercise}
              onSubmit={(ans) => handleAnswer(currentExercise, ans)}
              result={currentResult ?? null}
              disabled={hasAnswered}
            />
          )}
          {currentExercise.type === 'fill_in_blank' && (
            <FillInBlank
              exercise={currentExercise}
              onSubmit={(ans) => handleAnswer(currentExercise, ans)}
              result={currentResult ?? null}
              disabled={hasAnswered}
            />
          )}
          {currentExercise.type === 'translation' && (
            <Translation
              exercise={currentExercise}
              onSubmit={(ans) => handleAnswer(currentExercise, ans)}
              result={currentResult ?? null}
              disabled={hasAnswered}
            />
          )}
          {currentExercise.type === 'sentence_reorder' && (
            <SentenceReorder
              exercise={currentExercise}
              onSubmit={(ans) => handleAnswer(currentExercise, ans)}
              result={currentResult ?? null}
              disabled={hasAnswered}
            />
          )}

          {hasAnswered && (
            <button className="btn-next" onClick={handleNext}>
              {currentIndex + 1 < exercises.length ? 'Next →' : 'Finish'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Helper component to show next lesson link after async lookup
function NextLessonButton({ lesson, tier, languageCode }: { lesson: Lesson; tier: string; languageCode: string }) {
  const [nextLink, setNextLink] = useState<string | null>(null);

  useEffect(() => {
    getLessonsForTier(lesson.tier, languageCode)
      .then((lessons) => {
        const idx = lessons.findIndex((l) => l.id === lesson.id);
        if (idx >= 0 && idx < lessons.length - 1) {
          setNextLink(`/lessons/${tier}/${lessons[idx + 1].id}`);
        }
      })
      .catch(() => {});
  }, [lesson, tier, languageCode]);

  if (!nextLink) return null;
  return (
    <Link to={nextLink} className="btn-submit">
      Next Lesson →
    </Link>
  );
}
