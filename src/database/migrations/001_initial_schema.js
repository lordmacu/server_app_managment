const db = require('../config');

/**
 * Initial database schema migration
 * Replicates the exact SQLite structure with MySQL equivalents
 */
class InitialSchemaMigration {
  
  async up() {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Create countries table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS countries (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL UNIQUE,
          code VARCHAR(10) DEFAULT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Create states table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS states (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          countryId INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (countryId) REFERENCES countries (id) ON DELETE CASCADE,
          UNIQUE KEY unique_state_per_country (name, countryId)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Create cities table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS cities (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          stateId INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (stateId) REFERENCES states (id) ON DELETE CASCADE,
          UNIQUE KEY unique_city_per_state (name, stateId)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Create users table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(36) PRIMARY KEY,
          firstName VARCHAR(255) NOT NULL,
          lastName VARCHAR(255) NOT NULL,
          birthDate DATE NOT NULL,
          addresses JSON NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Create addresses table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS addresses (
          id VARCHAR(36) PRIMARY KEY,
          userId VARCHAR(36) NOT NULL,
          country VARCHAR(255) NOT NULL,
          state VARCHAR(255) NOT NULL,
          city VARCHAR(255) NOT NULL,
          detailedAddress TEXT,
          isPrimary BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Create indexes WITHOUT IF NOT EXISTS - MySQL doesn't support it
      const indexes = [
        { table: 'countries', name: 'idx_countries_name', column: 'name' },
        { table: 'states', name: 'idx_states_country', column: 'countryId' },
        { table: 'states', name: 'idx_states_name', column: 'name' },
        { table: 'cities', name: 'idx_cities_state', column: 'stateId' },
        { table: 'cities', name: 'idx_cities_name', column: 'name' },
        { table: 'users', name: 'idx_users_firstName', column: 'firstName' },
        { table: 'users', name: 'idx_users_lastName', column: 'lastName' },
        { table: 'addresses', name: 'idx_addresses_userId', column: 'userId' }
      ];

      for (const index of indexes) {
        try {
          const query = `CREATE INDEX ${index.name} ON ${index.table} (${index.column})`;
          await connection.execute(query);
          console.log(`Created index: ${index.name}`);
        } catch (error) {
          if (error.code === 'ER_DUP_KEYNAME') {
            console.log(`Index ${index.name} already exists, skipping...`);
          } else {
            console.warn(`Warning: Could not create index ${index.name}:`, error.message);
          }
        }
      }

      await connection.commit();
      console.log('Initial schema migration completed successfully');
      
    } catch (error) {
      await connection.rollback();
      console.error('Initial schema migration failed:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  async down() {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Drop tables in reverse order due to foreign key constraints
      await connection.execute('DROP TABLE IF EXISTS addresses');
      await connection.execute('DROP TABLE IF EXISTS users');
      await connection.execute('DROP TABLE IF EXISTS cities');
      await connection.execute('DROP TABLE IF EXISTS states');
      await connection.execute('DROP TABLE IF EXISTS countries');

      await connection.commit();
      console.log('Initial schema rollback completed successfully');
      
    } catch (error) {
      await connection.rollback();
      console.error('Initial schema rollback failed:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = InitialSchemaMigration;