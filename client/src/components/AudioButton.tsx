import { useState } from 'react';
import { getAudioSource, playAudio } from '../services/audioPlayer';
import type { WordEntry } from '../types';
import './AudioButton.css';

interface AudioButtonProps {
  entry: WordEntry;
  label?: string; // optional accessible label
  ttsLocale?: string; // optional TTS locale override
}

export default function AudioButton({ entry, label, ttsLocale = 'fil-PH' }: AudioButtonProps) {
  const [phonetic, setPhonetic] = useState<string | null>(null);

  const handleClick = () => {
    const source = getAudioSource(entry, ttsLocale);
    if (source.type === 'phonetic') {
      setPhonetic(source.text);
    } else {
      setPhonetic(null);
    }
    playAudio(source);
  };

  return (
    <span className="audio-button-wrap">
      <button
        className="audio-btn"
        onClick={handleClick}
        aria-label={label ?? `Play pronunciation for ${entry.tagalog}`}
        type="button"
      >
        🔊
      </button>
      {phonetic && (
        <span className="audio-phonetic-inline" aria-live="polite">
          {phonetic}
        </span>
      )}
    </span>
  );
}
