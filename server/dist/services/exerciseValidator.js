"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateGeneratedExercise = validateGeneratedExercise;
const BLANK_PLACEHOLDER = '___';
/**
 * Validates a raw AI-generated exercise response and returns a typed Exercise or null.
 * Assigns a unique id in the format `gen-{type}-{timestamp}`.
 *
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.6
 */
function validateGeneratedExercise(raw, exerciseType) {
    if (!raw || typeof raw !== 'object') {
        return null;
    }
    const obj = raw;
    // Validate required fields exist and have correct types (Req 10.1)
    if (typeof obj.prompt !== 'string' || obj.prompt.trim() === '') {
        return null;
    }
    if (typeof obj.explanation !== 'string' || obj.explanation.trim() === '') {
        return null;
    }
    if (!hasValidCorrectAnswer(obj.correctAnswer, exerciseType)) {
        return null;
    }
    // Type-specific validations
    switch (exerciseType) {
        case 'multiple_choice':
            if (!validateMultipleChoice(obj))
                return null;
            break;
        case 'sentence_reorder':
            if (!validateSentenceReorder(obj))
                return null;
            break;
        case 'fill_in_blank':
            if (!validateFillInBlank(obj))
                return null;
            break;
        case 'translation':
            // No additional type-specific validation for translation
            break;
        default:
            return null;
    }
    // Build validated exercise with overridden id and type (Req 10.6)
    const exercise = {
        id: `gen-${exerciseType}-${Date.now()}`,
        type: exerciseType,
        prompt: obj.prompt,
        correctAnswer: obj.correctAnswer,
        explanation: obj.explanation,
    };
    if (exerciseType === 'multiple_choice' || exerciseType === 'sentence_reorder') {
        exercise.options = obj.options;
    }
    return exercise;
}
function hasValidCorrectAnswer(correctAnswer, exerciseType) {
    if (exerciseType === 'sentence_reorder') {
        return (Array.isArray(correctAnswer) &&
            correctAnswer.length > 0 &&
            correctAnswer.every((item) => typeof item === 'string'));
    }
    return typeof correctAnswer === 'string' && correctAnswer.trim() !== '';
}
/**
 * Req 10.2: options array has exactly 4 items, correctAnswer matches one option.
 */
function validateMultipleChoice(obj) {
    if (!Array.isArray(obj.options))
        return false;
    if (obj.options.length !== 4)
        return false;
    if (!obj.options.every((o) => typeof o === 'string'))
        return false;
    return obj.options.includes(obj.correctAnswer);
}
/**
 * Req 10.3: correctAnswer array and options array contain the same word set.
 */
function validateSentenceReorder(obj) {
    if (!Array.isArray(obj.correctAnswer) || !Array.isArray(obj.options))
        return false;
    if (!obj.options.every((o) => typeof o === 'string'))
        return false;
    const answerSorted = [...obj.correctAnswer].sort();
    const optionsSorted = [...obj.options].sort();
    if (answerSorted.length !== optionsSorted.length)
        return false;
    return answerSorted.every((word, i) => word === optionsSorted[i]);
}
/**
 * Req 10.4: prompt contains exactly one blank placeholder.
 */
function validateFillInBlank(obj) {
    const prompt = obj.prompt;
    const parts = prompt.split(BLANK_PLACEHOLDER);
    // Exactly one blank means the prompt splits into exactly 2 parts
    return parts.length === 2;
}
