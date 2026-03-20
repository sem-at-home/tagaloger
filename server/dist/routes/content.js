"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const CONTENT_DIR = path_1.default.join(__dirname, '../../../content');
// GET /api/content/:lang/lessons/:tier — returns all lessons for a language+tier as a JSON array
router.get('/:lang/lessons/:tier', (req, res) => {
    const lang = req.params.lang.toLowerCase();
    const tier = req.params.tier.toLowerCase();
    const tierDir = path_1.default.join(CONTENT_DIR, 'lessons', lang, tier);
    if (!fs_1.default.existsSync(tierDir)) {
        res.status(404).json({ error: `Tier '${tier}' not found for language '${lang}'` });
        return;
    }
    try {
        const files = fs_1.default.readdirSync(tierDir).filter(f => f.endsWith('.json'));
        const lessons = files.map(file => {
            const raw = fs_1.default.readFileSync(path_1.default.join(tierDir, file), 'utf-8');
            return JSON.parse(raw);
        });
        res.json(lessons);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to read lessons' });
    }
});
// GET /api/content/:lang/lessons/:tier/:id — returns a single lesson by id field
router.get('/:lang/lessons/:tier/:id', (req, res) => {
    const lang = req.params.lang.toLowerCase();
    const tier = req.params.tier.toLowerCase();
    const id = req.params.id;
    const tierDir = path_1.default.join(CONTENT_DIR, 'lessons', lang, tier);
    if (!fs_1.default.existsSync(tierDir)) {
        res.status(404).json({ error: `Tier '${tier}' not found for language '${lang}'` });
        return;
    }
    try {
        const files = fs_1.default.readdirSync(tierDir).filter(f => f.endsWith('.json'));
        for (const file of files) {
            const raw = fs_1.default.readFileSync(path_1.default.join(tierDir, file), 'utf-8');
            const lesson = JSON.parse(raw);
            if (lesson.id === id) {
                res.json(lesson);
                return;
            }
        }
        res.status(404).json({ error: `Lesson '${id}' not found in tier '${tier}' for language '${lang}'` });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to read lesson' });
    }
});
// GET /api/content/:lang/vocabulary — returns master-word-list.json for a language
router.get('/:lang/vocabulary', (req, res) => {
    const lang = req.params.lang.toLowerCase();
    const vocabPath = path_1.default.join(CONTENT_DIR, 'vocabulary', lang, 'master-word-list.json');
    if (!fs_1.default.existsSync(vocabPath)) {
        res.status(404).json({ error: `Vocabulary not found for language '${lang}'` });
        return;
    }
    try {
        const raw = fs_1.default.readFileSync(vocabPath, 'utf-8');
        res.json(JSON.parse(raw));
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to read vocabulary' });
    }
});
// Legacy redirect: GET /api/content/lessons/:tier → /api/content/tagalog/lessons/:tier
router.get('/lessons/:tier', (req, res) => {
    const tier = req.params.tier.toLowerCase();
    res.redirect(301, `/api/content/tagalog/lessons/${tier}`);
});
// Legacy redirect: GET /api/content/vocabulary → /api/content/tagalog/vocabulary
router.get('/vocabulary', (_req, res) => {
    res.redirect(301, '/api/content/tagalog/vocabulary');
});
exports.default = router;
