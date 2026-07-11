/**
 * Operational error carrying an HTTP status + machine-readable code.
 *
 * `isOperational` distinguishes expected, user-facing failures (bad upload,
 * validation) from programmer bugs. The global error handler uses it to decide
 * how much detail to expose and whether to log at error vs warn level.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(
    message: string,
    options: {
      statusCode?: number;
      code?: string;
      isOperational?: boolean;
      details?: unknown;
      cause?: unknown;
    } = {}
  ) {
    super(message, options.cause ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.statusCode = options.statusCode ?? 500;
    this.code = options.code ?? 'INTERNAL_ERROR';
    this.isOperational = options.isOperational ?? true;
    this.details = options.details;
    Error.captureStackTrace?.(this, AppError);
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(message, { statusCode: 400, code: 'BAD_REQUEST', details });
  }

  static payloadTooLarge(message: string): AppError {
    return new AppError(message, { statusCode: 413, code: 'PAYLOAD_TOO_LARGE' });
  }

  static unsupportedMedia(message: string): AppError {
    return new AppError(message, { statusCode: 415, code: 'UNSUPPORTED_MEDIA_TYPE' });
  }

  static tooManyRequests(message: string): AppError {
    return new AppError(message, { statusCode: 429, code: 'RATE_LIMITED' });
  }

  static aiFailure(message: string, details?: unknown): AppError {
    return new AppError(message, {
      statusCode: 502,
      code: 'AI_MAPPING_FAILED',
      details,
    });
  }
}
