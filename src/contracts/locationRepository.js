/**
 * Location Repository Contract
 * Defines all location-related operations that must be implemented
 */
class LocationRepositoryContract {
  async getCountries() {
    throw new Error("Method getCountries must be implemented");
  }

  async getStatesByCountry(country) {
    throw new Error("Method getStatesByCountry must be implemented");
  }

  async getCitiesByState(country, state) {
    throw new Error("Method getCitiesByState must be implemented");
  }

  async isValidLocation(country, state, city) {
    throw new Error("Method isValidLocation must be implemented");
  }

  async getAllLocationData() {
    throw new Error("Method getAllLocationData must be implemented");
  }

  async getAllCitiesByCountry(country) {
    throw new Error("Method getAllCitiesByCountry must be implemented");
  }

  async searchCities(cityName) {
    throw new Error("Method searchCities must be implemented");
  }

  async getLocationSuggestions(query) {
    throw new Error("Method getLocationSuggestions must be implemented");
  }

  async isCountrySupported(country) {
    throw new Error("Method isCountrySupported must be implemented");
  }

  async getLocationStats() {
    throw new Error("Method getLocationStats must be implemented");
  }

  async addCountry(countryName, countryCode) {
    throw new Error("Method addCountry must be implemented");
  }

  async addState(countryName, stateName) {
    throw new Error("Method addState must be implemented");
  }

  async addCity(countryName, stateName, cityName) {
    throw new Error("Method addCity must be implemented");
  }
}

module.exports = LocationRepositoryContract;
