import { buildVerificationPrompt, buildGenerationPrompt } from '../services/promptConstructor';
import { VerificationRequest, GenerationRequest } from '../types';

/**
 * Unit tests for promptConstructor service.
 * Validates: Requirements 2.1, 2.2, 2.3, 2.4, 9.1, 15.3, 15.4
 */

describe('buildVerificationPrompt', () => {
  it('returns null for multiple_choice exercises', () => {
    const req: VerificationRequest = {
      exerciseType: 'multiple_choice',
      prompt: 'What is "hello" in Tagalog?',
      correctAnswer: 'Kumusta',
      submittedAnswer: 'Kumusta',
    };
    expect(buildVerificationPrompt(req)).toBeNull();
  });

  it('returns a string containing prompt, correctAnswer, and submittedAnswer for translation', () => {
    const req: VerificationRequest = {
      exerciseType: 'translation',
      prompt: 'Translate: Good morning',
      correctAnswer: 'Magandang umaga',
      submittedAnswer: 'Magandang umaga po',
    };
    const result = buildVerificationPrompt(req);
    expect(typeof result).toBe('string');
    expect(result).toContain('Good morning');
    expect(result).toContain('Magandang umaga');
    expect(result).toContain('Magandang umaga po');
  });

  it('returns a string containing prompt, correctAnswer, and submittedAnswer for fill_in_blank', () => {
    const req: VerificationRequest = {
      exerciseType: 'fill_in_blank',
      prompt: 'Ang ___ ay masarap.',
      correctAnswer: 'pagkain',
      submittedAnswer: 'ulam',
    };
    const result = buildVerificationPrompt(req);
    expect(typeof result).toBe('string');
    expect(result).toContain('Ang ___ ay masarap.');
    expect(result).toContain('pagkain');
    expect(result).toContain('ulam');
  });

  it('returns a string containing correctAnswer and submittedAnswer for sentence_reorder', () => {
    const req: VerificationRequest = {
      exerciseType: 'sentence_reorder',
      prompt: 'Reorder the words',
      correctAnswer: ['Kumain', 'ako', 'ng', 'kanin'],
      submittedAnswer: ['Ako', 'kumain', 'ng', 'kanin'],
    };
    const result = buildVerificationPrompt(req);
    expect(typeof result).toBe('string');
    expect(result).toContain('Kumain ako ng kanin');
    expect(result).toContain('Ako kumain ng kanin');
  });

  it.each(['translation', 'fill_in_blank', 'sentence_reorder'] as const)(
    'instructs AI to return JSON with correct, confidenceScore, feedback for %s',
    (exerciseType) => {
      const req: VerificationRequest = {
        exerciseType,
        prompt: 'Test prompt',
        correctAnswer: exerciseType === 'sentence_reorder' ? ['word1', 'word2'] : 'answer',
        submittedAnswer: exerciseType === 'sentence_reorder' ? ['word2', 'word1'] : 'submitted',
      };
      const result = buildVerificationPrompt(req)!;
      expect(result).toContain('"correct"');
      expect(result).toContain('"confidenceScore"');
      expect(result).toContain('"feedback"');
    }
  );
});

describe('buildGenerationPrompt', () => {
  it('includes tier, topic, and exercise type in the prompt', () => {
    const req: GenerationRequest = {
      exerciseType: 'translation',
      tier: 'B1',
      topic: 'Food and Dining',
    };
    const result = buildGenerationPrompt(req);
    expect(result).toContain('B1');
    expect(result).toContain('Food and Dining');
    expect(result).toContain('translation');
  });

  it('for translation: mentions source sentence and correct translation', () => {
    const req: GenerationRequest = {
      exerciseType: 'translation',
      tier: 'A2',
      topic: 'Greetings',
    };
    const result = buildGenerationPrompt(req);
    expect(result).toMatch(/source sentence/i);
    expect(result).toMatch(/correct.*translation|translation/i);
  });

  it('for multiple_choice: mentions four options', () => {
    const req: GenerationRequest = {
      exerciseType: 'multiple_choice',
      tier: 'A2',
      topic: 'Colors',
    };
    const result = buildGenerationPrompt(req);
    expect(result).toMatch(/four/i);
    expect(result).toMatch(/options/i);
  });

  it('for sentence_reorder: mentions ordered array and shuffled array', () => {
    const req: GenerationRequest = {
      exerciseType: 'sentence_reorder',
      tier: 'B2',
      topic: 'Travel',
    };
    const result = buildGenerationPrompt(req);
    expect(result).toMatch(/ordered array/i);
    expect(result).toMatch(/shuffled array/i);
  });

  it('includes vocabulary words when vocabularyScope is provided', () => {
    const req: GenerationRequest = {
      exerciseType: 'fill_in_blank',
      tier: 'A2',
      topic: 'Family',
      vocabularyScope: ['nanay', 'tatay', 'kapatid'],
    };
    const result = buildGenerationPrompt(req);
    expect(result).toContain('nanay');
    expect(result).toContain('tatay');
    expect(result).toContain('kapatid');
  });

  it('includes foundational vocabulary instruction when proficiencyScore < 50', () => {
    const req: GenerationRequest = {
      exerciseType: 'translation',
      tier: 'A2',
      topic: 'Greetings',
      proficiencyScore: 30,
    };
    const result = buildGenerationPrompt(req);
    expect(result).toMatch(/foundational/i);
  });

  it('includes advanced vocabulary instruction when proficiencyScore >= 80', () => {
    const req: GenerationRequest = {
      exerciseType: 'translation',
      tier: 'B1',
      topic: 'Work',
      proficiencyScore: 85,
    };
    const result = buildGenerationPrompt(req);
    expect(result).toMatch(/advanced/i);
  });

  it('does NOT include difficulty adjustment when proficiencyScore is between 50-79', () => {
    const req: GenerationRequest = {
      exerciseType: 'translation',
      tier: 'A2',
      topic: 'Greetings',
      proficiencyScore: 65,
    };
    const result = buildGenerationPrompt(req);
    expect(result).not.toMatch(/foundational/i);
    expect(result).not.toMatch(/advanced/i);
  });
});
