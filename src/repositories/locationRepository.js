const { LocationRepositoryContract } = require("../contracts/repositories");
const db = require("../database/config");

/**
 * MySQL implementation of LocationRepository
 */
class LocationRepository extends LocationRepositoryContract {
  /**
   * Get all countries sorted by name ASC
   */
  async getCountries() {
    try {
      const results = await db.query(
        "SELECT name FROM countries ORDER BY name ASC"
      );
      return results.map((row) => row.name);
    } catch (error) {
      console.error("Error getting countries:", error);
      return [];
    }
  }

  /**
   * Get states by country
   */
  async getStatesByCountry(country) {
    if (!country || country.trim() === "") {
      return [];
    }

    try {
      const results = await db.query(
        `
        SELECT s.name
        FROM states s
        INNER JOIN countries c ON s.countryId = c.id
        WHERE c.name = ?
        ORDER BY s.name ASC
      `,
        [country]
      );

      return results.map((row) => row.name);
    } catch (error) {
      console.error("Error getting states by country:", error);
      return [];
    }
  }

  /**
   * Get cities by state and country
   */
  async getCitiesByState(country, state) {
    if (!country || country.trim() === "" || !state || state.trim() === "") {
      return [];
    }

    try {
      const results = await db.query(
        `
        SELECT ci.name
        FROM cities ci
        INNER JOIN states s ON ci.stateId = s.id
        INNER JOIN countries c ON s.countryId = c.id
        WHERE c.name = ? AND s.name = ?
        ORDER BY ci.name ASC
      `,
        [country, state]
      );

      return results.map((row) => row.name);
    } catch (error) {
      console.error("Error getting cities by state:", error);
      return [];
    }
  }

  /**
   * Validate if location combination exists
   */
  async isValidLocation(country, state, city) {
    if (
      !country ||
      country.trim() === "" ||
      !state ||
      state.trim() === "" ||
      !city ||
      city.trim() === ""
    ) {
      return false;
    }

    try {
      const results = await db.query(
        `
        SELECT COUNT(*) as count
        FROM cities ci
        INNER JOIN states s ON ci.stateId = s.id
        INNER JOIN countries c ON s.countryId = c.id
        WHERE c.name = ? AND s.name = ? AND ci.name = ?
      `,
        [country, state, city]
      );

      return results[0].count > 0;
    } catch (error) {
      console.error("Error validating location:", error);
      return false;
    }
  }

  /**
   * Get all location data as country -> states mapping
   */
  async getAllLocationData() {
    try {
      const results = await db.query(`
        SELECT c.name as country, s.name as state
        FROM states s
        INNER JOIN countries c ON s.countryId = c.id
        ORDER BY c.name ASC, s.name ASC
      `);

      const locationData = {};

      for (const row of results) {
        if (!locationData[row.country]) {
          locationData[row.country] = [];
        }
        locationData[row.country].push(row.state);
      }

      return locationData;
    } catch (error) {
      console.error("Error getting all location data:", error);
      return {};
    }
  }

  /**
   * Get all cities for a specific country (across all states)
   */
  async getAllCitiesByCountry(country) {
    if (!country || country.trim() === "") {
      return [];
    }

    try {
      const results = await db.query(
        `
        SELECT DISTINCT ci.name
        FROM cities ci
        INNER JOIN states s ON ci.stateId = s.id
        INNER JOIN countries c ON s.countryId = c.id
        WHERE c.name = ?
        ORDER BY ci.name ASC
      `,
        [country]
      );

      return results.map((row) => row.name);
    } catch (error) {
      console.error("Error getting all cities by country:", error);
      return [];
    }
  }

  /**
   * Search for cities by name across all countries
   */
  async searchCities(cityName) {
    if (!cityName || cityName.trim() === "") {
      return [];
    }

    try {
      const searchTerm = `%${cityName.toLowerCase()}%`;
      const results = await db.query(
        `
        SELECT c.name as country, s.name as state, ci.name as city
        FROM cities ci
        INNER JOIN states s ON ci.stateId = s.id
        INNER JOIN countries c ON s.countryId = c.id
        WHERE LOWER(ci.name) LIKE ?
        ORDER BY ci.name ASC
      `,
        [searchTerm]
      );

      return results.map((row) => ({
        country: row.country,
        state: row.state,
        city: row.city,
      }));
    } catch (error) {
      console.error("Error searching cities:", error);
      return [];
    }
  }

