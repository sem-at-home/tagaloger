import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';

const router = Router();

const CONTENT_DIR = path.join(__dirname, '../../../content');

// GET /api/content/:lang/lessons/:tier — returns all lessons for a language+tier as a JSON array
router.get('/:lang/lessons/:tier', (req: Request, res: Response) => {
  const lang = req.params.lang.toLowerCase();
  const tier = req.params.tier.toLowerCase();
  const tierDir = path.join(CONTENT_DIR, 'lessons', lang, tier);

  if (!fs.existsSync(tierDir)) {
    res.status(404).json({ error: `Tier '${tier}' not found for language '${lang}'` });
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

// GET /api/content/:lang/lessons/:tier/:id — returns a single lesson by id field
router.get('/:lang/lessons/:tier/:id', (req: Request, res: Response) => {
  const lang = req.params.lang.toLowerCase();
  const tier = req.params.tier.toLowerCase();
  const id = req.params.id;
  const tierDir = path.join(CONTENT_DIR, 'lessons', lang, tier);

  if (!fs.existsSync(tierDir)) {
    res.status(404).json({ error: `Tier '${tier}' not found for language '${lang}'` });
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
    res.status(404).json({ error: `Lesson '${id}' not found in tier '${tier}' for language '${lang}'` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read lesson' });
  }
});

// GET /api/content/:lang/vocabulary — returns master-word-list.json for a language
router.get('/:lang/vocabulary', (req: Request, res: Response) => {
  const lang = req.params.lang.toLowerCase();
  const vocabPath = path.join(CONTENT_DIR, 'vocabulary', lang, 'master-word-list.json');

  if (!fs.existsSync(vocabPath)) {
    res.status(404).json({ error: `Vocabulary not found for language '${lang}'` });
    return;
  }

  try {
    const raw = fs.readFileSync(vocabPath, 'utf-8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read vocabulary' });
  }
});

// Legacy redirect: GET /api/content/lessons/:tier → /api/content/tagalog/lessons/:tier
router.get('/lessons/:tier', (req: Request, res: Response) => {
  const tier = req.params.tier.toLowerCase();
  res.redirect(301, `/api/content/tagalog/lessons/${tier}`);
});

// Legacy redirect: GET /api/content/vocabulary → /api/content/tagalog/vocabulary
router.get('/vocabulary', (_req: Request, res: Response) => {
  res.redirect(301, '/api/content/tagalog/vocabulary');
});

export default router;
