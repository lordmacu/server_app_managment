const { UserRepositoryContract } = require("../contracts/repositories");
const { User, Address } = require("../models");
const db = require("../database/config");

/**
 * MySQL implementation of UserRepository
 */
class UserRepository extends UserRepositoryContract {
  /**
   * Get user by ID with all addresses
   */
  async getUserById(id) {
    if (!id || id.trim() === "") {
      return null;
    }

    try {
      // Get user data
      const userResults = await db.query(
        "SELECT * FROM users WHERE id = ? LIMIT 1",
        [id]
      );

      if (userResults.length === 0) {
        return null;
      }

      const userMap = userResults[0];

      // Get addresses for this user
      const addressResults = await db.query(
        "SELECT * FROM addresses WHERE userId = ?",
        [id]
      );

      // Convert address results to Address objects
      const addresses = addressResults.map((addrMap) =>
        Address.fromMap({
          id: addrMap.id,
          country: addrMap.country,
          state: addrMap.state,
          city: addrMap.city,
          detailedAddress: addrMap.detailedAddress,
          isPrimary: Boolean(addrMap.isPrimary),
        })
      );

      // Create user with addresses
      return User.fromMap({
        id: userMap.id,
        firstName: userMap.firstName,
        lastName: userMap.lastName,
        birthDate: userMap.birthDate,
        addresses: addresses.map((addr) => addr.toMap()),
      });
    } catch (error) {
      console.error("Error getting user by ID:", error);
      return null;
    }
  }

  /**
   * Get all users with their addresses
   */
  async getAllUsers() {
    try {
      const userResults = await db.query("SELECT * FROM users");
      const users = [];

      for (const userMap of userResults) {
        // Get addresses for this user
        const addressResults = await db.query(
          "SELECT * FROM addresses WHERE userId = ?",
          [userMap.id]
        );

        // Convert address results to Address objects
        const addresses = addressResults.map((addrMap) =>
          Address.fromMap({
            id: addrMap.id,
            country: addrMap.country,
            state: addrMap.state,
            city: addrMap.city,
            detailedAddress: addrMap.detailedAddress,
            isPrimary: Boolean(addrMap.isPrimary),
          })
        );

        const user = new User({
          id: userMap.id,
          firstName: userMap.firstName,
          lastName: userMap.lastName,
          birthDate: userMap.birthDate,
          addresses: addresses.map((addr) => addr.toMap()),
        });

        users.push(user);
      }

      return users;
    } catch (error) {
      console.error("Error getting all users:", error);
      return [];
    }
  }

