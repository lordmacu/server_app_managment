/**
 * User Repository Contract
 * Defines all user-related operations that must be implemented
 */
class UserRepositoryContract {
  async getUserById(id) {
    throw new Error("Method getUserById must be implemented");
  }

  async getAllUsers() {
    throw new Error("Method getAllUsers must be implemented");
  }

  async saveUser(user) {
    throw new Error("Method saveUser must be implemented");
  }

  async updateUser(user) {
    throw new Error("Method updateUser must be implemented");
  }

  async deleteUser(id) {
    throw new Error("Method deleteUser must be implemented");
  }

  async userExists(id) {
    throw new Error("Method userExists must be implemented");
  }

  async searchUsersByName(name) {
    throw new Error("Method searchUsersByName must be implemented");
  }

  async clearAllUsers() {
    throw new Error("Method clearAllUsers must be implemented");
  }

  async getUserCount() {
    throw new Error("Method getUserCount must be implemented");
  }

  async getUsersWithCriteria(criteria) {
    throw new Error("Method getUsersWithCriteria must be implemented");
  }
}

module.exports = {
  LocationRepositoryContract,
};
