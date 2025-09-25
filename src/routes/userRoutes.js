const express = require("express");
const { body, param, query } = require("express-validator");
const UserController = require("../controllers/userController");
const UserRepository = require("../repositories/userRepository");
const { validateRequest } = require("../middleware/validation");

/**
 * User Routes Configuration
 */
class UserRoutes {
  constructor() {
    this.router = express.Router();
    this.userRepository = new UserRepository();
    this.userController = new UserController(this.userRepository);
    this._setupRoutes();
  }

  /**
   * Configure all user routes
   */
  _setupRoutes() {
    // GET routes - User queries

    // GET /api/users - Get all users
    this.router.get("/", this._bindController("getAllUsers"));

    // GET /api/users/count - Get user count
    this.router.get("/count", this._bindController("getUserCount"));

    // GET /api/users/search?name=X - Search users by name
    this.router.get(
      "/search",
      [
        query("name")
          .notEmpty()
          .withMessage("Name parameter is required")
          .trim()
          .isLength({ min: 1, max: 255 })
          .withMessage("Name must be between 1 and 255 characters"),
      ],
      validateRequest,
      this._bindController("searchUsersByName")
    );

    // GET /api/users/criteria?minAge=X&maxAge=Y&hasAddresses=Z - Get users with criteria
    this.router.get(
      "/criteria",
      [
        query("minAge")
          .optional()
          .isInt({ min: 0, max: 150 })
          .withMessage("minAge must be a valid integer between 0 and 150"),
        query("maxAge")
          .optional()
          .isInt({ min: 0, max: 150 })
          .withMessage("maxAge must be a valid integer between 0 and 150"),
        query("hasAddresses")
          .optional()
          .isIn(["true", "false"])
          .withMessage("hasAddresses must be true or false"),
      ],
      validateRequest,
      this._bindController("getUsersWithCriteria")
    );

    // GET /api/users/:id - Get user by ID
    this.router.get(
      "/:id",
      [
        param("id")
          .notEmpty()
          .withMessage("User ID is required")
          .trim()
          .isLength({ min: 1, max: 36 })
          .withMessage("User ID must be between 1 and 36 characters"),
      ],
      validateRequest,
      this._bindController("getUserById")
    );

    // GET /api/users/:id/exists - Check if user exists
    this.router.get(
      "/:id/exists",
      [
        param("id")
          .notEmpty()
          .withMessage("User ID is required")
          .trim()
          .isLength({ min: 1, max: 36 })
          .withMessage("User ID must be between 1 and 36 characters"),
      ],
      validateRequest,
      this._bindController("userExists")
    );

    // POST routes - User creation and modifications

    // POST /api/users - Create new user
    this.router.post(
      "/",
      [
        body("firstName")
          .notEmpty()
          .withMessage("First name is required")
          .trim()
          .isLength({ min: 1, max: 255 })
          .withMessage("First name must be between 1 and 255 characters")
          .matches(/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-]+$/)
          .withMessage(
            "First name can only contain letters, spaces, hyphens and apostrophes"
          ),
        body("lastName")
          .notEmpty()
          .withMessage("Last name is required")
          .trim()
          .isLength({ min: 1, max: 255 })
          .withMessage("Last name must be between 1 and 255 characters")
          .matches(/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-]+$/)
          .withMessage(
            "Last name can only contain letters, spaces, hyphens and apostrophes"
          ),
        body("birthDate")
          .notEmpty()
          .withMessage("Birth date is required")
          .isISO8601()
          .withMessage("Birth date must be in ISO 8601 format")
          .custom((value) => {
            const birthDate = new Date(value);
            const today = new Date();
            const age = today.getFullYear() - birthDate.getFullYear();

            if (birthDate > today) {
              throw new Error("Birth date cannot be in the future");
            }
            if (age > 150) {
              throw new Error("Age cannot exceed 150 years");
            }
            return true;
          }),
        body("addresses")
          .optional()
          .isArray()
          .withMessage("Addresses must be an array"),
        body("addresses.*.country")
          .optional()
          .notEmpty()
          .withMessage("Address country is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("Country must be between 2 and 255 characters"),
        body("addresses.*.state")
          .optional()
          .notEmpty()
          .withMessage("Address state is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("State must be between 2 and 255 characters"),
        body("addresses.*.city")
          .optional()
          .notEmpty()
          .withMessage("Address city is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("City must be between 2 and 255 characters"),
        body("addresses.*.detailedAddress")
          .optional()
          .trim()
          .isLength({ max: 1000 })
          .withMessage("Detailed address must be 1000 characters or less"),
        body("addresses.*.isPrimary")
          .optional()
          .isBoolean()
          .withMessage("isPrimary must be a boolean"),
      ],
      validateRequest,
      this._bindController("createUser")
    );

    // PUT /api/users/:id - Update user
    this.router.put(
      "/:id",
      [
        param("id")
          .notEmpty()
          .withMessage("User ID is required")
          .trim()
          .isLength({ min: 1, max: 36 })
          .withMessage("User ID must be between 1 and 36 characters"),
        body("firstName")
          .notEmpty()
          .withMessage("First name is required")
          .trim()
          .isLength({ min: 1, max: 255 })
          .withMessage("First name must be between 1 and 255 characters")
          .matches(/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-]+$/)
          .withMessage(
            "First name can only contain letters, spaces, hyphens and apostrophes"
          ),
        body("lastName")
          .notEmpty()
          .withMessage("Last name is required")
          .trim()
          .isLength({ min: 1, max: 255 })
          .withMessage("Last name must be between 1 and 255 characters")
          .matches(/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s'-]+$/)
          .withMessage(
            "Last name can only contain letters, spaces, hyphens and apostrophes"
          ),
        body("birthDate")
          .notEmpty()
          .withMessage("Birth date is required")
          .isISO8601()
          .withMessage("Birth date must be in ISO 8601 format")
          .custom((value) => {
            const birthDate = new Date(value);
            const today = new Date();
            const age = today.getFullYear() - birthDate.getFullYear();

            if (birthDate > today) {
              throw new Error("Birth date cannot be in the future");
            }
            if (age > 150) {
              throw new Error("Age cannot exceed 150 years");
            }
            return true;
          }),
        body("addresses")
          .optional()
          .isArray()
          .withMessage("Addresses must be an array"),
        body("addresses.*.country")
          .optional()
          .notEmpty()
          .withMessage("Address country is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("Country must be between 2 and 255 characters"),
        body("addresses.*.state")
          .optional()
          .notEmpty()
          .withMessage("Address state is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("State must be between 2 and 255 characters"),
        body("addresses.*.city")
          .optional()
          .notEmpty()
          .withMessage("Address city is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("City must be between 2 and 255 characters"),
        body("addresses.*.detailedAddress")
          .optional()
          .trim()
          .isLength({ max: 1000 })
          .withMessage("Detailed address must be 1000 characters or less"),
        body("addresses.*.isPrimary")
          .optional()
          .isBoolean()
          .withMessage("isPrimary must be a boolean"),
      ],
      validateRequest,
      this._bindController("updateUser")
    );

    // DELETE routes

    // DELETE /api/users/:id - Delete user by ID
    this.router.delete(
      "/:id",
      [
        param("id")
          .notEmpty()
          .withMessage("User ID is required")
          .trim()
          .isLength({ min: 1, max: 36 })
          .withMessage("User ID must be between 1 and 36 characters"),
      ],
      validateRequest,
      this._bindController("deleteUser")
    );

    // DELETE /api/users/all - Clear all users (for testing)
    this.router.delete("/all", this._bindController("clearAllUsers"));
  }

  /**
   * Bind controller methods to maintain proper 'this' context
   * This ensures the controller methods can access their repository
   */
  _bindController(methodName) {
    return (req, res, next) => {
      try {
        this.userController[methodName](req, res, next);
      } catch (error) {
        next(error);
      }
    };
  }

  /**
   * Get the configured router
   */
  getRouter() {
    return this.router;
  }
}

module.exports = new UserRoutes().getRouter();
