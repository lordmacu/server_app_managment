const { User, Address } = require("../models");

/**
 * User Controller
 * S - Single Responsibility: Only handles user HTTP requests and responses
 * O - Open/Closed: Can be extended without modifying existing code
 * D - Dependency Inversion: Depends on repository abstraction, not concrete implementation
 */
class UserController {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  /**
   * GET /api/users/:id
   * Get user by ID
   */
  async getUserById(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const user = await this.userRepository.getUserById(id);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(this._userToJson(user));
    } catch (error) {
      console.error("Error in getUserById:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/users
   * Get all users
   */
  async getAllUsers(req, res) {
    try {
      const users = await this.userRepository.getAllUsers();
      const usersJson = users.map((user) => this._userToJson(user));
      res.json(usersJson);
    } catch (error) {
      console.error("Error in getAllUsers:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/users
   * Create new user
   * Body: { firstName, lastName, birthDate, addresses: [...] }
   */
  async createUser(req, res) {
    try {
      const userData = req.body;

      if (!userData.firstName || !userData.lastName || !userData.birthDate) {
        return res.status(400).json({
          error: "First name, last name, and birth date are required",
        });
      }

      // Create user from request data
      const user = this._userFromJson(userData);

      if (!user.isValid) {
        return res.status(400).json({ error: "Invalid user data" });
      }

      const userId = await this.userRepository.saveUser(user);
      res
        .status(201)
        .json({ id: userId, message: "User created successfully" });
    } catch (error) {
      console.error("Error in createUser:", error);
      if (error.message === "Invalid user data") {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  }

  /**
   * PUT /api/users/:id
   * Update existing user
   * Body: { firstName, lastName, birthDate, addresses: [...] }
   */
  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const userData = req.body;

      if (!id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      if (!userData.firstName || !userData.lastName || !userData.birthDate) {
        return res.status(400).json({
          error: "First name, last name, and birth date are required",
        });
      }

      // Create user from request data with the provided ID
      userData.id = id;
      const user = this._userFromJson(userData);

      if (!user.isValid) {
        return res.status(400).json({ error: "Invalid user data" });
      }

      const success = await this.userRepository.updateUser(user);

      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ success: true, message: "User updated successfully" });
    } catch (error) {
      console.error("Error in updateUser:", error);
      if (error.message === "Invalid user data") {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  }

  /**
   * DELETE /api/users/:id
   * Delete user by ID
   */
  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const success = await this.userRepository.deleteUser(id);

      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ success: true, message: "User deleted successfully" });
    } catch (error) {
      console.error("Error in deleteUser:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/users/:id/exists
   * Check if user exists
   */
  async userExists(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const exists = await this.userRepository.userExists(id);
      res.json({ exists });
    } catch (error) {
      console.error("Error in userExists:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/users/search?name=john
   * Search users by name
   */
  async searchUsersByName(req, res) {
    try {
      const { name } = req.query;

      if (!name) {
        return res.status(400).json({ error: "Name parameter is required" });
      }

      const users = await this.userRepository.searchUsersByName(name);
      const usersJson = users.map((user) => this._userToJson(user));
      res.json(usersJson);
    } catch (error) {
      console.error("Error in searchUsersByName:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * DELETE /api/users/all
   * Clear all users (useful for testing)
   */
  async clearAllUsers(req, res) {
    try {
      await this.userRepository.clearAllUsers();
      res.json({ success: true, message: "All users cleared successfully" });
    } catch (error) {
      console.error("Error in clearAllUsers:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/users/count
   * Get total user count
   */
  async getUserCount(req, res) {
    try {
      const count = await this.userRepository.getUserCount();
      res.json({ count });
    } catch (error) {
      console.error("Error in getUserCount:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/users/criteria?minAge=18&maxAge=65&hasAddresses=true
   * Get users with specific criteria
   */
  async getUsersWithCriteria(req, res) {
    try {
      const { minAge, maxAge, hasAddresses } = req.query;

      const criteria = {};

      if (minAge !== undefined) {
        const age = parseInt(minAge);
        if (isNaN(age) || age < 0) {
          return res
            .status(400)
            .json({ error: "minAge must be a valid non-negative number" });
        }
        criteria.minAge = age;
      }

      if (maxAge !== undefined) {
        const age = parseInt(maxAge);
        if (isNaN(age) || age < 0) {
          return res
            .status(400)
            .json({ error: "maxAge must be a valid non-negative number" });
        }
        criteria.maxAge = age;
      }

      if (hasAddresses !== undefined) {
        if (hasAddresses === "true") {
          criteria.hasAddresses = true;
        } else if (hasAddresses === "false") {
          criteria.hasAddresses = false;
        } else {
          return res
            .status(400)
            .json({ error: "hasAddresses must be true or false" });
        }
      }

      const users = await this.userRepository.getUsersWithCriteria(criteria);
      const usersJson = users.map((user) => this._userToJson(user));
      res.json(usersJson);
    } catch (error) {
      console.error("Error in getUsersWithCriteria:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Convert User model to JSON (equivalent to _userToJson in Dart)
   */
  _userToJson(user) {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      birthDate: user.birthDate.toISOString(),
      addresses: user.addresses.map((address) => ({
        id: address.id,
        country: address.country,
        state: address.state,
        city: address.city,
        detailedAddress: address.detailedAddress,
        isPrimary: address.isPrimary,
      })),
    };
  }

  /**
   * Create User model from JSON (equivalent to _userFromJson in Dart)
   */
  _userFromJson(json) {
    if (!json) return null;

    const addresses = (json.addresses || []).map((addr) =>
      Address.fromMap({
        id: addr.id,
        country: addr.country,
        state: addr.state,
        city: addr.city,
        detailedAddress: addr.detailedAddress,
        isPrimary: addr.isPrimary === true,
      })
    );

    // Usar constructor directamente en lugar de User.fromMap
    return new User({
      id: json.id,
      firstName: json.firstName,
      lastName: json.lastName,
      birthDate: json.birthDate,
      addresses: addresses.map((addr) => addr.toMap()),
    });
  }
}

module.exports = UserController;
