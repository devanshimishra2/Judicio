require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const { sequelize } = require("./models");
const { initSockets } = require("./sockets");

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:3000" } });
initSockets(io);

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // use migrations in production
    console.log(`Database ready (${sequelize.getDialect()})`);
    server.listen(PORT, () => console.log(`API + WebSocket server on http://localhost:${PORT}`));
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
})();
