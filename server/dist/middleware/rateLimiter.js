"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRateLimiter = createRateLimiter;
exports._resetRateLimiterState = _resetRateLimiterState;
const ipRequestMap = new Map();
function createRateLimiter(maxRequests = 30, windowMs = 60000) {
    return (req, res, next) => {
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
function _resetRateLimiterState() {
    ipRequestMap.clear();
}
exports.default = createRateLimiter;
