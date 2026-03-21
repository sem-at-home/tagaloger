export type ExerciseType = 'multiple_choice' | 'fill_in_blank' | 'translation' | 'sentence_reorder';

export interface VerificationRequest {
  exerciseType: ExerciseType;
  prompt: string;
  correctAnswer: string | string[];
  submittedAnswer: string | string[];
}

export interface VerificationResult {
  correct: boolean;
  confidenceScore: number; // 0–1
  feedback: string;        // max 200 chars
  correctAnswer: string | string[];
  fallbackUsed: boolean;
}

export interface GenerationRequest {
  exerciseType: ExerciseType;
  tier: 'A2' | 'B1' | 'B2';
  topic: string;
  vocabularyScope?: string[];
  proficiencyScore?: number; // 0–100
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
}
