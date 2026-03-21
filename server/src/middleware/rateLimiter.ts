import { Request, Response, NextFunction, RequestHandler } from 'express';

const ipRequestMap = new Map<string, number[]>();

export function createRateLimiter(
  maxRequests: number = 30,
  windowMs: number = 60000
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    const timestamps = ipRequestMap.get(ip) || [];

    // Sliding window: keep only timestamps within the window
    const windowStart = now - windowMs;
    const recentTimestamps = timestamps.filter((t) => t > windowStart);

    if (recentTimestamps.length >= maxRequests) {
      // Find the oldest request in the window — that's when the window opens up
      const oldestTimestamp = recentTimestamps[0];
      const retryAfterMs = oldestTimestamp + windowMs - now;
      const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

      res.set('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests. Please try again later.',
        retryAfter: retryAfterSeconds,
      });
      return;
    }

    recentTimestamps.push(now);
    ipRequestMap.set(ip, recentTimestamps);

    next();
  };
}

/** Exposed for testing: clears the internal IP tracking map. */
export function _resetRateLimiterState(): void {
  ipRequestMap.clear();
}

export default createRateLimiter;
