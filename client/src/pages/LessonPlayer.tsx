import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import {
  loadProgress,
  persistProgress,
  updateLessonStatus,
} from '../services/progressTracker';
import { getLessonsForTier } from '../services/lessonManager';
import {
  createQuizSession,
  evaluateAnswer,
} from '../services/quizEngine';
import { getEditsForLesson } from '../services/exerciseEditStore';
import { mergeExerciseEdits } from '../services/mergeExerciseEdits';
import { useLanguage } from '../context/LanguageContext';
import type { Lesson, Exercise, AnswerResult, QuizSession } from '../types';
import Translation from '../components/exercises/Translation';
import ReadingPassageView from '../components/ReadingPassageView';
import EditOverlay from '../components/EditOverlay';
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
  const [searchParams, setSearchParams] = useSearchParams();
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

  // Question editor state
  const [originalLesson, setOriginalLesson] = useState<Lesson | null>(null);
  const [editedIds, setEditedIds] = useState<Set<string>>(new Set());
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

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
        setOriginalLesson(data);

        // Try to load and merge local edits from IndexedDB
        getEditsForLesson(data.id)
          .then((edits) => {
            const merged = mergeExerciseEdits(data, edits);
            setLesson(merged);
            setEditedIds(new Set(edits.map((e) => e.exerciseId)));
          })
          .catch(() => {
            // Fall back to unmerged static lesson on IndexedDB read failure
            setLesson(data);
            setEditedIds(new Set());
            window.dispatchEvent(
              new CustomEvent('app-toast', {
                detail: { message: 'Could not load your edits.', type: 'warning' },
              })
            );
          })
          .then(() => {
            // Common setup after lesson is set (merged or not)
            const lessonToUse = data; // use static data for session/position setup
            const newSession = createQuizSession(lessonToUse);
            setSession(newSession);

            // Resume from saved position (skip if restarting)
            const isRestart = searchParams.get('restart') === '1';
            if (isRestart) {
              setCurrentIndex(0);
              localStorage.removeItem(LESSON_STATE_KEY);
              // Clear the restart param from the URL
              searchParams.delete('restart');
              setSearchParams(searchParams, { replace: true });
            } else {
              const saved = loadLessonState();
              if (saved && saved.lessonId === lessonToUse.id) {
                const pos = Math.min(saved.position, lessonToUse.content.exercises.length - 1);
                setCurrentIndex(pos >= 0 ? pos : 0);
              } else {
                setCurrentIndex(0);
              }
            }

            // Mark as in_progress
            const progress = loadProgress(activeLanguage.code);
            if (progress) {
              const allLessons = [lessonToUse];
              const updated = updateLessonStatus(progress, lessonToUse.id, 'in_progress', allLessons);
              persistProgress(updated, activeLanguage.code);
            }

            setLoading(false);
          });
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

  function handleAnswer(exercise: Exercise, submitted: string) {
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

  const handleNext = useCallback(() => {
    if (!lesson || !session || quizDone) return;
    const nextIndex = currentIndex + 1;
    if (nextIndex >= lesson.content.exercises.length) {
      // Compute score from results
      const totalExercises = lesson.content.exercises.length;
      let correctCount = 0;
      for (const ex of lesson.content.exercises) {
        const r = results[ex.id];
        if (r && r.correct) correctCount++;
      }
      const score = totalExercises > 0 ? Math.round((correctCount / totalExercises) * 100) : 0;
      setFinalScore(score);
      // Update session as complete
      setSession(prev => prev ? { ...prev, score, complete: true } : prev);
      setQuizDone(true);

      // Persist progress with score
      const progress = loadProgress(activeLanguage.code);
      if (progress) {
        if (score >= 70) {
          // Mark lesson complete
          const completed = updateLessonStatus(progress, lesson.id, 'complete', [lesson]);
          persistProgress(completed, activeLanguage.code);
        } else {
          persistProgress(progress, activeLanguage.code);
        }
      } else if (score >= 70) {
        // Fallback: no progress loaded but score passes — shouldn't normally happen
        const freshProgress = loadProgress(activeLanguage.code);
        if (freshProgress) {
          const updated = updateLessonStatus(freshProgress, lesson.id, 'complete', [lesson]);
          persistProgress(updated, activeLanguage.code);
        }
      }

      if (score >= 70) {
        // Clear saved position
        localStorage.removeItem(LESSON_STATE_KEY);
      }
    } else {
      setCurrentIndex(nextIndex);
      saveLessonState(lesson.id, nextIndex);
    }
  }, [lesson, session, currentIndex, results, activeLanguage, quizDone]);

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

  // Allow Enter key to advance to next question after answering
  const currentExId = lesson?.content.exercises[currentIndex]?.id;
  const hasAnsweredCurrent = currentExId ? !!results[currentExId] : false;
  useEffect(() => {
    if (!hasAnsweredCurrent || quizDone) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasAnsweredCurrent, quizDone, handleNext]);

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
              <button className="btn-submit btn-retry" onClick={handleRetry}>Retry Lesson</button>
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
          <div className="exercise-header-row">
            <button
              className="btn-edit-exercise"
              onClick={() => setEditingExercise(currentExercise)}
              aria-label={`Edit exercise ${currentExercise.id}`}
            >
              ✏️ Edit
            </button>
            {editedIds.has(currentExercise.id) && (
              <span className="edited-badge" aria-label="This exercise has been edited">✏️ Edited</span>
            )}
          </div>

          <Translation
            key={currentExercise.id}
            exercise={currentExercise}
            onSubmit={(ans) => handleAnswer(currentExercise, ans)}
            result={currentResult ?? null}
            disabled={hasAnswered}
          />

          {hasAnswered && (
            <button className="btn-next" onClick={handleNext}>
              {currentIndex + 1 < exercises.length ? 'Next →' : 'Finish'}
            </button>
          )}
        </div>
      )}

      {editingExercise && lesson && (
        <EditOverlay
          exercise={editingExercise}
          lessonId={lesson.id}
          hasLocalEdit={editedIds.has(editingExercise.id)}
          onSave={(updated) => {
            // Update the displayed exercise in lesson state
            setLesson((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                content: {
                  ...prev.content,
                  exercises: prev.content.exercises.map((ex) =>
                    ex.id === updated.id ? updated : ex
                  ),
                },
              };
            });
            // Add to edited IDs set
            setEditedIds((prev) => new Set([...prev, updated.id]));
            // Close overlay
            setEditingExercise(null);
          }}
          onReset={() => {
            // Restore original exercise from originalLesson
            if (originalLesson) {
              const originalExercise = originalLesson.content.exercises.find(
                (ex) => ex.id === editingExercise.id
              );
              if (originalExercise) {
                setLesson((prev) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    content: {
                      ...prev.content,
                      exercises: prev.content.exercises.map((ex) =>
                        ex.id === originalExercise.id ? originalExercise : ex
                      ),
                    },
                  };
                });
              }
            }
            // Remove from edited IDs set
            setEditedIds((prev) => {
              const next = new Set(prev);
              next.delete(editingExercise.id);
              return next;
            });
            // Close overlay
            setEditingExercise(null);
          }}
          onCancel={() => setEditingExercise(null)}
        />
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
