"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildVerificationPrompt = buildVerificationPrompt;
exports.buildGenerationPrompt = buildGenerationPrompt;
/**
 * Builds an AI verification prompt for the given exercise type.
 * Returns null for multiple_choice (exact match, no AI needed).
 */
function buildVerificationPrompt(req) {
    switch (req.exerciseType) {
        case 'multiple_choice':
            return null;
        case 'translation':
            return buildTranslationPrompt(req);
        case 'fill_in_blank':
            return buildFillInBlankPrompt(req);
        case 'sentence_reorder':
            return buildSentenceReorderPrompt(req);
        default:
            return null;
    }
}
/**
 * Builds an AI generation prompt for the given exercise type and parameters.
 */
function buildGenerationPrompt(req) {
    const lines = [];
    lines.push(`You are a Tagalog language exercise generator.`);
    lines.push(``);
    lines.push(`Target language: Tagalog`);
    lines.push(`CEFR level: ${req.tier}`);
    lines.push(`Lesson topic: ${req.topic}`);
    lines.push(`Exercise type: ${req.exerciseType}`);
    lines.push(``);
    // Proficiency-based difficulty adjustments (Req 15.3, 15.4)
    if (req.proficiencyScore !== undefined && req.proficiencyScore < 50) {
        lines.push(`Difficulty: The learner is at a foundational level. Use foundational vocabulary and simple sentence patterns appropriate for the ${req.tier} tier.`);
        lines.push(``);
    }
    else if (req.proficiencyScore !== undefined && req.proficiencyScore >= 80) {
        lines.push(`Difficulty: The learner is advanced. Use advanced vocabulary and complex sentence structures appropriate for the next tier above ${req.tier}.`);
        lines.push(``);
    }
    // Vocabulary scope (Req 9.6)
    if (req.vocabularyScope && req.vocabularyScope.length > 0) {
        lines.push(`Vocabulary scope: Incorporate the following words into the exercise: ${req.vocabularyScope.join(', ')}.`);
        lines.push(``);
    }
    // Per-type instructions (Req 9.2, 9.3, 9.4, 9.5)
    switch (req.exerciseType) {
        case 'translation':
            lines.push(`Generate a translation exercise:`);
            lines.push(`- Produce a source sentence in English appropriate for the ${req.tier} CEFR level and the topic "${req.topic}".`);
            lines.push(`- Provide a single correct Tagalog translation of that sentence.`);
            break;
        case 'fill_in_blank':
            lines.push(`Generate a fill-in-the-blank exercise:`);
            lines.push(`- Produce a Tagalog sentence with exactly one blank (represented as "___") appropriate for the ${req.tier} CEFR level and the topic "${req.topic}".`);
            lines.push(`- Provide the single correct word that fills the blank.`);
            break;
        case 'multiple_choice':
            lines.push(`Generate a multiple-choice exercise:`);
            lines.push(`- Produce a question in Tagalog appropriate for the ${req.tier} CEFR level and the topic "${req.topic}".`);
            lines.push(`- Provide exactly four plausible options.`);
            lines.push(`- Identify the single correct option. The correctAnswer must match one of the four options exactly.`);
            break;
        case 'sentence_reorder':
            lines.push(`Generate a sentence reorder exercise:`);
            lines.push(`- Produce a target Tagalog sentence appropriate for the ${req.tier} CEFR level and the topic "${req.topic}".`);
            lines.push(`- Provide the correctAnswer as an ordered array of words forming the sentence.`);
            lines.push(`- Provide options as a shuffled array of those same words.`);
            break;
    }
    lines.push(``);
    lines.push(`Respond with ONLY a JSON object (no markdown, no extra text) with these fields:`);
    lines.push(`- "id": a unique string identifier`);
    lines.push(`- "type": "${req.exerciseType}"`);
    lines.push(`- "prompt": the exercise prompt text`);
    lines.push(`- "correctAnswer": the correct answer (string for translation/fill_in_blank/multiple_choice, array of strings for sentence_reorder)`);
    lines.push(`- "explanation": a brief explanation of the correct answer`);
    if (req.exerciseType === 'multiple_choice' || req.exerciseType === 'sentence_reorder') {
        lines.push(`- "options": array of option strings`);
    }
    return lines.join('\n');
}
function buildTranslationPrompt(req) {
    return `You are a Tagalog language expert evaluating a learner's translation.

Source text: "${req.prompt}"
Expected translation: "${formatAnswer(req.correctAnswer)}"
Learner's translation: "${formatAnswer(req.submittedAnswer)}"

Instructions:
- Accept semantically equivalent translations even if wording differs from the expected answer.
- Accept synonyms, alternate word order, and minor spelling variations that do not change meaning.
- Mark as incorrect only if the meaning is substantially different or the translation is nonsensical.

Respond with ONLY a JSON object (no markdown, no extra text) with these fields:
- "correct": boolean indicating whether the learner's translation is acceptable
- "confidenceScore": number between 0 and 1 indicating your confidence in the judgment
- "feedback": string with brief feedback (max 200 characters)`;
}
function buildFillInBlankPrompt(req) {
    return `You are a Tagalog language expert evaluating a fill-in-the-blank answer.

Sentence with blank: "${req.prompt}"
Expected answer: "${formatAnswer(req.correctAnswer)}"
Learner's answer: "${formatAnswer(req.submittedAnswer)}"

Instructions:
- Accept grammatically correct alternatives that fit the blank and preserve the sentence meaning.
- Accept minor spelling variations and synonyms that are grammatically valid in context.
- Mark as incorrect if the word does not fit grammatically or changes the intended meaning.

Respond with ONLY a JSON object (no markdown, no extra text) with these fields:
- "correct": boolean indicating whether the learner's answer is acceptable
- "confidenceScore": number between 0 and 1 indicating your confidence in the judgment
- "feedback": string with brief feedback (max 200 characters)`;
}
function buildSentenceReorderPrompt(req) {
    return `You are a Tagalog language expert evaluating a sentence reordering exercise.

Target sentence: "${formatAnswer(req.correctAnswer)}"
Learner's word ordering: "${formatAnswer(req.submittedAnswer)}"

Instructions:
- Accept any valid reordering of the words that forms a grammatically correct sentence preserving the intended meaning.
- Tagalog allows flexible word order, so accept valid alternative orderings.
- Mark as incorrect only if the reordering produces an ungrammatical or meaningless sentence.

Respond with ONLY a JSON object (no markdown, no extra text) with these fields:
- "correct": boolean indicating whether the learner's ordering is acceptable
- "confidenceScore": number between 0 and 1 indicating your confidence in the judgment
- "feedback": string with brief feedback (max 200 characters)`;
}
function formatAnswer(answer) {
    return Array.isArray(answer) ? answer.join(' ') : answer;
}
