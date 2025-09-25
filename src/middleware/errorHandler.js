/**
 * Main error handling middleware
 * Catches all errors and formats them consistently
 */
const errorHandler = (err, req, res, next) => {
  // Log error for debugging (in production, use proper logging service)
  console.error("Error occurred:", {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    timestamp: new Date().toISOString(),
  });

  // Determine error type and response
  const errorResponse = determineErrorResponse(err);

  // Add request context to error response
  errorResponse.path = req.path;
  errorResponse.method = req.method;
  errorResponse.timestamp = new Date().toISOString();

  // In development, include stack trace
  if (process.env.NODE_ENV === "development") {
    errorResponse.stack = err.stack;
  }

  res.status(errorResponse.statusCode).json(errorResponse);
};

/**
 * Determine appropriate error response based on error type
 */
const determineErrorResponse = (err) => {
  // MySQL/Database errors
  if (err.code === "ER_DUP_ENTRY") {
    return createErrorResponse(
      409,
      "DUPLICATE_ENTRY",
      "Resource already exists",
      err.message
    );
  }

  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return createErrorResponse(
      400,
      "FOREIGN_KEY_CONSTRAINT",
      "Referenced resource does not exist",
      err.message
    );
  }

  if (err.code === "ER_BAD_FIELD_ERROR") {
    return createErrorResponse(
      500,
      "DATABASE_ERROR",
      "Database query error",
      "Invalid database query"
    );
  }

  if (err.code === "ECONNREFUSED" || err.code === "ENOTFOUND") {
    return createErrorResponse(
      503,
      "SERVICE_UNAVAILABLE",
      "Database connection failed",
      "Service temporarily unavailable"
    );
  }

  // Express/HTTP errors
  if (err.name === "SyntaxError" && err.type === "entity.parse.failed") {
    return createErrorResponse(
      400,
      "INVALID_JSON",
      "Invalid JSON in request body",
      "Please check your JSON syntax"
    );
  }

  if (err.name === "ValidationError") {
    return createErrorResponse(
      400,
      "VALIDATION_ERROR",
      "Data validation failed",
      err.message
    );
  }

  if (err.name === "CastError") {
    return createErrorResponse(
      400,
      "INVALID_DATA_TYPE",
      "Invalid data type provided",
      err.message
    );
  }

  // JWT/Authentication errors (if implemented later)
  if (err.name === "JsonWebTokenError") {
    return createErrorResponse(
      401,
      "INVALID_TOKEN",
      "Invalid authentication token",
      "Please provide a valid token"
    );
  }

  if (err.name === "TokenExpiredError") {
    return createErrorResponse(
      401,
      "TOKEN_EXPIRED",
      "Authentication token expired",
      "Please login again"
    );
  }

  // File upload errors (if implemented later)
  if (err.code === "LIMIT_FILE_SIZE") {
    return createErrorResponse(
      413,
      "FILE_TOO_LARGE",
      "File size exceeds limit",
      err.message
    );
  }

  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return createErrorResponse(
      400,
      "INVALID_FILE",
      "Unexpected file in upload",
      err.message
    );
  }

  // Rate limiting errors
  if (err.status === 429) {
    return createErrorResponse(
      429,
      "RATE_LIMIT_EXCEEDED",
      "Too many requests",
      "Please try again later"
    );
  }

  // Custom application errors
  if (err.statusCode && err.code) {
    return createErrorResponse(
      err.statusCode,
      err.code,
      err.message,
      err.details
    );
  }

  // Default server error
  return createErrorResponse(
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred",
    "Please try again later"
  );
};

/**
 * Create standardized error response object
 */
const createErrorResponse = (statusCode, code, message, details = null) => {
  const response = {
    success: false,
    error: {
      code: code,
      message: message,
    },
    statusCode: statusCode,
  };

  if (details) {
    response.error.details = details;
  }

  return response;
};

/**
 * Handle 404 Not Found errors
 * This should be the last middleware before error handler
 */
const notFoundHandler = (req, res, next) => {
  const error = createErrorResponse(
    404,
    "ENDPOINT_NOT_FOUND",
    `Cannot ${req.method} ${req.path}`,
    "The requested endpoint does not exist"
  );

  error.path = req.path;
  error.method = req.method;
  error.timestamp = new Date().toISOString();

  res.status(404).json(error);
};

/**
 * Async error handler wrapper
 * Wraps async route handlers to catch promise rejections
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Custom error class for application-specific errors
 */
class AppError extends Error {
  constructor(
    message,
    statusCode = 500,
    code = "APPLICATION_ERROR",
    details = null
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Custom error classes for specific scenarios
 */
class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, 404, "RESOURCE_NOT_FOUND");
  }
}

class DuplicateError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} already exists`, 409, "DUPLICATE_RESOURCE");
  }
}

class DatabaseError extends AppError {
  constructor(message = "Database operation failed") {
    super(message, 500, "DATABASE_ERROR");
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized access") {
    super(message, 401, "UNAUTHORIZED");
  }
}

class ForbiddenError extends AppError {
  constructor(message = "Access forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

/**
 * Error logging function
 * In production, this should integrate with proper logging service (Winston, etc.)
 */
const logError = (err, req = null) => {
  const logData = {
    timestamp: new Date().toISOString(),
    level: "ERROR",
    message: err.message,
    stack: err.stack,
    code: err.code || "UNKNOWN",
    statusCode: err.statusCode || 500,
  };

  if (req) {
    logData.request = {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    };
  }

  // In production, send to logging service
  console.error("Application Error:", JSON.stringify(logData, null, 2));
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  ValidationError,
  NotFoundError,
  DuplicateError,
  DatabaseError,
  UnauthorizedError,
  ForbiddenError,
  createErrorResponse,
  logError,
};
