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
 * Integration tests for POST /api/generate-exercise.
 * Validates: Requirements 8.1, 8.5, 8.6, 10.5
 */
beforeEach(() => {
    (0, rateLimiter_1._resetRateLimiterState)();
    mockedCallAIModel.mockReset();
});
describe('POST /api/generate-exercise', () => {
    const validBody = {
        exerciseType: 'translation',
        tier: 'A2',
        topic: 'greetings',
    };
    // Validates: Requirement 8.1
    it('returns Exercise shape for a valid translation request', async () => {
        mockedCallAIModel.mockResolvedValue(JSON.stringify({
            id: 'test',
            type: 'translation',
            prompt: 'Hello',
            correctAnswer: 'Kumusta',
            explanation: 'Greeting',
        }));
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send(validBody);
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('type', 'translation');
        expect(res.body).toHaveProperty('prompt');
        expect(res.body).toHaveProperty('correctAnswer');
        expect(res.body).toHaveProperty('explanation');
    });
    // Validates: Requirement 8.5
    it('returns 400 when exerciseType is missing', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send({ tier: 'A2', topic: 'greetings' });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 8.5
    it('returns 400 when tier is missing', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send({ exerciseType: 'translation', topic: 'greetings' });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 8.5
    it('returns 400 when topic is missing', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send({ exerciseType: 'translation', tier: 'A2' });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 8.5
    it('returns 400 for invalid exerciseType', async () => {
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send({ exerciseType: 'unknown_type', tier: 'A2', topic: 'greetings' });
        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });
    // Validates: Requirement 8.6
    it('returns 503 with retryAfter when AI fails', async () => {
        mockedCallAIModel.mockRejectedValue(new Error('AI model request timed out'));
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send(validBody);
        expect(res.status).toBe(503);
        expect(res.body).toHaveProperty('retryAfter');
    });
    // Validates: Requirement 10.5
    it('retries once on validation failure then returns 502', async () => {
        mockedCallAIModel.mockResolvedValue('not valid json {{{');
        const res = await (0, supertest_1.default)(index_1.default)
            .post('/api/generate-exercise')
            .send(validBody);
        expect(res.status).toBe(502);
        expect(mockedCallAIModel).toHaveBeenCalledTimes(2);
    });
});
