const mysql = require("mysql2/promise");
require("dotenv").config();

class DatabaseConfig {
  constructor() {
    this.config = {
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "user_management",
      port: process.env.DB_PORT || 3306,
      charset: "utf8mb4",
      acquireTimeout: 60000,
      timeout: 60000,
      reconnect: true,
      connectionLimit: 10,
      queueLimit: 0,
    };

    this.pool = null;
  }

  /**
   * Create and return connection pool
   */
  async getPool() {
    if (!this.pool) {
      this.pool = mysql.createPool(this.config);
    }
    return this.pool;
  }

  /**
   * Get a single connection from the pool
   */
  async getConnection() {
    const pool = await this.getPool();
    return pool.getConnection();
  }

  /**
   * Execute query with automatic connection management
   */
  async execute(query, params = []) {
    const pool = await this.getPool();
    try {
      const [results] = await pool.execute(query, params);
      return results;
    } catch (error) {
      console.error("Database query error:", error);
      throw error;
    }
  }

  /**
   * Execute query with results (for SELECT operations)
   */
  async query(query, params = []) {
    return this.execute(query, params);
  }

  /**
   * Begin transaction
   */
  async beginTransaction() {
    const connection = await this.getConnection();
    await connection.beginTransaction();
    return connection;
  }

  /**
   * Close all connections
   */
  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  /**
   * Test database connection
   */
  async testConnection() {
    try {
      const connection = await this.getConnection();
      await connection.ping();
      connection.release();
      return true;
    } catch (error) {
      console.error("Database connection test failed:", error);
      return false;
    }
  }
}

module.exports = new DatabaseConfig();
