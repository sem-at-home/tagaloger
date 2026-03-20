import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { loadVocabularyState } from '../services/vocabularyBank';
import { getDueWords } from '../services/srs';
import { useLanguage } from '../context/LanguageContext';
import type { WordEntry, SRSEntry } from '../types';
import AudioButton from '../components/AudioButton';
import './VocabularyPage.css';

export default function VocabularyPage() {
  const { activeLanguage } = useLanguage();
  const [words, setWords] = useState<{ entry: WordEntry; srs: SRSEntry }[]>([]);
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    const state = loadVocabularyState(activeLanguage.code);
    const today = new Date().toISOString().split('T')[0];
    const due = getDueWords(state, today);
    setDueCount(due.length);

    const combined = Object.entries(state.learnerWords).map(([wordId, srs]) => ({
      entry: state.words[wordId],
      srs,
    })).filter((item) => item.entry != null);

    setWords(combined);
  }, [activeLanguage]);

  return (
    <div className="vocabulary-page">
      <div className="vocabulary-header">
        <h1>Vocabulary Bank</h1>
        <div className="vocabulary-actions">
          {dueCount > 0 ? (
            <Link to="/vocabulary/review" className="btn-review">
              Start Review ({dueCount} word{dueCount !== 1 ? 's' : ''} due)
            </Link>
          ) : (
            <Link to="/vocabulary/review" className="btn-review btn-review--none">
              Start Review (0 due today)
            </Link>
          )}
        </div>
      </div>

      {words.length === 0 ? (
        <p className="vocabulary-empty">
          No words in your vocabulary bank yet. Words are added as you complete lessons.
        </p>
      ) : (
        <table className="vocabulary-table">
          <thead>
            <tr>
              <th>{activeLanguage.displayName}</th>
              <th>English</th>
              <th>Example Sentence</th>
              <th>Level</th>
              <th>Audio</th>
            </tr>
          </thead>
          <tbody>
            {words.map(({ entry }) => (
              <tr key={entry.id}>
                <td className="word-tagalog">
                  <span>{entry.targetWord ?? entry.tagalog}</span>
                  <span className="word-phonetic">{entry.phoneticTranscription}</span>
                </td>
                <td>{entry.english}</td>
                <td className="word-example">
                  <div>{entry.exampleSentence}</div>
                  <div className="word-example-translation">{entry.exampleSentenceTranslation}</div>
                </td>
                <td><span className={`cefr-badge cefr-${entry.cefr.toLowerCase()}`}>{entry.cefr}</span></td>
                <td>
                  <AudioButton entry={entry} ttsLocale={activeLanguage.ttsLocale} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
