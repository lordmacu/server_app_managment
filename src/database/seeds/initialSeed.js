const db = require("../config");

/**
 * Initial seed data - exact replica of SQLite data
 * Populates database with the same initial location data
 */
class InitialSeed {
  async run() {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      // Insert countries (same as SQLite)
      const [colombiaResult] = await connection.execute(
        "INSERT IGNORE INTO countries (name, code) VALUES (?, ?)",
        ["Colombia", "CO"]
      );
      const [usaResult] = await connection.execute(
        "INSERT IGNORE INTO countries (name, code) VALUES (?, ?)",
        ["United States", "US"]
      );
      const [mexicoResult] = await connection.execute(
        "INSERT IGNORE INTO countries (name, code) VALUES (?, ?)",
        ["Mexico", "MX"]
      );

      // Get country IDs
      const [countries] = await connection.execute(
        "SELECT id, name FROM countries"
      );
      const countryMap = {};
      countries.forEach((country) => {
        countryMap[country.name] = country.id;
      });

      // Colombia states and cities
      const colombianStates = [
        "Antioquia",
        "Bogota",
        "Valle del Cauca",
        "Atlantico",
        "Santander",
        "Cundinamarca",
        "Norte de Santander",
        "Cordoba",
        "Bolivar",
        "Tolima",
      ];

      const stateMap = {};

      for (const stateName of colombianStates) {
        await connection.execute(
          "INSERT IGNORE INTO states (name, countryId) VALUES (?, ?)",
          [stateName, countryMap["Colombia"]]
        );
      }

      // US states
      const usStates = ["California", "New York", "Texas", "Florida"];
      for (const stateName of usStates) {
        await connection.execute(
          "INSERT IGNORE INTO states (name, countryId) VALUES (?, ?)",
          [stateName, countryMap["United States"]]
        );
      }

      // Mexico states
      const mexicanStates = ["Ciudad de Mexico", "Jalisco", "Nuevo Leon"];
      for (const stateName of mexicanStates) {
        await connection.execute(
          "INSERT IGNORE INTO states (name, countryId) VALUES (?, ?)",
          [stateName, countryMap["Mexico"]]
        );
      }

      // Get all states
      const [states] = await connection.execute(`
        SELECT s.id, s.name, c.name as countryName 
        FROM states s 
        JOIN countries c ON s.countryId = c.id
      `);

      states.forEach((state) => {
        const key = `${state.countryName}-${state.name}`;
        stateMap[key] = state.id;
      });

      // Cities data (exact replica of SQLite data)
      const citiesData = [
        // Antioquia cities
        {
          state: "Colombia-Antioquia",
          cities: [
            "Medellin",
            "Bello",
            "Itagui",
            "Envigado",
            "Apartado",
            "Turbo",
            "Rionegro",
            "Sabaneta",
          ],
        },

        // Bogota cities
        { state: "Colombia-Bogota", cities: ["Bogota"] },

        // Valle del Cauca cities
        {
          state: "Colombia-Valle del Cauca",
          cities: [
            "Cali",
            "Palmira",
            "Buenaventura",
            "Tulua",
            "Cartago",
            "Buga",
            "Jamundi",
          ],
        },

        // Atlantico cities
        {
          state: "Colombia-Atlantico",
          cities: [
            "Barranquilla",
            "Soledad",
            "Malambo",
            "Sabanagrande",
            "Puerto Colombia",
          ],
        },

        // Santander cities
        {
          state: "Colombia-Santander",
          cities: [
            "Bucaramanga",
            "Floridablanca",
            "Giron",
            "Piedecuesta",
            "Barrancabermeja",
          ],
        },

        // Cundinamarca cities
        {
          state: "Colombia-Cundinamarca",
          cities: [
            "Soacha",
            "Facatativa",
            "Zipaquira",
            "Chía",
            "Mosquera",
            "Funza",
            "Madrid",
          ],
        },

        // Norte de Santander cities
        {
          state: "Colombia-Norte de Santander",
          cities: ["Cucuta", "Ocaña", "Pamplona", "Villa del Rosario"],
        },

        // Cordoba cities
        {
          state: "Colombia-Cordoba",
          cities: ["Monteria", "Lorica", "Cerete", "Sahagun"],
        },

        // Bolivar cities
        {
          state: "Colombia-Bolivar",
          cities: ["Cartagena", "Magangue", "Turbaco", "Arjona"],
        },

        // Tolima cities
        {
          state: "Colombia-Tolima",
          cities: ["Ibague", "Espinal", "Melgar", "Honda"],
        },

        // California cities
        {
          state: "United States-California",
          cities: [
            "Los Angeles",
            "San Francisco",
            "San Diego",
            "Sacramento",
            "Oakland",
            "Fresno",
          ],
        },

        // New York cities
        {
          state: "United States-New York",
          cities: [
            "New York City",
            "Buffalo",
            "Rochester",
            "Syracuse",
            "Albany",
          ],
        },

        // Texas cities
        {
          state: "United States-Texas",
          cities: ["Houston", "Dallas", "Austin", "San Antonio", "Fort Worth"],
        },

        // Florida cities
        {
          state: "United States-Florida",
          cities: ["Miami", "Orlando", "Tampa", "Jacksonville", "Tallahassee"],
        },

        // Mexico City
        { state: "Mexico-Ciudad de Mexico", cities: ["Mexico City"] },

        // Jalisco cities
        {
          state: "Mexico-Jalisco",
          cities: ["Guadalajara", "Zapopan", "Tlaquepaque", "Puerto Vallarta"],
        },

        // Nuevo Leon cities
        {
          state: "Mexico-Nuevo Leon",
          cities: [
            "Monterrey",
            "San Nicolas de los Garza",
            "Guadalupe",
            "Apodaca",
          ],
        },
      ];

      // Insert all cities
      for (const stateData of citiesData) {
        const stateId = stateMap[stateData.state];
        if (stateId) {
          for (const cityName of stateData.cities) {
            await connection.execute(
              "INSERT IGNORE INTO cities (name, stateId) VALUES (?, ?)",
              [cityName, stateId]
            );
          }
        }
      }

      await connection.commit();
      console.log("Initial seed data inserted successfully");
    } catch (error) {
      await connection.rollback();
      console.error("Initial seed failed:", error);
      throw error;
    } finally {
      connection.release();
    }
  }

  async clear() {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      await connection.execute("DELETE FROM cities");
      await connection.execute("DELETE FROM states");
      await connection.execute("DELETE FROM countries");
      await connection.execute("DELETE FROM addresses");
      await connection.execute("DELETE FROM users");

      await connection.commit();
      console.log("Seed data cleared successfully");
    } catch (error) {
      await connection.rollback();
      console.error("Seed clear failed:", error);
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = InitialSeed;