  /**
   * Save new user with addresses
   */
  async saveUser(user) {
    if (!user.isValid) {
      throw new Error("Invalid user data");
    }

    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Insert user
      await connection.execute(
        `INSERT INTO users (id, firstName, lastName, birthDate, addresses) 
         VALUES (?, ?, ?, ?, ?)`,
        [
          user.id,
          user.firstName,
          user.lastName,
          user.birthDate.toISOString().split("T")[0], // Convert to DATE format
          JSON.stringify(user.addresses.map((addr) => addr.toMap())),
        ]
      );

      // Insert addresses
      for (const address of user.addresses) {
        await connection.execute(
          `INSERT INTO addresses (id, userId, country, state, city, detailedAddress, isPrimary) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            address.id,
            user.id,
            address.country,
            address.state,
            address.city,
            address.detailedAddress,
            address.isPrimary,
          ]
        );
      }

      await connection.commit();
      return user.id;
    } catch (error) {
      await connection.rollback();
      console.error("Error saving user:", error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update existing user
   */
  async updateUser(user) {
    if (!user.isValid) {
      throw new Error("Invalid user data");
    }

    // Check if user exists
    const exists = await this.userExists(user.id);
    if (!exists) {
      return false;
    }

    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Update user
      await connection.execute(
        `UPDATE users 
         SET firstName = ?, lastName = ?, birthDate = ?, addresses = ?
         WHERE id = ?`,
        [
          user.firstName,
          user.lastName,
          user.birthDate.toISOString().split("T")[0],
          JSON.stringify(user.addresses.map((addr) => addr.toMap())),
          user.id,
        ]
      );

      // Delete old addresses
      await connection.execute("DELETE FROM addresses WHERE userId = ?", [
        user.id,
      ]);

      // Insert new addresses
      for (const address of user.addresses) {
        await connection.execute(
          `INSERT INTO addresses (id, userId, country, state, city, detailedAddress, isPrimary) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            address.id,
            user.id,
            address.country,
            address.state,
            address.city,
            address.detailedAddress,
            address.isPrimary,
          ]
        );
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      console.error("Error updating user:", error);
      return false;
    } finally {
      connection.release();
    }
  }

  /**
   * Delete user by ID (addresses will be deleted automatically due to CASCADE)
   */
  async deleteUser(id) {
    if (!id || id.trim() === "") {
      return false;
    }

    try {
      const results = await db.query("DELETE FROM users WHERE id = ?", [id]);

      return results.affectedRows > 0;
    } catch (error) {
      console.error("Error deleting user:", error);
      return false;
    }
  }

  /**
   * Check if user exists
   */
  async userExists(id) {
    if (!id || id.trim() === "") {
      return false;
    }

    try {
      const results = await db.query(
        "SELECT id FROM users WHERE id = ? LIMIT 1",
        [id]
      );

      return results.length > 0;
    } catch (error) {
      console.error("Error checking user existence:", error);
      return false;
    }
  }

  /**
   * Search users by name
   */
  async searchUsersByName(name) {
    if (!name || name.trim() === "") {
      return [];
    }

    try {
      const searchTerm = `%${name.toLowerCase()}%`;
      const userResults = await db.query(
        `SELECT * FROM users 
         WHERE LOWER(firstName) LIKE ? OR LOWER(lastName) LIKE ?`,
        [searchTerm, searchTerm]
      );

      const users = [];

      for (const userMap of userResults) {
        // Get addresses for this user
        const addressResults = await db.query(
          "SELECT * FROM addresses WHERE userId = ?",
          [userMap.id]
        );

        // Convert address results to Address objects
        const addresses = addressResults.map((addrMap) =>
          Address.fromMap({
            id: addrMap.id,
            country: addrMap.country,
            state: addrMap.state,
            city: addrMap.city,
            detailedAddress: addrMap.detailedAddress,
            isPrimary: Boolean(addrMap.isPrimary),
          })
        );

        const user = User.fromMap({
          id: userMap.id,
          firstName: userMap.firstName,
          lastName: userMap.lastName,
          birthDate: userMap.birthDate,
          addresses: addresses.map((addr) => addr.toMap()),
        });

        users.push(user);
      }

      return users;
    } catch (error) {
      console.error("Error searching users by name:", error);
      return [];
    }
  }

  /**
   * Clear all users (useful for testing)
   */
  async clearAllUsers() {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      await connection.execute("DELETE FROM addresses");
      await connection.execute("DELETE FROM users");

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      console.error("Error clearing all users:", error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Get total user count
   */
  async getUserCount() {
    try {
      const [result] = await db.query("SELECT COUNT(*) as count FROM users");
      return result.count || 0;
    } catch (error) {
      console.error("Error getting user count:", error);
      return 0;
    }
  }

  /**
   * Get users with specific criteria
   */
  async getUsersWithCriteria({ minAge, maxAge, hasAddresses }) {
    try {
      let whereClause = "";
      const whereArgs = [];

      // Handle age criteria
      if (minAge !== null && minAge !== undefined) {
        const now = new Date();
        const maxBirthDate = new Date(
          now.getFullYear() - minAge,
          now.getMonth(),
          now.getDate()
        );
        whereClause += "birthDate <= ?";
        whereArgs.push(maxBirthDate.toISOString().split("T")[0]);
      }

      if (maxAge !== null && maxAge !== undefined) {
        const now = new Date();
        const minBirthDate = new Date(
          now.getFullYear() - maxAge - 1,
          now.getMonth(),
          now.getDate()
        );
        if (whereClause) whereClause += " AND ";
        whereClause += "birthDate > ?";
        whereArgs.push(minBirthDate.toISOString().split("T")[0]);
      }

      const query = whereClause
        ? `SELECT * FROM users WHERE ${whereClause}`
        : "SELECT * FROM users";
      const userResults = await db.query(query, whereArgs);

      const users = [];

      for (const userMap of userResults) {
        const user = await this.getUserById(userMap.id);
        if (user) {
          // Apply hasAddresses filter
          if (hasAddresses !== null && hasAddresses !== undefined) {
            const userHasAddresses = user.addresses.length > 0;
            if (userHasAddresses !== hasAddresses) {
              continue;
            }
          }
          users.push(user);
        }
      }

      return users;
    } catch (error) {
      console.error("Error getting users with criteria:", error);
      return [];
    }
  }
}

module.exports = UserRepository;
