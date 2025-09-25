/**
 * Location Controller
 * S - Single Responsibility: Only handles location HTTP requests and responses
 * O - Open/Closed: Can be extended without modifying existing code
 * D - Dependency Inversion: Depends on repository abstraction, not concrete implementation
 */
class LocationController {
  constructor(locationRepository) {
    this.locationRepository = locationRepository;
  }

  /**
   * GET /api/locations/countries
   * Get all countries
   */
  async getCountries(req, res) {
    try {
      const countries = await this.locationRepository.getCountries();
      res.json(countries);
    } catch (error) {
      console.error("Error in getCountries:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/states?country=Colombia
   * Get states by country
   */
  async getStatesByCountry(req, res) {
    try {
      const { country } = req.query;

      if (!country) {
        return res.status(400).json({ error: "Country parameter is required" });
      }

      const states = await this.locationRepository.getStatesByCountry(country);
      res.json(states);
    } catch (error) {
      console.error("Error in getStatesByCountry:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/cities?country=Colombia&state=Antioquia
   * Get cities by country and state
   */
  async getCitiesByState(req, res) {
    try {
      const { country, state } = req.query;

      if (!country || !state) {
        return res.status(400).json({
          error: "Country and state parameters are required",
        });
      }

      const cities = await this.locationRepository.getCitiesByState(
        country,
        state
      );
      res.json(cities);
    } catch (error) {
      console.error("Error in getCitiesByState:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/validate?country=Colombia&state=Antioquia&city=Medellin
   * Validate location combination
   */
  async validateLocation(req, res) {
    try {
      const { country, state, city } = req.query;

      if (!country || !state || !city) {
        return res.status(400).json({
          error: "Country, state, and city parameters are required",
        });
      }

      const isValid = await this.locationRepository.isValidLocation(
        country,
        state,
        city
      );
      res.json({ valid: isValid });
    } catch (error) {
      console.error("Error in validateLocation:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/all
   * Get all location data as country -> states mapping
   */
  async getAllLocationData(req, res) {
    try {
      const locationData = await this.locationRepository.getAllLocationData();
      res.json(locationData);
    } catch (error) {
      console.error("Error in getAllLocationData:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/all-cities?country=Colombia
   * Get all cities by country (across all states)
   */
  async getAllCitiesByCountry(req, res) {
    try {
      const { country } = req.query;

      if (!country) {
        return res.status(400).json({ error: "Country parameter is required" });
      }

      const cities = await this.locationRepository.getAllCitiesByCountry(
        country
      );
      res.json(cities);
    } catch (error) {
      console.error("Error in getAllCitiesByCountry:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/search-cities?q=medellin
   * Search for cities by name
   */
  async searchCities(req, res) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({ error: "Query parameter q is required" });
      }

      const cities = await this.locationRepository.searchCities(q);
      res.json(cities);
    } catch (error) {
      console.error("Error in searchCities:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/suggestions?q=mede
   * Get location suggestions
   */
  async getLocationSuggestions(req, res) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({ error: "Query parameter q is required" });
      }

      const suggestions = await this.locationRepository.getLocationSuggestions(
        q
      );
      res.json(suggestions);
    } catch (error) {
      console.error("Error in getLocationSuggestions:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/country-supported?country=Colombia
   * Check if country is supported
   */
  async isCountrySupported(req, res) {
    try {
      const { country } = req.query;

      if (!country) {
        return res.status(400).json({ error: "Country parameter is required" });
      }

      const isSupported = await this.locationRepository.isCountrySupported(
        country
      );
      res.json({ valid: isSupported });
    } catch (error) {
      console.error("Error in isCountrySupported:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * GET /api/locations/stats
   * Get location statistics
   */
  async getLocationStats(req, res) {
    try {
      const stats = await this.locationRepository.getLocationStats();
      res.json(stats);
    } catch (error) {
      console.error("Error in getLocationStats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/locations/country
   * Add a new country
   * Body: { name: "Argentina", code: "AR" }
   */
  async addCountry(req, res) {
    try {
      const { name, code } = req.body;

      if (!name || name.trim() === "") {
        return res.status(400).json({ error: "Country name is required" });
      }

      const success = await this.locationRepository.addCountry(name, code);

      if (success) {
        res
          .status(201)
          .json({ success: true, message: "Country added successfully" });
      } else {
        res
          .status(409)
          .json({ error: "Country already exists or invalid data" });
      }
    } catch (error) {
      console.error("Error in addCountry:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/locations/state
   * Add a new state
   * Body: { countryName: "Colombia", stateName: "Caldas" }
   */
  async addState(req, res) {
    try {
      const { countryName, stateName } = req.body;

      if (!countryName || countryName.trim() === "") {
        return res.status(400).json({ error: "Country name is required" });
      }

      if (!stateName || stateName.trim() === "") {
        return res.status(400).json({ error: "State name is required" });
      }

      const success = await this.locationRepository.addState(
        countryName,
        stateName
      );

      if (success) {
        res
          .status(201)
          .json({ success: true, message: "State added successfully" });
      } else {
        res.status(409).json({
          error: "State already exists, country not found, or invalid data",
        });
      }
    } catch (error) {
      console.error("Error in addState:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST /api/locations/city
   * Add a new city
   * Body: { countryName: "Colombia", stateName: "Caldas", cityName: "Manizales" }
   */
  async addCity(req, res) {
    try {
      const { countryName, stateName, cityName } = req.body;

      if (!countryName || countryName.trim() === "") {
        return res.status(400).json({ error: "Country name is required" });
      }

      if (!stateName || stateName.trim() === "") {
        return res.status(400).json({ error: "State name is required" });
      }

      if (!cityName || cityName.trim() === "") {
        return res.status(400).json({ error: "City name is required" });
      }

      const success = await this.locationRepository.addCity(
        countryName,
        stateName,
        cityName
      );

      if (success) {
        res
          .status(201)
          .json({ success: true, message: "City added successfully" });
      } else {
        res.status(409).json({
          error:
            "City already exists, state/country not found, or invalid data",
        });
      }
    } catch (error) {
      console.error("Error in addCity:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

module.exports = LocationController;
