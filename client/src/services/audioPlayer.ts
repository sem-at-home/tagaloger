import { WordEntry } from '../types';

export type AudioSource =
  | { type: 'prerecorded'; src: string }
  | { type: 'tts'; text: string; lang: string }
  | { type: 'phonetic'; text: string };

/**
 * Determines the best available audio source for a given word entry.
 * Priority: prerecorded > TTS > phonetic
 */
export function getAudioSource(entry: WordEntry, ttsLocale: string): AudioSource {
  if (entry.audioFile && entry.audioFile.length > 0) {
    return { type: 'prerecorded', src: entry.audioFile };
  }

  if ('speechSynthesis' in window) {
    return { type: 'tts', text: entry.tagalog ?? entry.targetWord, lang: ttsLocale };
  }

  return { type: 'phonetic', text: entry.phoneticTranscription };
}

/**
 * Plays the given audio source.
 * - prerecorded: plays the MP3; falls back to TTS on error, then phonetic (UI-handled)
 * - tts: uses Web Speech API
 * - phonetic: no audio (text is displayed inline by the UI)
 */
export function playAudio(source: AudioSource, ttsLocale?: string): Promise<void> {
  return new Promise<void>((resolve) => {
    if (source.type === 'phonetic') {
      // Phonetic fallback is displayed inline by the UI — nothing to play
      resolve();
      return;
    }

    if (source.type === 'tts') {
      const utterance = new SpeechSynthesisUtterance(source.text);
      utterance.lang = source.lang;
      window.speechSynthesis.speak(utterance);
      resolve();
      return;
    }

    // prerecorded
    const fallbackLocale = ttsLocale ?? 'fil-PH';
    const audio = new Audio(source.src);
    audio.onerror = () => {
      // Fallback to TTS
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(source.src);
        utterance.lang = fallbackLocale;
        window.speechSynthesis.speak(utterance);
      }
      // else: phonetic fallback is handled by UI
      resolve();
    };
    audio.play().then(() => resolve()).catch(() => {
      // play() rejection (e.g. autoplay policy) — treat same as onerror
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(source.src);
        utterance.lang = fallbackLocale;
        window.speechSynthesis.speak(utterance);
      }
      resolve();
    });
  });
}
