/**
 * Structured application error mapped to standardized API responses.
 */
export class AppError extends Error {
  /**
   * @param {string} code - Machine-readable error code (e.g. INVALID_ASIN)
   * @param {string} message - User-facing error message
   * @param {number} statusCode - HTTP status code
   * @param {boolean} [retryable=false] - Whether the client can retry the operation
   * @param {object} [details] - Optional extra metadata (e.g. retryAfterSeconds)
   */
  constructor(code, message, statusCode = 500, retryable = false, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }
}
