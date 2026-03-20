"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const index_1 = __importDefault(require("../index"));
/**
 * Unit tests for legacy API redirect routes.
 * Validates: Requirements 8.1, 8.2
 */
describe('Legacy API redirects', () => {
    it('GET /api/content/lessons/a2 redirects 301 to /api/content/tagalog/lessons/a2', async () => {
        const res = await (0, supertest_1.default)(index_1.default).get('/api/content/lessons/a2');
        expect(res.status).toBe(301);
        expect(res.headers['location']).toBe('/api/content/tagalog/lessons/a2');
    });
    it('GET /api/content/vocabulary redirects 301 to /api/content/tagalog/vocabulary', async () => {
        const res = await (0, supertest_1.default)(index_1.default).get('/api/content/vocabulary');
        expect(res.status).toBe(301);
        expect(res.headers['location']).toBe('/api/content/tagalog/vocabulary');
    });
});
