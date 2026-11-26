// Verifies live push: lawyer changes status -> client (in the case room) receives it; outsider does not.
// Run:  npm run seed && npm run realtime
process.env.NODE_ENV = "test";
require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const { io: Client } = require("socket.io-client");
const app = require("../src/app");
const { sequelize } = require("../src/models");
const { initSockets } = require("../src/sockets");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await sequelize.authenticate();
  const server = http.createServer(app);
  initSockets(new Server(server));
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const B = `http://localhost:${port}`;

  const login = async (email) => (await (await fetch(`${B}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "password123" }) })).json()).token;
  const [law, cli, neha] = await Promise.all([login("lawyer@firm.com"), login("client@example.com"), login("neha@example.com")]);
  const cases = await (await fetch(`${B}/api/cases`, { headers: { Authorization: `Bearer ${law}` } })).json();
  const caseId = cases.find((c) => c.case_number === "CIV-2026-001").id;

  const connect = (token) => new Promise((res, rej) => { const s = Client(B, { auth: { token } }); s.on("connect", () => res(s)); s.on("connect_error", rej); });
  const clientSock = await connect(cli);
  const outsiderSock = await connect(neha);
  let got = null, leaked = false;
  clientSock.on("status_updated", (d) => { got = d; });
  outsiderSock.on("status_updated", () => { leaked = true; });
  clientSock.emit("join_case", caseId);
  outsiderSock.emit("join_case", caseId); // not their case: server must refuse
  await sleep(300);

  await fetch(`${B}/api/cases/${caseId}/status`, { method: "PATCH", headers: { Authorization: `Bearer ${law}`, "Content-Type": "application/json" }, body: JSON.stringify({ status: "disposed", note: "Judgment delivered" }) });
  await sleep(400);

  const ok1 = got && got.new_status === "disposed" && got.changed_by.name === "Asha Mehta";
  console.log(`${ok1 ? "PASS" : "FAIL"}  client received live status_updated push`, got ? `(${got.old_status} -> ${got.new_status} by ${got.changed_by.name})` : "");
  console.log(`${!leaked ? "PASS" : "FAIL"}  unauthorized user did NOT receive the event`);

  let rejected = false;
  await new Promise((res) => { const s = Client(B, { auth: { token: "garbage" } }); s.on("connect_error", () => { rejected = true; res(); }); setTimeout(res, 1500); });
  console.log(`${rejected ? "PASS" : "FAIL"}  socket with invalid JWT rejected`);

  process.exit(ok1 && !leaked && rejected ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
