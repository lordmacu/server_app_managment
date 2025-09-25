const LocationController = require("../../../src/controllers/locationController");

describe("LocationController", () => {
  let locationController;
  let mockLocationRepository;
  let req, res;

  beforeEach(() => {
    // Mock del repositorio
    mockLocationRepository = {
      getCountries: jest.fn(),
      getStatesByCountry: jest.fn(),
      getCitiesByState: jest.fn(),
      isValidLocation: jest.fn(),
      getAllLocationData: jest.fn(),
      addCountry: jest.fn(),
      addState: jest.fn(),
      addCity: jest.fn(),
      getLocationStats: jest.fn(),
    };

    locationController = new LocationController(mockLocationRepository);

    // Mock de request y response
    req = {
      query: {},
      body: {},
    };

    res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };
  });

  describe("getCountries", () => {
    test("should return countries successfully", async () => {
      // Arrange
      const mockCountries = ["Colombia", "United States", "Mexico"];
      mockLocationRepository.getCountries.mockResolvedValue(mockCountries);

      // Act
      await locationController.getCountries(req, res);

      // Assert
      expect(mockLocationRepository.getCountries).toHaveBeenCalledTimes(1);
      expect(res.json).toHaveBeenCalledWith(mockCountries);
    });

    test("should handle repository error", async () => {
      // Arrange
      mockLocationRepository.getCountries.mockRejectedValue(
        new Error("Database error")
      );

      // Act
      await locationController.getCountries(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ error: "Internal server error" });
    });
  });

  describe("getStatesByCountry", () => {
    test("should return states for valid country", async () => {
      // Arrange
      req.query.country = "Colombia";
      const mockStates = ["Antioquia", "Bogota", "Valle del Cauca"];
      mockLocationRepository.getStatesByCountry.mockResolvedValue(mockStates);

      // Act
      await locationController.getStatesByCountry(req, res);

      // Assert
      expect(mockLocationRepository.getStatesByCountry).toHaveBeenCalledWith(
        "Colombia"
      );
      expect(res.json).toHaveBeenCalledWith(mockStates);
    });

    test("should return 400 when country parameter is missing", async () => {
      // Arrange
      req.query = {};

      // Act
      await locationController.getStatesByCountry(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: "Country parameter is required",
      });
      expect(mockLocationRepository.getStatesByCountry).not.toHaveBeenCalled();
    });
  });

  describe("getCitiesByState", () => {
    test("should return cities for valid country and state", async () => {
      // Arrange
      req.query = { country: "Colombia", state: "Antioquia" };
      const mockCities = ["Medellin", "Bello", "Itagui"];
      mockLocationRepository.getCitiesByState.mockResolvedValue(mockCities);

      // Act
      await locationController.getCitiesByState(req, res);

      // Assert
      expect(mockLocationRepository.getCitiesByState).toHaveBeenCalledWith(
        "Colombia",
        "Antioquia"
      );
      expect(res.json).toHaveBeenCalledWith(mockCities);
    });

    test("should return 400 when parameters are missing", async () => {
      // Arrange
      req.query = { country: "Colombia" }; // Missing state

      // Act
      await locationController.getCitiesByState(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: "Country and state parameters are required",
      });
    });
  });

  describe("addCountry", () => {
    test("should add country successfully", async () => {
      // Arrange
      req.body = { name: "Argentina", code: "AR" };
      mockLocationRepository.addCountry.mockResolvedValue(true);

      // Act
      await locationController.addCountry(req, res);

      // Assert
      expect(mockLocationRepository.addCountry).toHaveBeenCalledWith(
        "Argentina",
        "AR"
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Country added successfully",
      });
    });

    test("should return 400 when country name is missing", async () => {
      // Arrange
      req.body = {};

      // Act
      await locationController.addCountry(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: "Country name is required",
      });
      expect(mockLocationRepository.addCountry).not.toHaveBeenCalled();
    });

    test("should return 409 when country already exists", async () => {
      // Arrange
      req.body = { name: "Colombia" };
      mockLocationRepository.addCountry.mockResolvedValue(false);

      // Act
      await locationController.addCountry(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        error: "Country already exists or invalid data",
      });
    });
  });

  describe("validateLocation", () => {
    test("should validate location successfully", async () => {
      // Arrange
      req.query = { country: "Colombia", state: "Antioquia", city: "Medellin" };
      mockLocationRepository.isValidLocation.mockResolvedValue(true);

      // Act
      await locationController.validateLocation(req, res);

      // Assert
      expect(mockLocationRepository.isValidLocation).toHaveBeenCalledWith(
        "Colombia",
        "Antioquia",
        "Medellin"
      );
      expect(res.json).toHaveBeenCalledWith({ valid: true });
    });

    test("should return invalid for non-existent location", async () => {
      // Arrange
      req.query = {
        country: "Colombia",
        state: "Antioquia",
        city: "InvalidCity",
      };
      mockLocationRepository.isValidLocation.mockResolvedValue(false);

      // Act
      await locationController.validateLocation(req, res);

      // Assert
      expect(res.json).toHaveBeenCalledWith({ valid: false });
    });
  });

  describe("getLocationStats", () => {
    test("should return location statistics", async () => {
      // Arrange
      const mockStats = { countries: 3, states: 15, cities: 50 };
      mockLocationRepository.getLocationStats.mockResolvedValue(mockStats);

      // Act
      await locationController.getLocationStats(req, res);

      // Assert
      expect(mockLocationRepository.getLocationStats).toHaveBeenCalledTimes(1);
      expect(res.json).toHaveBeenCalledWith(mockStats);
    });
  });
});
