import { AppError } from '../utils/AppError.js';

/**
 * Creates a lightweight per-IP fixed-window rate limiter.
 * @param {{ windowMs: number, maxRequests: number, message: string }} options
 */
export function createRateLimiter({ windowMs, maxRequests, message }) {
  const buckets = new Map();

  // Periodically prune expired buckets to keep memory bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }, Math.min(windowMs, 10 * 60 * 1000));
  cleanupTimer.unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || now >= existing.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(
          'RATE_LIMITED',
          `${message} Please retry in ${retryAfterSeconds} seconds.`,
          429,
          true,
          { retryAfterSeconds }
        )
      );
    }

    existing.count += 1;
    return next();
  };
}

export const optimizeBurstLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many optimization requests from this IP.',
});

export const optimizeDailyLimiter = createRateLimiter({
  windowMs: 24 * 60 * 60 * 1000,
  maxRequests: 60,
  message: 'Daily optimization request limit reached for this IP.',
});
