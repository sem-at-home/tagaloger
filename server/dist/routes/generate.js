"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const promptConstructor_1 = require("../services/promptConstructor");
const aiClient_1 = require("../services/aiClient");
const exerciseValidator_1 = require("../services/exerciseValidator");
const router = (0, express_1.Router)();
const VALID_EXERCISE_TYPES = [
    'multiple_choice',
    'fill_in_blank',
    'translation',
    'sentence_reorder',
];
const VALID_TIERS = ['A2', 'B1', 'B2'];
const GENERATION_TIMEOUT_MS = 8000;
/**
 * Parse the AI model's raw text response into a JSON object.
 * Returns null if parsing fails.
 */
function parseAIResponse(raw) {
    try {
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
/**
 * Attempt a single generation call: build prompt, call AI, parse and validate.
 * Returns a validated Exercise or null.
 */
async function attemptGeneration(generationReq) {
    const prompt = (0, promptConstructor_1.buildGenerationPrompt)(generationReq);
    const config = { ...(0, aiClient_1.getDefaultConfig)(), timeoutMs: GENERATION_TIMEOUT_MS };
    const aiResponse = await (0, aiClient_1.callAIModel)(prompt, config);
    const parsed = parseAIResponse(aiResponse);
    if (!parsed) {
        return null;
    }
    return (0, exerciseValidator_1.validateGeneratedExercise)(parsed, generationReq.exerciseType);
}
// POST /api/generate-exercise
router.post('/', async (req, res) => {
    const body = req.body;
    // Validate required fields (Req 8.5)
    if (!body.exerciseType || !body.tier || !body.topic || body.topic.trim() === '') {
        res.status(400).json({
            error: 'Missing required fields: exerciseType, tier, and topic are required.',
        });
        return;
    }
    if (!VALID_EXERCISE_TYPES.includes(body.exerciseType)) {
        res.status(400).json({
            error: `Invalid exerciseType. Must be one of: ${VALID_EXERCISE_TYPES.join(', ')}`,
        });
        return;
    }
    if (!VALID_TIERS.includes(body.tier)) {
        res.status(400).json({
            error: `Invalid tier. Must be one of: ${VALID_TIERS.join(', ')}`,
        });
        return;
    }
    const generationReq = {
        exerciseType: body.exerciseType,
        tier: body.tier,
        topic: body.topic.trim(),
        vocabularyScope: body.vocabularyScope,
        proficiencyScore: body.proficiencyScore,
    };
    try {
        // First attempt
        let exercise = await attemptGeneration(generationReq);
        if (exercise) {
            res.json(exercise);
            return;
        }
        // Validation failed — retry once with same params (Req 10.5)
        exercise = await attemptGeneration(generationReq);
        if (exercise) {
            res.json(exercise);
            return;
        }
        // Both attempts failed validation — return 502 (Req 10.5)
        res.status(502).json({
            error: 'AI model returned an invalid exercise after retry. Please try again later.',
        });
    }
    catch {
        // AI failure/timeout — return 503 with retryAfter (Req 8.6)
        res.status(503).json({
            error: 'AI model service is currently unavailable.',
            retryAfter: 5,
        });
    }
});
exports.default = router;
