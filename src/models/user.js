/**
 * User model - exact replica of Dart User class
 */
class User {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.firstName = data.firstName || "";
    this.lastName = data.lastName || "";
    this.birthDate = data.birthDate ? new Date(data.birthDate) : new Date();
    this.addresses = (data.addresses || []).map((addr) =>
      addr instanceof Address ? addr : Address.fromMap(addr)
    );
  }

  /**
   * Convert User to map/object (equivalent to toMap in Dart)
   */
  toMap() {
    return {
      id: this.id,
      firstName: this.firstName,
      lastName: this.lastName,
      birthDate: this.birthDate.toISOString(),
      addresses: this.addresses.map((addr) => addr.toMap()),
    };
  }

  /**
   * Get user's full name
   */
  get fullName() {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  /**
   * Get user's age
   */
  get age() {
    const today = new Date();
    const birthDate = new Date(this.birthDate);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  }

  /**
   * Get primary address
   */
  get primaryAddress() {
    return (
      this.addresses.find((addr) => addr.isPrimary) || this.addresses[0] || null
    );
  }

  /**
   * Validate user data (equivalent to isValid in Dart)
   */
  get isValid() {
    const hasValidBasicInfo = !!(
      this.id &&
      this.firstName.trim() &&
      this.lastName.trim() &&
      this.birthDate
    );

    const hasValidAddresses =
      this.addresses.length === 0 ||
      this.addresses.every((addr) => addr.isValid);

    return hasValidBasicInfo && hasValidAddresses;
  }

  /**
   * Add address to user
   */
  addAddress(address) {
    if (!(address instanceof Address)) {
      address = Address.fromMap(address);
    }

    // If this is the first address, make it primary
    if (this.addresses.length === 0) {
      address.isPrimary = true;
    }

    // If new address is primary, unset other primary addresses
    if (address.isPrimary) {
      this.addresses.forEach((addr) => {
        addr.isPrimary = false;
      });
    }

    this.addresses.push(address);
  }

  /**
   * Remove address by ID
   */
  removeAddress(addressId) {
    const index = this.addresses.findIndex((addr) => addr.id === addressId);
    if (index !== -1) {
      const wasRemovingPrimary = this.addresses[index].isPrimary;
      this.addresses.splice(index, 1);

      // If we removed the primary address and there are others, make the first one primary
      if (wasRemovingPrimary && this.addresses.length > 0) {
        this.addresses[0].isPrimary = true;
      }
    }
  }

  /**
   * Update address by ID
   */
  updateAddress(addressId, updates) {
    const address = this.addresses.find((addr) => addr.id === addressId);
    if (address) {
      Object.assign(address, updates);

      // Handle primary address logic
      if (updates.isPrimary) {
        this.addresses.forEach((addr) => {
          if (addr.id !== addressId) {
            addr.isPrimary = false;
          }
        });
      }
    }
  }

  /**
   * Clone user with new data
   */
  copyWith(updates = {}) {
    return new User({
      ...this.toMap(),
      ...updates,
    });
  }
}

module.exports = User;
