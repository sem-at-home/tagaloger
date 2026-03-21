"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const content_1 = __importDefault(require("./routes/content"));
const verify_1 = __importDefault(require("./routes/verify"));
const generate_1 = __importDefault(require("./routes/generate"));
const rateLimiter_1 = require("./middleware/rateLimiter");
const rateLimiter = (0, rateLimiter_1.createRateLimiter)();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
app.use(express_1.default.json());
// Serve compiled React SPA
app.use(express_1.default.static(path_1.default.join(__dirname, '../../client/dist')));
// Serve audio assets
app.use('/audio', express_1.default.static(path_1.default.join(__dirname, '../../content/audio')));
// Mount content API router
app.use('/api/content', content_1.default);
// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});
// Mount verify route with rate limiter
app.use('/api/verify-answer', rateLimiter, verify_1.default);
// Mount generate route with rate limiter
app.use('/api/generate-exercise', rateLimiter, generate_1.default);
// SPA fallback — serve index.html for unknown routes
app.get('*', (_req, res) => {
    const indexPath = path_1.default.join(__dirname, '../../client/dist/index.html');
    res.sendFile(indexPath);
});
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Tagalog Learning App server running at http://localhost:${PORT}`);
    });
}
exports.default = app;
