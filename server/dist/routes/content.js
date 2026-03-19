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
// GET /api/content/lessons/:tier — returns all lessons for a tier as a JSON array
router.get('/lessons/:tier', (req, res) => {
    const tier = req.params.tier.toLowerCase();
    const tierDir = path_1.default.join(CONTENT_DIR, 'lessons', tier);
    if (!fs_1.default.existsSync(tierDir)) {
        res.status(404).json({ error: `Tier '${tier}' not found` });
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
// GET /api/content/lessons/:tier/:id — returns a single lesson by id field
router.get('/lessons/:tier/:id', (req, res) => {
    const tier = req.params.tier.toLowerCase();
    const id = req.params.id;
    const tierDir = path_1.default.join(CONTENT_DIR, 'lessons', tier);
    if (!fs_1.default.existsSync(tierDir)) {
        res.status(404).json({ error: `Tier '${tier}' not found` });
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
        res.status(404).json({ error: `Lesson '${id}' not found in tier '${tier}'` });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to read lesson' });
    }
});
// GET /api/content/vocabulary — returns master-word-list.json
router.get('/vocabulary', (_req, res) => {
    const vocabPath = path_1.default.join(CONTENT_DIR, 'vocabulary', 'master-word-list.json');
    if (!fs_1.default.existsSync(vocabPath)) {
        res.status(404).json({ error: 'Vocabulary file not found' });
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
exports.default = router;
