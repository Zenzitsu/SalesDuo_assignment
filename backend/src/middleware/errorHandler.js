import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'PRODUCT_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
      retryable: false,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    logger.warn('Handled AppError', {
      path: req.originalUrl,
      code: err.code,
      statusCode: err.statusCode,
      message: err.message,
    });

    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        retryable: err.retryable,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  logger.error('Unhandled server error', {
    path: req.originalUrl,
    message: err?.message,
    stack: err?.stack,
  });

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
      retryable: true,
    },
  });
}
