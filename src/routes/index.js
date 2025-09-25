const express = require("express");
const locationRoutes = require("./locationRoutes");
const userRoutes = require("./userRoutes");

/**
 * Main routes configuration
 */
class ApiRoutes {
  constructor() {
    this.router = express.Router();
    this._setupRoutes();
  }

  /**
   * Setup all API routes with proper versioning
   */
  _setupRoutes() {
    // Location routes - /api/locations/*
    this.router.use("/locations", locationRoutes);

    // User routes - /api/users/*
    this.router.use("/users", userRoutes);

    // Catch-all for undefined API routes
    this.router.use("*", this._notFound);
  }

  /**
   * Handle 404 for undefined API routes
   */
  _notFound(req, res) {
    res.status(404).json({
      error: "API endpoint not found",
      path: req.originalUrl,
      method: req.method,
      message: "The requested API endpoint does not exist",
      availableEndpoints: [
        "/api/health",
        "/api/info",
        "/api/locations/*",
        "/api/users/*",
      ],
    });
  }

  /**
   * Get the configured router
   */
  getRouter() {
    return this.router;
  }
}

module.exports = new ApiRoutes().getRouter();
