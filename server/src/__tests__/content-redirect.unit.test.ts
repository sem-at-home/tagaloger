import request from 'supertest';
import app from '../index';

/**
 * Unit tests for legacy API redirect routes.
 * Validates: Requirements 8.1, 8.2
 */
describe('Legacy API redirects', () => {
  it('GET /api/content/lessons/a2 redirects 301 to /api/content/tagalog/lessons/a2', async () => {
    const res = await request(app).get('/api/content/lessons/a2');
    expect(res.status).toBe(301);
    expect(res.headers['location']).toBe('/api/content/tagalog/lessons/a2');
  });

  it('GET /api/content/vocabulary redirects 301 to /api/content/tagalog/vocabulary', async () => {
    const res = await request(app).get('/api/content/vocabulary');
    expect(res.status).toBe(301);
    expect(res.headers['location']).toBe('/api/content/tagalog/vocabulary');
  });
});
