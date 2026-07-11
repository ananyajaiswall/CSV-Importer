import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { isProd } from '../config/env';

/** 404 handler for unmatched routes. */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(`Route not found: ${req.method} ${req.originalUrl}`, {
      statusCode: 404,
      code: 'NOT_FOUND',
    })
  );
}

interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Centralised error handler. Normalises Zod, Multer/AppError and unexpected
 * errors into a consistent JSON envelope. Stack traces and internal details are
 * withheld in production; unexpected (non-operational) errors are logged at
 * error level for alerting.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express needs 4 args
  _next: NextFunction
): void {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong.';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed.';
    details = err.issues;
  } else if (err instanceof Error) {
    message = err.message;
  }

  const logPayload = {
    code,
    statusCode,
    method: req.method,
    url: req.originalUrl,
    err: err instanceof Error ? err.stack : String(err),
  };

  if (statusCode >= 500) {
    logger.error(logPayload, 'Request failed');
  } else {
    logger.warn(logPayload, 'Request rejected');
  }

  const body: ErrorBody = {
    error: {
      code,
      message,
      // Hide low-level details for unexpected 5xx in production.
      ...(details && (!isProd || statusCode < 500) ? { details } : {}),
    },
  };

  res.status(statusCode).json(body);
}
