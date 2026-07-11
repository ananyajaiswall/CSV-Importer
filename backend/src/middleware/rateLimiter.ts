import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

/**
 * Fixed-window rate limiter for the import routes. Import calls fan out to a
 * paid LLM, so the limit protects both cost and the provider quota.
 */
export const importRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      AppError.tooManyRequests(
        'Too many import requests. Please wait a moment and try again.'
      )
    );
  },
});
