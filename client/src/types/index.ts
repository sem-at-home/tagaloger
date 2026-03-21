// ─── Language ────────────────────────────────────────────────────────────────

export interface LanguageProfile {
  code: string;        // e.g. 'tagalog', 'dutch'
  displayName: string; // e.g. 'Tagalog', 'Dutch'
  ttsLocale: string;   // e.g. 'fil-PH', 'nl-NL'
  flag?: string;       // optional emoji flag for UI
}

// ─── Lesson Manager ──────────────────────────────────────────────────────────

export interface GrammarRule {
  explanation: string;
  examples: string[]; // at least 3
}

export interface WordEntry {
  id: string;
  languageCode: string;  // e.g. 'tagalog', 'dutch'
  targetWord: string;    // the word in the target language
  tagalog?: string;      // backward-compat alias for targetWord (Tagalog content)
  english: string;
  exampleSentence: string;
  exampleSentenceTranslation: string;
  cefr: 'A2' | 'B1' | 'B2';
  topic: string;
  audioFile?: string; // relative path to MP3
  phoneticTranscription: string;
}

export interface ReadingPassage {
  text: string;
  wordMap: Record<string, WordEntry>; // word -> translation/audio
}

export type ExerciseType = 'translation' | 'multiple_choice' | 'fill_in_blank' | 'sentence_reorder';

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  correctAnswer: string | string[];
  explanation: string;
  options?: string[];
}

export interface VocabularyNote {
  word: string;
  note: string; // >= 30 characters
  relatedWords?: string[];
}

export interface LessonContent {
  introduction: string; // required, >= 50 chars
  exercises: Exercise[];
  vocabularyNotes?: VocabularyNote[];
}

export interface Lesson {
  id: string;
  tier: 'A2' | 'B1' | 'B2';
  sequence: number; // order within tier
  type: 'vocabulary' | 'grammar' | 'reading' | 'conversation';
  title: string;
  content: LessonContent;
  grammarRule?: GrammarRule; // present for grammar lessons
  readingPassage?: ReadingPassage;
}

export type LessonStatus = 'not_started' | 'in_progress' | 'complete';

export interface LessonManagerState {
  currentTier: 'A2' | 'B1' | 'B2';
  unlockedTiers: ('A2' | 'B1' | 'B2')[];
  lessonProgress: Record<string, LessonStatus>; // lessonId -> status
  lastAccessedLessonId: string | null;
  lastAccessedPosition: number; // exercise index for mid-lesson resume
}

// ─── Quiz Engine ─────────────────────────────────────────────────────────────

export interface QuizSession {
  lessonId: string;
  exercises: Exercise[];
  answers: Record<string, string>;
  score: number | null; // null until submitted
  complete: boolean;
}

export interface AnswerResult {
  correct: boolean;
  correctAnswer: string | string[];
  explanation: string;
}

// ─── Vocabulary Bank ─────────────────────────────────────────────────────────

export interface SRSEntry {
  wordId: string;
  interval: number; // days until next review
  easeFactor: number; // SM-2 ease factor (starts at 2.5)
  repetitions: number; // consecutive correct recalls
  nextReviewDate: string; // ISO date string
  lastReviewDate: string | null;
}

export type RecallQuality = 0 | 1 | 2 | 3 | 4 | 5;

export interface VocabularyBankState {
  words: Record<string, WordEntry>; // wordId -> entry
  learnerWords: Record<string, SRSEntry>; // wordId -> SRS state
}

// ─── Audio Player ─────────────────────────────────────────────────────────────

export interface AudioPlayerState {
  currentAudio: string | null; // wordId or sentenceId
  playing: boolean;
  fallbackMode: 'prerecorded' | 'tts' | 'phonetic';
}

// ─── Progress Tracker ────────────────────────────────────────────────────────

export interface ProgressState {
  learnerProfile: {
    startingLevel: 'A2' | 'B1' | 'B2';
    createdAt: string;
  };
  lessonStatuses: Record<string, LessonStatus>;
  tierCompletion: Record<'A2' | 'B1' | 'B2', number>; // 0-100 percentage
  vocabularyCount: number;
  quizScores: Record<string, number>; // lessonId -> last score
  quizScoresPerTier?: Record<'A2' | 'B1' | 'B2', number[]>;
  proficiency?: ProficiencyAssessment;
}

export interface ProficiencyAssessment {
  tierScores: Record<'A2' | 'B1' | 'B2', number | null>;
  currentLevel: 'A2' | 'B1' | 'B2';
  transitions: LevelTransition[];
}

export interface LevelTransition {
  timestamp: string;
  fromTier: 'A2' | 'B1' | 'B2';
  toTier: 'A2' | 'B1' | 'B2';
  reason: 'promotion' | 'review_recommendation';
}
