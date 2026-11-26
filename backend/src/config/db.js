const { Sequelize } = require("sequelize");
require("dotenv").config();

const common = { logging: false, define: { underscored: true, timestamps: true } };

// SQLite by default so the project runs with zero setup (great for demos).
// Set DB_DIALECT=postgres in .env to use PostgreSQL (see docker-compose.yml).
const sequelize =
  (process.env.DB_DIALECT || "sqlite") === "postgres"
    ? new Sequelize(
        process.env.DB_NAME || "legaltech",
        process.env.DB_USER || "postgres",
        process.env.DB_PASSWORD || "postgres",
        { host: process.env.DB_HOST || "localhost", port: process.env.DB_PORT || 5432, dialect: "postgres", ...common }
      )
    : new Sequelize({ dialect: "sqlite", storage: process.env.SQLITE_PATH || "./legaltech.sqlite", ...common });

module.exports = sequelize;
