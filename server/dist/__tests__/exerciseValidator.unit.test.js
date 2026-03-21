"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exerciseValidator_1 = require("../services/exerciseValidator");
describe('validateGeneratedExercise', () => {
    describe('common validation', () => {
        it('returns null for null input', () => {
            expect((0, exerciseValidator_1.validateGeneratedExercise)(null, 'translation')).toBeNull();
        });
        it('returns null for non-object input', () => {
            expect((0, exerciseValidator_1.validateGeneratedExercise)('string', 'translation')).toBeNull();
        });
        it('returns null when prompt is missing', () => {
            const raw = { correctAnswer: 'answer', explanation: 'expl' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation')).toBeNull();
        });
        it('returns null when prompt is empty', () => {
            const raw = { prompt: '  ', correctAnswer: 'answer', explanation: 'expl' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation')).toBeNull();
        });
        it('returns null when explanation is missing', () => {
            const raw = { prompt: 'Translate this', correctAnswer: 'answer' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation')).toBeNull();
        });
        it('returns null when correctAnswer is missing', () => {
            const raw = { prompt: 'Translate this', explanation: 'expl' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation')).toBeNull();
        });
        it('assigns id in gen-{type}-{timestamp} format', () => {
            const raw = { prompt: 'Translate this', correctAnswer: 'sagot', explanation: 'expl' };
            const before = Date.now();
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation');
            const after = Date.now();
            expect(result).not.toBeNull();
            expect(result.id).toMatch(/^gen-translation-\d+$/);
            const ts = parseInt(result.id.split('-').pop(), 10);
            expect(ts).toBeGreaterThanOrEqual(before);
            expect(ts).toBeLessThanOrEqual(after);
        });
        it('overrides type with the requested exerciseType', () => {
            const raw = { prompt: 'Translate this', correctAnswer: 'sagot', explanation: 'expl', type: 'multiple_choice' };
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation');
            expect(result.type).toBe('translation');
        });
    });
    describe('translation', () => {
        it('returns valid exercise for correct translation input', () => {
            const raw = { prompt: 'Hello', correctAnswer: 'Kumusta', explanation: 'Greeting' };
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation');
            expect(result).not.toBeNull();
            expect(result.type).toBe('translation');
            expect(result.prompt).toBe('Hello');
            expect(result.correctAnswer).toBe('Kumusta');
        });
        it('returns null when correctAnswer is empty string', () => {
            const raw = { prompt: 'Hello', correctAnswer: '', explanation: 'Greeting' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'translation')).toBeNull();
        });
    });
    describe('multiple_choice', () => {
        const validMC = {
            prompt: 'What is "dog" in Tagalog?',
            correctAnswer: 'aso',
            explanation: 'Aso means dog',
            options: ['aso', 'pusa', 'ibon', 'isda'],
        };
        it('returns valid exercise with 4 options and matching correctAnswer', () => {
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(validMC, 'multiple_choice');
            expect(result).not.toBeNull();
            expect(result.options).toEqual(['aso', 'pusa', 'ibon', 'isda']);
            expect(result.correctAnswer).toBe('aso');
        });
        it('returns null when options has fewer than 4 items', () => {
            const raw = { ...validMC, options: ['aso', 'pusa', 'ibon'] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'multiple_choice')).toBeNull();
        });
        it('returns null when options has more than 4 items', () => {
            const raw = { ...validMC, options: ['aso', 'pusa', 'ibon', 'isda', 'daga'] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'multiple_choice')).toBeNull();
        });
        it('returns null when correctAnswer does not match any option', () => {
            const raw = { ...validMC, correctAnswer: 'daga' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'multiple_choice')).toBeNull();
        });
        it('returns null when options is missing', () => {
            const { options, ...noOptions } = validMC;
            expect((0, exerciseValidator_1.validateGeneratedExercise)(noOptions, 'multiple_choice')).toBeNull();
        });
        it('returns null when options contains non-string items', () => {
            const raw = { ...validMC, options: ['aso', 123, 'ibon', 'isda'] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'multiple_choice')).toBeNull();
        });
    });
    describe('sentence_reorder', () => {
        const validSR = {
            prompt: 'Arrange the words to form a sentence',
            correctAnswer: ['Kumain', 'ako', 'ng', 'mansanas'],
            explanation: 'I ate an apple',
            options: ['ng', 'ako', 'mansanas', 'Kumain'],
        };
        it('returns valid exercise when correctAnswer and options have same word set', () => {
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(validSR, 'sentence_reorder');
            expect(result).not.toBeNull();
            expect(result.options).toEqual(validSR.options);
            expect(result.correctAnswer).toEqual(validSR.correctAnswer);
        });
        it('returns null when options contain different words than correctAnswer', () => {
            const raw = { ...validSR, options: ['ng', 'ako', 'mansanas', 'Nagluto'] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'sentence_reorder')).toBeNull();
        });
        it('returns null when options has different length than correctAnswer', () => {
            const raw = { ...validSR, options: ['ng', 'ako', 'mansanas'] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'sentence_reorder')).toBeNull();
        });
        it('returns null when options is missing', () => {
            const { options, ...noOptions } = validSR;
            expect((0, exerciseValidator_1.validateGeneratedExercise)(noOptions, 'sentence_reorder')).toBeNull();
        });
        it('returns null when correctAnswer is a string instead of array', () => {
            const raw = { ...validSR, correctAnswer: 'Kumain ako ng mansanas' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'sentence_reorder')).toBeNull();
        });
        it('returns null when correctAnswer is an empty array', () => {
            const raw = { ...validSR, correctAnswer: [], options: [] };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'sentence_reorder')).toBeNull();
        });
    });
    describe('fill_in_blank', () => {
        it('returns valid exercise when prompt has exactly one blank', () => {
            const raw = {
                prompt: 'Ang ___ ay masarap.',
                correctAnswer: 'pagkain',
                explanation: 'Food is delicious',
            };
            const result = (0, exerciseValidator_1.validateGeneratedExercise)(raw, 'fill_in_blank');
            expect(result).not.toBeNull();
            expect(result.prompt).toBe('Ang ___ ay masarap.');
        });
        it('returns null when prompt has no blank placeholder', () => {
            const raw = {
                prompt: 'Ang pagkain ay masarap.',
                correctAnswer: 'pagkain',
                explanation: 'Food is delicious',
            };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'fill_in_blank')).toBeNull();
        });
        it('returns null when prompt has more than one blank placeholder', () => {
            const raw = {
                prompt: 'Ang ___ ay ___ masarap.',
                correctAnswer: 'pagkain',
                explanation: 'Food is delicious',
            };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'fill_in_blank')).toBeNull();
        });
    });
    describe('unsupported type', () => {
        it('returns null for an unknown exercise type', () => {
            const raw = { prompt: 'test', correctAnswer: 'test', explanation: 'test' };
            expect((0, exerciseValidator_1.validateGeneratedExercise)(raw, 'unknown_type')).toBeNull();
        });
    });
});
