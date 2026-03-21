"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDefaultConfig = getDefaultConfig;
exports.callAIModel = callAIModel;
const DEFAULT_TIMEOUT_MS = 5000;
/**
 * Returns a default AIClientConfig from environment variables.
 * AI_MODEL_API_KEY: required for AI calls (falls back to empty string).
 * AI_MODEL_ID: optional, defaults to 'default-model'.
 */
function getDefaultConfig() {
    return {
        apiKey: process.env.AI_MODEL_API_KEY || '',
        modelId: process.env.AI_MODEL_ID || 'default-model',
        timeoutMs: DEFAULT_TIMEOUT_MS,
    };
}
/**
 * Calls the external AI model with the given prompt and config.
 * Uses native fetch with AbortController for timeout handling.
 * Never exposes the API key in error messages or logs.
 */
async function callAIModel(prompt, config) {
    if (!config.apiKey) {
        throw new Error('AI model API key is not configured');
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
        const response = await fetch(`https://api.ai-model.com/v1/models/${config.modelId}/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({ prompt }),
            signal: controller.signal,
        });
        if (!response.ok) {
            throw new Error(`AI model request failed with status ${response.status}`);
        }
        const data = (await response.json());
        return String(data.text || data.content || '');
    }
    catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
            throw new Error('AI model request timed out');
        }
        if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error('AI model service is unavailable');
        }
        if (error instanceof Error) {
            // Re-throw mapped errors as-is, but ensure no API key leakage
            const message = error.message.replace(config.apiKey, '[REDACTED]');
            throw new Error(message);
        }
        throw new Error('An unexpected error occurred while calling the AI model');
    }
    finally {
        clearTimeout(timeoutId);
    }
}
// Log warning at module load time if API key is not set
if (!process.env.AI_MODEL_API_KEY) {
    console.warn('WARNING: AI_MODEL_API_KEY environment variable is not set. AI features will use fallback evaluation.');
}
