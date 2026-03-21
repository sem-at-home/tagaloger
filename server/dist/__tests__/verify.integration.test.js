"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const index_1 = __importDefault(require("../index"));
const rateLimiter_1 = require("../middleware/rateLimiter");
jest.mock('../services/aiClient');
const aiClient_1 = require("../services/aiClient");
const mockedCallAIModel = aiClient_1.callAIModel;
/**
 * Integration tests for POST /api/verify-answer.
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 7.1
 */
beforeEach(() => {
    (0, rateLimiter_1._resetRateLimiterState)();
    mockedCallAIModel.mockReset();
});
describe('POST /api/verify-answer', () => {
    const validTranslationBody = {
        exerciseType: 'translation',
        prompt: 'Translate: Good morning',
        correctAnswer: 'Magandang umaga',
        submittedAnswer: 'Magandang umaga po',
    };
    // Validates: Requirement 1.1, 1.2
    it('returns VerificationResult shape for a valid translation request', async () => {
        mockedCallAIModel.mockResolvedValue(JSON.stringify({
            correct: true,
            confidenceScore: 0.95,
            feedback: 'Great translation!',
        }));
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send(validTranslationBody);
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('correct', true);
        expect(res.body).toHaveProperty('confidenceScore', 0.95);
        expect(res.body).toHaveProperty('feedback', 'Great translation!');
        expect(res.body).toHaveProperty('correctAnswer', 'Magandang umaga');
        expect(res.body).toHaveProperty('fallbackUsed', false);
    });
    // Validates: Requirement 1.2 — all required fields present
    it('returns all required VerificationResult fields', async () => {
        mockedCallAIModel.mockResolvedValue(JSON.stringify({
            correct: false,
            confidenceScore: 0.6,
            feedback: 'Close, but not quite.',
        }));
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send(validTranslationBody);
        expect(res.status).toBe(200);
        const body = res.body;
        expect(typeof body.correct).toBe('boolean');
        expect(typeof body.confidenceScore).toBe('number');
        expect(body.confidenceScore).toBeGreaterThanOrEqual(0);
        expect(body.confidenceScore).toBeLessThanOrEqual(1);
        expect(typeof body.feedback).toBe('string');
        expect(body).toHaveProperty('correctAnswer');
        expect(typeof body.fallbackUsed).toBe('boolean');
    });
    // Validates: Requirement 1.3
    it('returns 400 when exerciseType is missing', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send({
            prompt: 'Translate: Hello',
            correctAnswer: 'Kumusta',
            submittedAnswer: 'Kumusta',
        });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 1.3
    it('returns 400 when submittedAnswer is missing', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send({
            exerciseType: 'translation',
            prompt: 'Translate: Hello',
            correctAnswer: 'Kumusta',
        });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 7.1
    it('returns 400 when submitted answer exceeds 500 characters', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send({
            exerciseType: 'translation',
            prompt: 'Translate: Hello',
            correctAnswer: 'Kumusta',
            submittedAnswer: 'a'.repeat(501),
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/500/);
    });
    // Validates: Requirement 2.4 — multiple_choice uses exact match, no AI
    it('uses exact match for multiple_choice without calling AI', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send({
            exerciseType: 'multiple_choice',
            prompt: 'What is "dog" in Tagalog?',
            correctAnswer: 'aso',
            submittedAnswer: 'aso',
        });
        expect(res.status).toBe(200);
        expect(res.body.correct).toBe(true);
        expect(res.body.fallbackUsed).toBe(false);
        expect(mockedCallAIModel).not.toHaveBeenCalled();
    });
    // Validates: Requirement 1.4 — AI failure triggers fallback
    it('falls back to exact match with fallbackUsed: true when AI fails', async () => {
        mockedCallAIModel.mockRejectedValue(new Error('AI model request timed out'));
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/verify-answer')
            .send({
            exerciseType: 'translation',
            prompt: 'Translate: Good morning',
            correctAnswer: 'Magandang umaga',
            submittedAnswer: 'Magandang umaga',
        });
        expect(res.status).toBe(200);
        expect(res.body.correct).toBe(true);
        expect(res.body.fallbackUsed).toBe(true);
    });
});
