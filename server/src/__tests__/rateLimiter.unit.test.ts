import { Request, Response, NextFunction } from 'express';
import { createRateLimiter, _resetRateLimiterState } from '../middleware/rateLimiter';

/**
 * Unit tests for rate limiter middleware.
 * Validates: Requirements 7.2, 7.3
 */

function mockReq(ip = '127.0.0.1'): Partial<Request> {
  return { ip, socket: { remoteAddress: ip } as any };
}

function mockRes(): Partial<Response> & { _status: number; _headers: Record<string, string>; _json: any } {
  const res: any = {
    _status: 0,
    _headers: {} as Record<string, string>,
    _json: null,
  };
  res.status = (code: number) => { res._status = code; return res; };
  res.set = (key: string, value: string) => { res._headers[key] = value; return res; };
  res.json = (body: any) => { res._json = body; return res; };
  return res;
}

beforeEach(() => {
  _resetRateLimiterState();
});

describe('createRateLimiter', () => {
  it('allows requests within the limit and calls next()', () => {
    const limiter = createRateLimiter(3, 60000);
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    for (let i = 0; i < 3; i++) {
      next.mockClear();
      limiter(req as Request, res as unknown as Response, next as NextFunction);
      expect(next).toHaveBeenCalledTimes(1);
    }
    // All 3 requests should have passed — status should never have been set to 429
    expect(res._status).not.toBe(429);
  });

  it('returns 429 when the limit is exceeded', () => {
    const limiter = createRateLimiter(2, 60000);
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    // Use up the limit
    limiter(req as Request, res as unknown as Response, next as NextFunction);
    limiter(req as Request, res as unknown as Response, next as NextFunction);
    expect(next).toHaveBeenCalledTimes(2);

    // Third request should be rate-limited
    next.mockClear();
    limiter(req as Request, res as unknown as Response, next as NextFunction);
    expect(next).not.toHaveBeenCalled();
    expect(res._status).toBe(429);
  });

  it('includes a Retry-After header with a positive number when rate limited', () => {
    const limiter = createRateLimiter(1, 60000);
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    // First request passes
    limiter(req as Request, res as unknown as Response, next as NextFunction);

    // Second request is rate-limited
    limiter(req as Request, res as unknown as Response, next as NextFunction);
    expect(res._status).toBe(429);
    expect(res._headers['Retry-After']).toBeDefined();

    const retryAfter = Number(res._headers['Retry-After']);
    expect(retryAfter).toBeGreaterThan(0);
  });

  it('returns a JSON body with error message and retryAfter on 429', () => {
    const limiter = createRateLimiter(1, 60000);
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();

    limiter(req as Request, res as unknown as Response, next as NextFunction);
    limiter(req as Request, res as unknown as Response, next as NextFunction);

    expect(res._json).toBeDefined();
    expect(res._json.error).toBeDefined();
    expect(typeof res._json.retryAfter).toBe('number');
  });

  it('tracks different IPs independently', () => {
    const limiter = createRateLimiter(1, 60000);
    const next = jest.fn();

    const req1 = mockReq('10.0.0.1');
    const res1 = mockRes();
    limiter(req1 as Request, res1 as unknown as Response, next as NextFunction);
    expect(next).toHaveBeenCalledTimes(1);

    const req2 = mockReq('10.0.0.2');
    const res2 = mockRes();
    limiter(req2 as Request, res2 as unknown as Response, next as NextFunction);
    expect(next).toHaveBeenCalledTimes(2);

    // IP 1 should now be limited
    const res3 = mockRes();
    limiter(req1 as Request, res3 as unknown as Response, next as NextFunction);
    expect(res3._status).toBe(429);

    // IP 2 should also be limited
    const res4 = mockRes();
    limiter(req2 as Request, res4 as unknown as Response, next as NextFunction);
    expect(res4._status).toBe(429);
  });
});
