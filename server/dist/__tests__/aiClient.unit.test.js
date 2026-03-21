"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const aiClient_1 = require("../services/aiClient");
/**
 * Unit tests for aiClient service.
 * Validates: Requirements 6.1, 6.3
 */
// Store original env and fetch
const originalEnv = process.env;
const originalFetch = global.fetch;
beforeEach(() => {
    process.env = { ...originalEnv };
    global.fetch = jest.fn();
});
afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
});
describe('getDefaultConfig', () => {
    it('reads apiKey from AI_MODEL_API_KEY env var', () => {
        process.env.AI_MODEL_API_KEY = 'test-key-123';
        const config = (0, aiClient_1.getDefaultConfig)();
        expect(config.apiKey).toBe('test-key-123');
    });
    it('defaults apiKey to empty string when env var is not set', () => {
        delete process.env.AI_MODEL_API_KEY;
        const config = (0, aiClient_1.getDefaultConfig)();
        expect(config.apiKey).toBe('');
    });
    it('reads modelId from AI_MODEL_ID env var', () => {
        process.env.AI_MODEL_ID = 'custom-model';
        const config = (0, aiClient_1.getDefaultConfig)();
        expect(config.modelId).toBe('custom-model');
    });
    it('defaults modelId to "default-model" when env var is not set', () => {
        delete process.env.AI_MODEL_ID;
        const config = (0, aiClient_1.getDefaultConfig)();
        expect(config.modelId).toBe('default-model');
    });
    it('provides a positive timeoutMs', () => {
        const config = (0, aiClient_1.getDefaultConfig)();
        expect(config.timeoutMs).toBeGreaterThan(0);
    });
});
describe('callAIModel', () => {
    const validConfig = {
        apiKey: 'secret-api-key-abc',
        modelId: 'test-model',
        timeoutMs: 5000,
    };
    it('throws "AI model API key is not configured" when apiKey is empty', async () => {
        const config = { ...validConfig, apiKey: '' };
        await expect((0, aiClient_1.callAIModel)('test prompt', config)).rejects.toThrow('AI model API key is not configured');
        expect(global.fetch).not.toHaveBeenCalled();
    });
    it('returns the AI response text on success', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ text: 'AI says hello' }),
        });
        const result = await (0, aiClient_1.callAIModel)('hello', validConfig);
        expect(result).toBe('AI says hello');
    });
    it('returns content field when text is absent', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ content: 'content response' }),
        });
        const result = await (0, aiClient_1.callAIModel)('hello', validConfig);
        expect(result).toBe('content response');
    });
    it('throws "AI model request timed out" on AbortError', async () => {
        global.fetch.mockImplementation(() => {
            const err = new DOMException('The operation was aborted', 'AbortError');
            return Promise.reject(err);
        });
        await expect((0, aiClient_1.callAIModel)('hello', validConfig)).rejects.toThrow('AI model request timed out');
    });
    it('throws "AI model service is unavailable" on fetch TypeError', async () => {
        global.fetch.mockImplementation(() => {
            return Promise.reject(new TypeError('fetch failed'));
        });
        await expect((0, aiClient_1.callAIModel)('hello', validConfig)).rejects.toThrow('AI model service is unavailable');
    });
    it('throws on non-ok HTTP response with status code', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 500,
            json: async () => ({}),
        });
        await expect((0, aiClient_1.callAIModel)('hello', validConfig)).rejects.toThrow('AI model request failed with status 500');
    });
    it('redacts the API key from error messages', async () => {
        const apiKey = 'secret-api-key-abc';
        global.fetch.mockImplementation(() => {
            return Promise.reject(new Error(`Connection refused for key ${apiKey}`));
        });
        try {
            await (0, aiClient_1.callAIModel)('hello', validConfig);
            fail('Expected callAIModel to throw');
        }
        catch (err) {
            const message = err.message;
            expect(message).not.toContain(apiKey);
            expect(message).toContain('[REDACTED]');
        }
    });
    it('sends the correct request to the AI model endpoint', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ text: 'response' }),
        });
        await (0, aiClient_1.callAIModel)('my prompt', validConfig);
        expect(global.fetch).toHaveBeenCalledWith('https://api.ai-model.com/v1/models/test-model/generate', expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({
                'Content-Type': 'application/json',
                'Authorization': 'Bearer secret-api-key-abc',
            }),
            body: JSON.stringify({ prompt: 'my prompt' }),
        }));
    });
});
