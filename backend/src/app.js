const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimitWindow = new Map();
require("dotenv").config();

const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(express.json());
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// Minimal brute-force protection on auth endpoints (10 attempts / minute / IP)
app.use("/api/auth/login", (req, res, next) => {
  const now = Date.now();
  const hits = (rateLimitWindow.get(req.ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 10) return res.status(429).json({ error: "Too many attempts, try again in a minute" });
  hits.push(now);
  rateLimitWindow.set(req.ip, hits);
  next();
});

app.get("/health", (req, res) => res.json({ status: "ok", time: new Date() }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/cases", require("./routes/caseRoutes"));
app.use("/api/hearings", require("./routes/hearingRoutes"));
app.use("/api/documents", require("./routes/documentRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
