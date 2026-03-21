import express from 'express';
import path from 'path';
import contentRouter from './routes/content';
import verifyRouter from './routes/verify';
import generateRouter from './routes/generate';
import { createRateLimiter } from './middleware/rateLimiter';

const rateLimiter = createRateLimiter();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Serve compiled React SPA
app.use(express.static(path.join(__dirname, '../../client/dist')));

// Serve audio assets
app.use('/audio', express.static(path.join(__dirname, '../../content/audio')));

// Mount content API router
app.use('/api/content', contentRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Mount verify route with rate limiter
app.use('/api/verify-answer', rateLimiter, verifyRouter);

// Mount generate route with rate limiter
app.use('/api/generate-exercise', rateLimiter, generateRouter);

// SPA fallback — serve index.html for unknown routes
app.get('*', (_req, res) => {
  const indexPath = path.join(__dirname, '../../client/dist/index.html');
  res.sendFile(indexPath);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Tagalog Learning App server running at http://localhost:${PORT}`);
  });
}

export default app;
