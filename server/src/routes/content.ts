import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';

const router = Router();

const CONTENT_DIR = path.join(__dirname, '../../../content');

// GET /api/content/lessons/:tier — returns all lessons for a tier as a JSON array
router.get('/lessons/:tier', (req: Request, res: Response) => {
  const tier = req.params.tier.toLowerCase();
  const tierDir = path.join(CONTENT_DIR, 'lessons', tier);

  if (!fs.existsSync(tierDir)) {
    res.status(404).json({ error: `Tier '${tier}' not found` });
    return;
  }

  try {
    const files = fs.readdirSync(tierDir).filter(f => f.endsWith('.json'));
    const lessons = files.map(file => {
      const raw = fs.readFileSync(path.join(tierDir, file), 'utf-8');
      return JSON.parse(raw);
    });
    res.json(lessons);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read lessons' });
  }
});

// GET /api/content/lessons/:tier/:id — returns a single lesson by id field
router.get('/lessons/:tier/:id', (req: Request, res: Response) => {
  const tier = req.params.tier.toLowerCase();
  const id = req.params.id;
  const tierDir = path.join(CONTENT_DIR, 'lessons', tier);

  if (!fs.existsSync(tierDir)) {
    res.status(404).json({ error: `Tier '${tier}' not found` });
    return;
  }

  try {
    const files = fs.readdirSync(tierDir).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const raw = fs.readFileSync(path.join(tierDir, file), 'utf-8');
      const lesson = JSON.parse(raw);
      if (lesson.id === id) {
        res.json(lesson);
        return;
      }
    }
    res.status(404).json({ error: `Lesson '${id}' not found in tier '${tier}'` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read lesson' });
  }
});

// GET /api/content/vocabulary — returns master-word-list.json
router.get('/vocabulary', (_req: Request, res: Response) => {
  const vocabPath = path.join(CONTENT_DIR, 'vocabulary', 'master-word-list.json');

  if (!fs.existsSync(vocabPath)) {
    res.status(404).json({ error: 'Vocabulary file not found' });
    return;
  }

  try {
    const raw = fs.readFileSync(vocabPath, 'utf-8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read vocabulary' });
  }
});

export default router;