  /**
   * Get location suggestions based on partial input
   */
  async getLocationSuggestions(query) {
    if (!query || query.trim() === "") {
      return [];
    }

    try {
      const searchTerm = `%${query.toLowerCase()}%`;
      const suggestions = [];

      // Search in countries (limit 3)
      const countries = await db.query(
        `
        SELECT name FROM countries 
        WHERE LOWER(name) LIKE ? 
        ORDER BY name ASC 
        LIMIT 3
      `,
        [searchTerm]
      );

      for (const row of countries) {
        suggestions.push(row.name);
      }

      // Search in states (limit 3)
      const states = await db.query(
        `
        SELECT s.name as state, c.name as country
        FROM states s
        INNER JOIN countries c ON s.countryId = c.id
        WHERE LOWER(s.name) LIKE ?
        ORDER BY s.name ASC
        LIMIT 3
      `,
        [searchTerm]
      );

      for (const row of states) {
        suggestions.push(`${row.state}, ${row.country}`);
      }

      // Search in cities (limit 4)
      const cities = await db.query(
        `
        SELECT ci.name as city, s.name as state, c.name as country
        FROM cities ci
        INNER JOIN states s ON ci.stateId = s.id
        INNER JOIN countries c ON s.countryId = c.id
        WHERE LOWER(ci.name) LIKE ?
        ORDER BY ci.name ASC
        LIMIT 4
      `,
        [searchTerm]
      );

      for (const row of cities) {
        suggestions.push(`${row.city}, ${row.state}, ${row.country}`);
      }

      return suggestions.slice(0, 10);
    } catch (error) {
      console.error("Error getting location suggestions:", error);
      return [];
    }
  }

  /**
   * Check if a country is supported
   */
  async isCountrySupported(country) {
    if (!country || country.trim() === "") {
      return false;
    }

    try {
      const results = await db.query(
        "SELECT id FROM countries WHERE name = ? LIMIT 1",
        [country]
      );

      return results.length > 0;
    } catch (error) {
      console.error("Error checking country support:", error);
      return false;
    }
  }

  /**
   * Get location statistics
   */
  async getLocationStats() {
    try {
      const [countriesResult] = await db.query(
        "SELECT COUNT(*) as count FROM countries"
      );
      const [statesResult] = await db.query(
        "SELECT COUNT(*) as count FROM states"
      );
      const [citiesResult] = await db.query(
        "SELECT COUNT(*) as count FROM cities"
      );

      return {
        countries: countriesResult.count || 0,
        states: statesResult.count || 0,
        cities: citiesResult.count || 0,
      };
    } catch (error) {
      console.error("Error getting location stats:", error);
      return {
        countries: 0,
        states: 0,
        cities: 0,
      };
    }
  }

  /**
   * Add a new country
   */
  async addCountry(countryName, countryCode = null) {
    if (!countryName || countryName.trim() === "") {
      return false;
    }

    try {
      await db.query(
        "INSERT IGNORE INTO countries (name, code) VALUES (?, ?)",
        [countryName.trim(), countryCode]
      );
      return true;
    } catch (error) {
      console.error("Error adding country:", error);
      return false;
    }
  }

  /**
   * Add a new state to a country
   */
  async addState(countryName, stateName) {
    if (
      !countryName ||
      countryName.trim() === "" ||
      !stateName ||
      stateName.trim() === ""
    ) {
      return false;
    }

    try {
      // Get country ID
      const countryResults = await db.query(
        "SELECT id FROM countries WHERE name = ? LIMIT 1",
        [countryName]
      );

      if (countryResults.length === 0) {
        return false;
      }

      const countryId = countryResults[0].id;

      await db.query(
        "INSERT IGNORE INTO states (name, countryId) VALUES (?, ?)",
        [stateName.trim(), countryId]
      );

      return true;
    } catch (error) {
      console.error("Error adding state:", error);
      return false;
    }
  }

  /**
   * Add a new city to a state
   */
  async addCity(countryName, stateName, cityName) {
    if (
      !countryName ||
      countryName.trim() === "" ||
      !stateName ||
      stateName.trim() === "" ||
      !cityName ||
      cityName.trim() === ""
    ) {
      return false;
    }

    try {
      // Get state ID
      const stateResults = await db.query(
        `
        SELECT s.id
        FROM states s
        INNER JOIN countries c ON s.countryId = c.id
        WHERE c.name = ? AND s.name = ?
        LIMIT 1
      `,
        [countryName, stateName]
      );

      if (stateResults.length === 0) {
        return false;
      }

      const stateId = stateResults[0].id;

      await db.query(
        "INSERT IGNORE INTO cities (name, stateId) VALUES (?, ?)",
        [cityName.trim(), stateId]
      );

      return true;
    } catch (error) {
      console.error("Error adding city:", error);
      return false;
    }
  }
}

module.exports = LocationRepository;
