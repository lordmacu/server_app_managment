const fs = require("fs").promises;
const path = require("path");
const db = require("../config");
const InitialSeed = require("../seeds/initialSeed");
require("dotenv").config();

/**
 * Create migration tracking table
 */
const createMigrationTable = async () => {
  const connection = await db.getConnection();

  try {
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log("Migration tracking table ready");
  } catch (error) {
    console.error("Failed to create migration table:", error.message);
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Check if migration was already executed
 */
const isMigrationExecuted = async (migrationName) => {
  const connection = await db.getConnection();

  try {
    const [results] = await connection.execute(
      "SELECT COUNT(*) as count FROM migrations WHERE migration_name = ?",
      [migrationName]
    );

    return results[0].count > 0;
  } catch (error) {
    console.error("Failed to check migration status:", error.message);
    return false;
  } finally {
    connection.release();
  }
};

/**
 * Record migration as executed
 */
const recordMigration = async (migrationName) => {
  const connection = await db.getConnection();

  try {
    await connection.execute(
      "INSERT INTO migrations (migration_name) VALUES (?)",
      [migrationName]
    );
  } catch (error) {
    console.error("Failed to record migration:", error.message);
  } finally {
    connection.release();
  }
};

/**
 * Run initial schema migration
 */
const runSchemaMigration = async () => {
  const migrationName = "001_initial_schema.js";

  if (await isMigrationExecuted(migrationName)) {
    console.log("Schema migration already executed, skipping...");
    return;
  }

  console.log("Running schema migration...");

  try {
    const InitialSchemaMigration = require("./001_initial_schema");
    const migration = new InitialSchemaMigration();

    await migration.up();
    await recordMigration(migrationName);

    console.log("Schema migration completed successfully");
  } catch (error) {
    console.error("Schema migration failed:", error.message);
    throw error;
  }
};

/**
 * Run initial data seeding
 */
const runInitialSeed = async () => {
  const seedName = "initial_seed";

  if (await isMigrationExecuted(seedName)) {
    console.log("Initial seed already executed, skipping...");
    return;
  }

  console.log("Running initial seed...");

  try {
    const seed = new InitialSeed();
    await seed.run();
    await recordMigration(seedName);

    console.log("Initial seed completed successfully");
  } catch (error) {
    console.error("Initial seed failed:", error.message);
    throw error;
  }
};

/**
 * Main migration function
 */
const migrate = async () => {
  console.log("Starting database setup...");

  try {
    // Test database connection
    const isConnected = await db.testConnection();
    if (!isConnected) {
      throw new Error("Cannot connect to database");
    }

    console.log("Database connection established");

    // Create migration tracking table
    await createMigrationTable();

    // Run schema migration
    await runSchemaMigration();

    // Run initial seed
    await runInitialSeed();

    console.log("Database setup completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error.message);
    throw error;
  } finally {
    await db.close();
  }
};

// Run migration if called directly
if (require.main === module) {
  migrate()
    .then(() => {
      console.log("All done!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Setup failed:", error.message);
      process.exit(1);
    });
}

module.exports = { migrate };
