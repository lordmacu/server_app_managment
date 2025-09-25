const { v4: uuidv4 } = require("uuid");

/**
 * Address model - exact replica of Dart Address class
 */
class Address {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.country = data.country || "";
    this.state = data.state || "";
    this.city = data.city || "";
    this.detailedAddress = data.detailedAddress || "";
    this.isPrimary = Boolean(data.isPrimary);
  }

  /**
   * Create Address from map/object (equivalent to fromMap in Dart)
   */
  static fromMap(map) {
    return new Address({
      id: map.id,
      country: map.country,
      state: map.state,
      city: map.city,
      detailedAddress: map.detailedAddress,
      isPrimary: map.isPrimary,
    });
  }

  /**
   * Convert Address to map/object (equivalent to toMap in Dart)
   */
  toMap() {
    return {
      id: this.id,
      country: this.country,
      state: this.state,
      city: this.city,
      detailedAddress: this.detailedAddress,
      isPrimary: this.isPrimary,
    };
  }

  /**
   * Validate address data
   */
  get isValid() {
    return !!(
      this.id &&
      this.country.trim() &&
      this.state.trim() &&
      this.city.trim()
    );
  }

  /**
   * Get display name for address
   */
  get displayName() {
    const parts = [this.city, this.state, this.country];
    return parts.filter((part) => part.trim()).join(", ");
  }

  /**
   * Clone address with new data
   */
  copyWith(updates = {}) {
    return new Address({
      ...this.toMap(),
      ...updates,
    });
  }
}

module.exports = Address;
