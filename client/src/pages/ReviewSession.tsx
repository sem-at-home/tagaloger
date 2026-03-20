import { useState, useEffect } from 'react';
import { loadVocabularyState, persistVocabularyState } from '../services/vocabularyBank';
import { getDueWords, updateSRSEntry } from '../services/srs';
import type { WordEntry, SRSEntry, RecallQuality, VocabularyBankState } from '../types';
import AudioButton from '../components/AudioButton';
import { useLanguage } from '../context/LanguageContext';
import './ReviewSession.css';

const QUALITY_LABELS: { quality: RecallQuality; label: string }[] = [
  { quality: 0, label: 'Forgot' },
  { quality: 1, label: 'Hard' },
  { quality: 2, label: 'Difficult' },
  { quality: 3, label: 'Good' },
  { quality: 4, label: 'Easy' },
  { quality: 5, label: 'Perfect' },
];

export default function ReviewSession() {
  const { activeLanguage } = useLanguage();
  const [state, setState] = useState<VocabularyBankState | null>(null);
  const [dueEntries, setDueEntries] = useState<SRSEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  useEffect(() => {
    const loaded = loadVocabularyState(activeLanguage.code);
    const today = new Date().toISOString().split('T')[0];
    const due = getDueWords(loaded, today);
    setState(loaded);
    setDueEntries(due);
  }, [activeLanguage.code]);

  if (state === null) return null;

  const isComplete = dueEntries.length === 0 || currentIndex >= dueEntries.length;

  if (dueEntries.length === 0) {
    return (
      <div className="review-session">
        <p className="review-empty">No words due for review today. Come back tomorrow!</p>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="review-session">
        <div className="review-complete">
          <h2>Review complete!</h2>
          <p>{reviewed} word{reviewed !== 1 ? 's' : ''} reviewed.</p>
        </div>
      </div>
    );
  }

  const currentSRS = dueEntries[currentIndex];
  const currentWord: WordEntry | undefined = state.words[currentSRS.wordId];

  if (!currentWord) {
    // Skip missing word
    setCurrentIndex((i) => i + 1);
    return null;
  }

  const handleShowAnswer = () => setShowAnswer(true);

  const handleRate = (quality: RecallQuality) => {
    const updated = updateSRSEntry(currentSRS, quality);
    const newState: VocabularyBankState = {
      ...state,
      learnerWords: { ...state.learnerWords, [currentSRS.wordId]: updated },
    };
    persistVocabularyState(newState, activeLanguage.code);
    setState(newState);
    setReviewed((r) => r + 1);
    setCurrentIndex((i) => i + 1);
    setShowAnswer(false);
  };

  return (
    <div className="review-session">
      <div className="review-progress">
        {currentIndex + 1} / {dueEntries.length}
      </div>

      <div className="review-card">
        <div className="review-card-front">
          <h2 className="review-tagalog">{currentWord.tagalog}</h2>
          <p className="review-phonetic">{currentWord.phoneticTranscription}</p>
          <AudioButton entry={currentWord} label="Play pronunciation" />
        </div>

        {!showAnswer ? (
          <button className="btn-show-answer" onClick={handleShowAnswer}>
            Show Answer
          </button>
        ) : (
          <div className="review-card-back">
            <p className="review-english">{currentWord.english}</p>
            <p className="review-example">{currentWord.exampleSentence}</p>
            <p className="review-example-translation">{currentWord.exampleSentenceTranslation}</p>

            <div className="review-ratings">
              <p className="review-ratings-label">How well did you recall this word?</p>
              <div className="review-rating-buttons">
                {QUALITY_LABELS.map(({ quality, label }) => (
                  <button
                    key={quality}
                    className={`btn-rating btn-rating--${quality <= 2 ? 'bad' : 'good'}`}
                    onClick={() => handleRate(quality)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
