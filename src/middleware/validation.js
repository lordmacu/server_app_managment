const { validationResult } = require("express-validator");

/**
 * Validate request based on express-validator rules
 * This middleware checks validation results and returns formatted errors
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = formatValidationErrors(errors.array());
    return res.status(400).json({
      error: "Validation failed",
      details: formattedErrors,
      message: "Please check your input data and try again",
    });
  }

  next();
};

/**
 * Format validation errors into a user-friendly structure
 * Groups errors by field and provides clear messages
 */
const formatValidationErrors = (errors) => {
  const formattedErrors = {};

  errors.forEach((error) => {
    const field = error.path || error.param || "unknown";

    if (!formattedErrors[field]) {
      formattedErrors[field] = [];
    }

    formattedErrors[field].push({
      message: error.msg,
      value: error.value,
      location: error.location || "body",
    });
  });

  return formattedErrors;
};

/**
 * Sanitize input data by trimming strings and normalizing values
 * This is a general-purpose sanitizer for common data cleanup
 */
const sanitizeInput = (req, res, next) => {
  const sanitizeObject = (obj) => {
    if (typeof obj !== "object" || obj === null) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === "string") {
        // Trim whitespace and normalize
        sanitized[key] = value.trim();
      } else if (typeof value === "object" && value !== null) {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  };

  // Sanitize body, query, and params
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  if (req.params) {
    req.params = sanitizeObject(req.params);
  }

  next();
};

/**
 * Validate UUID format
 * Custom validator for checking UUID v4 format
 */
const isValidUUID = (value) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
};

/**
 * Validate date range
 * Custom validator for checking if date is within reasonable range
 */
const isValidDateRange = (dateString, minYearsAgo = 150, maxYearsAhead = 0) => {
  try {
    const date = new Date(dateString);
    const now = new Date();

    // Check if date is valid
    if (isNaN(date.getTime())) {
      return false;
    }

    // Check minimum date (150 years ago by default)
    const minDate = new Date();
    minDate.setFullYear(now.getFullYear() - minYearsAgo);

    // Check maximum date (today by default)
    const maxDate = new Date();
    maxDate.setFullYear(now.getFullYear() + maxYearsAhead);

    return date >= minDate && date <= maxDate;
  } catch (error) {
    return false;
  }
};

/**
 * Validate name format
 * Custom validator for names (allows letters, spaces, hyphens, apostrophes, and accented characters)
 */
const isValidName = (name) => {
  // Allows letters (including accented), spaces, hyphens, and apostrophes
  const nameRegex = /^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-]+$/;
  return nameRegex.test(name) && name.trim().length > 0;
};

/**
 * Validate location name format
 * Custom validator for location names (countries, states, cities)
 */
const isValidLocationName = (name) => {
  // Similar to name validation but may allow additional characters common in place names
  const locationRegex = /^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-.()]+$/;
  return locationRegex.test(name) && name.trim().length >= 2;
};

/**
 * Create custom validation error
 * Helper function to create consistent validation error responses
 */
const createValidationError = (field, message, value = null) => {
  return {
    error: "Validation failed",
    details: {
      [field]: [
        {
          message: message,
          value: value,
          location: "body",
        },
      ],
    },
    message: "Please check your input data and try again",
  };
};

/**
 * Middleware to validate request content type
 * Ensures request has proper JSON content type for POST/PUT requests
 */
const validateContentType = (req, res, next) => {
  const methods = ["POST", "PUT", "PATCH"];

  if (methods.includes(req.method)) {
    const contentType = req.headers["content-type"];

    if (!contentType || !contentType.includes("application/json")) {
      return res.status(415).json({
        error: "Unsupported Media Type",
        message: "Content-Type must be application/json",
        expected: "application/json",
        received: contentType || "none",
      });
    }
  }

  next();
};

/**
 * Middleware to validate request size
 * Prevents excessively large requests that could cause memory issues
 */
const validateRequestSize = (maxSizeKB = 1024) => {
  return (req, res, next) => {
    const contentLength = parseInt(req.headers["content-length"] || "0");
    const maxSizeBytes = maxSizeKB * 1024;

    if (contentLength > maxSizeBytes) {
      return res.status(413).json({
        error: "Request Too Large",
        message: `Request size exceeds ${maxSizeKB}KB limit`,
        maxSize: `${maxSizeKB}KB`,
        receivedSize: `${Math.round(contentLength / 1024)}KB`,
      });
    }

    next();
  };
};

module.exports = {
  validateRequest,
  formatValidationErrors,
  sanitizeInput,
  isValidUUID,
  isValidDateRange,
  isValidName,
  isValidLocationName,
  createValidationError,
  validateContentType,
  validateRequestSize,
};
