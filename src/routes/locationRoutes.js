const express = require("express");
const { body } = require("express-validator");
const LocationController = require("../controllers/locationController");
const LocationRepository = require("../repositories/locationRepository");
const { validateRequest } = require("../middleware/validation");

/**
 * Location Routes Configuration
 */
class LocationRoutes {
  constructor() {
    this.router = express.Router();
    this.locationRepository = new LocationRepository();
    this.locationController = new LocationController(this.locationRepository);
    this._setupRoutes();
  }

  /**
   * Configure all location routes
   */
  _setupRoutes() {
    // GET routes - Location queries
    this.router.get("/countries", this._bindController("getCountries"));

    this.router.get("/states", this._bindController("getStatesByCountry"));

    this.router.get("/cities", this._bindController("getCitiesByState"));

    this.router.get("/validate", this._bindController("validateLocation"));

    this.router.get("/all", this._bindController("getAllLocationData"));

    this.router.get(
      "/all-cities",
      this._bindController("getAllCitiesByCountry")
    );

    this.router.get("/search-cities", this._bindController("searchCities"));

    this.router.get(
      "/suggestions",
      this._bindController("getLocationSuggestions")
    );

    this.router.get(
      "/country-supported",
      this._bindController("isCountrySupported")
    );

    this.router.get("/stats", this._bindController("getLocationStats"));

    // POST routes - Location modifications
    this.router.post(
      "/country",
      [
        body("name")
          .notEmpty()
          .withMessage("Country name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("Country name must be between 2 and 255 characters"),
        body("code")
          .optional()
          .trim()
          .isLength({ max: 10 })
          .withMessage("Country code must be 10 characters or less"),
      ],
      validateRequest,
      this._bindController("addCountry")
    );

    this.router.post(
      "/state",
      [
        body("countryName")
          .notEmpty()
          .withMessage("Country name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("Country name must be between 2 and 255 characters"),
        body("stateName")
          .notEmpty()
          .withMessage("State name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("State name must be between 2 and 255 characters"),
      ],
      validateRequest,
      this._bindController("addState")
    );

    this.router.post(
      "/city",
      [
        body("countryName")
          .notEmpty()
          .withMessage("Country name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("Country name must be between 2 and 255 characters"),
        body("stateName")
          .notEmpty()
          .withMessage("State name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("State name must be between 2 and 255 characters"),
        body("cityName")
          .notEmpty()
          .withMessage("City name is required")
          .trim()
          .isLength({ min: 2, max: 255 })
          .withMessage("City name must be between 2 and 255 characters"),
      ],
      validateRequest,
      this._bindController("addCity")
    );
  }

  /**
   * Bind controller methods to maintain proper 'this' context
   * This ensures the controller methods can access their repository
   */
  _bindController(methodName) {
    return (req, res, next) => {
      try {
        this.locationController[methodName](req, res, next);
      } catch (error) {
        next(error);
      }
    };
  }

  /**
   * Get the configured router
   */
  getRouter() {
    return this.router;
  }
}

module.exports = new LocationRoutes().getRouter();
