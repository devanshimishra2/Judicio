const jwt = require("jsonwebtoken");
const { Case } = require("../models");

let ioInstance = null;

function initSockets(io) {
  ioInstance = io;

  // Authenticate every socket connection with the same JWT used by the REST API
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error("No token"));
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    // A user may only subscribe to rooms for cases they are allowed to see
    socket.on("join_case", async (caseId) => {
      try {
        const c = await Case.findByPk(caseId);
        if (!c) return;
        const { id, role } = socket.user;
        const ok = role === "admin" || role === "partner" || c.client_id === id || c.lead_lawyer_id === id;
        if (ok) socket.join(`case:${caseId}`);
      } catch (e) { /* ignore */ }
    });
    socket.on("leave_case", (caseId) => socket.leave(`case:${caseId}`));
  });
}

// Used by REST controllers to push live updates to everyone viewing a case
function emitCaseUpdate(caseId, event, data) {
  if (ioInstance) ioInstance.to(`case:${caseId}`).emit(event, data);
}

module.exports = { initSockets, emitCaseUpdate };
