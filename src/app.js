const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

// Middleware imports
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const {
  validateContentType,
  sanitizeInput,
} = require("./middleware/validation");

// Routes imports
const apiRoutes = require("./routes");

// Database connection
const db = require("./database/config");

/**
 * Main Application Class
 * S - Single Responsibility: Only handles Express app configuration
 * O - Open/Closed: Easy to extend with new middleware or routes
 */
class App {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  /**
   * Setup global middleware
   */
  setupMiddleware() {
    // Security middleware
    this.app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
          },
        },
        crossOriginEmbedderPolicy: false,
      })
    );

    // CORS configuration
    const corsOptions = {
      origin: process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(",")
        : [
            "http://localhost:3000",
            "http://localhost:8080",
            "http://localhost:4200",
          ],
      credentials: true,
      optionsSuccessStatus: 200,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    };

    this.app.use(cors(corsOptions));

    // Request parsing middleware
    this.app.use(
      express.json({
        limit: "10mb",
        type: "application/json",
      })
    );

    this.app.use(
      express.urlencoded({
        extended: true,
        limit: "10mb",
      })
    );

    // Custom middleware
    this.app.use(sanitizeInput);
    this.app.use(validateContentType);

    // Request logging in development
    if (process.env.NODE_ENV === "development") {
      this.app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
        next();
      });
    }
  }

  /**
   * Setup application routes
   */
  setupRoutes() {
    // Root endpoint
    this.app.get("/", (req, res) => {
      res.json({
        message: "User Management API",
        version: "1.0.0",
        status: "running",
        endpoints: {
          users: "/api/users",
          locations: "/api/locations",
        },
      });
    });

    // API routes
    this.app.use("/api", apiRoutes);

    // 404 handler for undefined routes
    this.app.use(notFoundHandler);
  }

  /**
   * Setup error handling
   */
  setupErrorHandling() {
    // Global error handler (must be last middleware)
    this.app.use(errorHandler);
  }

  /**
   * Start the server
   */
  async start() {
    try {
      // Test database connection
      const isConnected = await db.testConnection();
      if (!isConnected) {
        console.error("Failed to connect to database");
        process.exit(1);
      }

      console.log("Database connection established");

      // Start HTTP server
      this.server = this.app.listen(this.port, () => {
        console.log(`Ok`);
      });

      // Graceful shutdown
      this.setupGracefulShutdown();
    } catch (error) {
      console.error("Failed to start server:", error);
      process.exit(1);
    }
  }

  /**
   * Setup graceful shutdown
   */
  setupGracefulShutdown() {
    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);

      // Stop accepting new requests
      this.server.close(async () => {
        console.log("HTTP server closed");

        try {
          // Close database connections
          await db.close();
          console.log("Database connections closed");

          console.log("Graceful shutdown completed");
          process.exit(0);
        } catch (error) {
          console.error("Error during shutdown:", error);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error(
          "Could not close connections in time, forcefully shutting down"
        );
        process.exit(1);
      }, 10000);
    };

    // Listen for shutdown signals
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // Handle uncaught exceptions
    process.on("uncaughtException", (error) => {
      console.error("Uncaught Exception:", error);
      shutdown("UNCAUGHT_EXCEPTION");
    });

    // Handle unhandled promise rejections
    process.on("unhandledRejection", (reason, promise) => {
      console.error("Unhandled Rejection at:", promise, "reason:", reason);
      shutdown("UNHANDLED_REJECTION");
    });
  }
}

// Create and start the application
const app = new App();
app.start();

module.exports = app;
