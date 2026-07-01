/**
 * Custom error class used across the application so that the
 * centralized error handler can return consistent, predictable
 * JSON error responses with the correct HTTP status code.
 */
class ApiError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;
