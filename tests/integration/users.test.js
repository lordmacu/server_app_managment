const request = require("supertest");
const app = require("../../src/app");

describe("Users API Integration Tests", () => {
  let server;
  let createdUserId;

  beforeAll(async () => {
    server = app.app.listen(0);
  });

  afterAll(async () => {
    if (server) {
      server.close();
    }
  });

  describe("POST /api/users", () => {
    test("should create a new user successfully", async () => {
      const userData = {
        firstName: "Juan",
        lastName: "Pérez",
        birthDate: "1990-05-15T00:00:00.000Z",
        addresses: [
          {
            country: "Colombia",
            state: "Antioquia",
            city: "Medellin",
            detailedAddress: "Calle 50 #25-30",
            isPrimary: true,
          },
        ],
      };

      const response = await request(app.app)
        .post("/api/users")
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("message");
      expect(response.body.message).toBe("User created successfully");

      // Save ID for other tests
      createdUserId = response.body.id;
    });

    test("should return 400 for invalid user data", async () => {
      const invalidUserData = {
        firstName: "", // Empty first name
        lastName: "Pérez",
        birthDate: "1990-05-15T00:00:00.000Z",
      };

      const response = await request(app.app)
        .post("/api/users")
        .send(invalidUserData)
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for missing required fields", async () => {
      const incompleteUserData = {
        firstName: "Juan",
        // Missing lastName and birthDate
      };

      const response = await request(app.app)
        .post("/api/users")
        .send(incompleteUserData)
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/users", () => {
    test("should return list of all users", async () => {
      const response = await request(app.app).get("/api/users").expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      // Check user structure
      const user = response.body[0];
      expect(user).toHaveProperty("id");
      expect(user).toHaveProperty("firstName");
      expect(user).toHaveProperty("lastName");
      expect(user).toHaveProperty("birthDate");
      expect(user).toHaveProperty("addresses");
      expect(Array.isArray(user.addresses)).toBe(true);
    });
  });

  describe("GET /api/users/:id", () => {
    test("should return user by ID", async () => {
      if (!createdUserId) {
        // Create a user first if we don't have one
        const userData = {
          firstName: "Test",
          lastName: "User",
          birthDate: "1985-01-01T00:00:00.000Z",
          addresses: [],
        };

        const createResponse = await request(app.app)
          .post("/api/users")
          .send(userData);

        createdUserId = createResponse.body.id;
      }

      const response = await request(app.app)
        .get(`/api/users/${createdUserId}`)
        .expect(200);

      expect(response.body).toHaveProperty("id", createdUserId);
      expect(response.body).toHaveProperty("firstName");
      expect(response.body).toHaveProperty("lastName");
      expect(response.body).toHaveProperty("addresses");
    });

    test("should return 404 for non-existent user", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";

      const response = await request(app.app)
        .get(`/api/users/${fakeId}`)
        .expect(404);

      expect(response.body).toHaveProperty("error");
      expect(response.body.error).toBe("User not found");
    });
  });

  describe("GET /api/users/count", () => {
    test("should return user count", async () => {
      const response = await request(app.app)
        .get("/api/users/count")
        .expect(200);

      expect(response.body).toHaveProperty("count");
      expect(typeof response.body.count).toBe("number");
      expect(response.body.count).toBeGreaterThanOrEqual(0);
    });
  });

  describe("GET /api/users/search", () => {
    test("should search users by name", async () => {
      const response = await request(app.app)
        .get("/api/users/search")
        .query({ name: "Juan" })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      // Each result should contain the search term
      response.body.forEach((user) => {
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        expect(fullName).toContain("juan");
      });
    });

    test("should return 400 when name parameter is missing", async () => {
      const response = await request(app.app)
        .get("/api/users/search")
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    test("should return empty array for non-matching search", async () => {
      const response = await request(app.app)
        .get("/api/users/search")
        .query({ name: "NonExistentName12345" })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });
  });

  describe("PUT /api/users/:id", () => {
    test("should update user successfully", async () => {
      if (!createdUserId) return; // Skip if no user created

      const updatedUserData = {
        firstName: "Juan Carlos",
        lastName: "Pérez Updated",
        birthDate: "1990-05-15T00:00:00.000Z",
        addresses: [
          {
            country: "Colombia",
            state: "Antioquia",
            city: "Bello",
            detailedAddress: "Carrera 70 #45-20",
            isPrimary: true,
          },
        ],
      };

      const response = await request(app.app)
        .put(`/api/users/${createdUserId}`)
        .send(updatedUserData)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");

      // Verify the update
      const getResponse = await request(app.app)
        .get(`/api/users/${createdUserId}`)
        .expect(200);

      expect(getResponse.body.firstName).toBe("Juan Carlos");
      expect(getResponse.body.lastName).toBe("Pérez Updated");
    });
  });

  describe("DELETE /api/users/:id", () => {
    test("should delete user successfully", async () => {
      if (!createdUserId) return; // Skip if no user created

      const response = await request(app.app)
        .delete(`/api/users/${createdUserId}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");

      // Verify user is deleted
      await request(app.app).get(`/api/users/${createdUserId}`).expect(404);
    });

    test("should return 404 when trying to delete non-existent user", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";

      const response = await request(app.app)
        .delete(`/api/users/${fakeId}`)
        .expect(404);

      expect(response.body).toHaveProperty("error");
    });
  });
});
