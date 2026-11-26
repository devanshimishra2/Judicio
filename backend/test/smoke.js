process.env.NODE_ENV = "test";
// Smoke test: boots the API in-process and checks auth, RBAC, audit log, docs and messages.
// Run:  npm run seed && npm run smoke
require("dotenv").config();
const fs = require("fs");
const os = require("os");
const path = require("path");
const app = require("../src/app");
const { sequelize } = require("../src/models");

let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { (ok ? pass++ : fail++); console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`); };

(async () => {
  await sequelize.authenticate();
  const server = app.listen(0);
  const B = `http://localhost:${server.address().port}/api`;
  const call = async (method, url, token, body, form) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    const r = await fetch(B + url, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
    let data = null; try { data = await r.json(); } catch (e) { /* no body */ }
    return { status: r.status, data };
  };
  const login = async (email, password = "password123") => (await call("POST", "/auth/login", null, { email, password }));

  const bad = await login("lawyer@firm.com", "wrongpass");
  check("login with wrong password rejected", bad.status === 401);
  check("protected route without token rejected", (await call("GET", "/cases")).status === 401);

  const law = (await login("lawyer@firm.com")).data.token;
  const cli = (await login("client@example.com")).data.token;
  const neha = (await login("neha@example.com")).data.token;

  const lawCases = (await call("GET", "/cases", law)).data;
  const cliCases = (await call("GET", "/cases", cli)).data;
  check("lawyer sees only own cases", lawCases.length === 2, `(${lawCases.length})`);
  check("client sees only own cases", cliCases.length === 2 && cliCases.every((c) => c.client.email === "client@example.com"));

  const caseId = lawCases.find((c) => c.case_number === "CIV-2026-001").id;
  const nehaCase = (await call("GET", "/cases", neha)).data[0].id;
  check("client blocked from another client case (403)", (await call("GET", `/cases/${nehaCase}`, cli)).status === 403);
  check("client cannot change status (403)", (await call("PATCH", `/cases/${caseId}/status`, cli, { status: "closed" })).status === 403);
  check("client cannot create cases (403)", (await call("POST", "/cases", cli, {})).status === 403);

  const st = await call("PATCH", `/cases/${caseId}/status`, law, { status: "judgment_reserved", note: "Arguments concluded" });
  check("lawyer can update status", st.status === 200 && st.data.status === "judgment_reserved");
  const hist = (await call("GET", `/cases/${caseId}/status-history`, cli)).data;
  check("status change recorded in audit log", hist[0].new_status === "judgment_reserved" && hist[0].changedByUser.name === "Asha Mehta");
  check("invalid status rejected", (await call("PATCH", `/cases/${caseId}/status`, law, { status: "nonsense" })).status === 400);

  const up = (await call("GET", "/hearings/upcoming", cli)).data;
  check("upcoming hearings scoped to client", up.length >= 1 && up.every((h) => ["CIV-2026-001", "COR-2026-022"].includes(h.Case.case_number)));

  const msg = await call("POST", "/messages", cli, { case_id: caseId, body: "Hello from client" });
  check("client can message on own case", msg.status === 201 && msg.data.sender.name === "Rohan Kapoor");
  check("client cannot message on others case (403)", (await call("POST", "/messages", cli, { case_id: nehaCase, body: "x" })).status === 403);

  const tmp = path.join(os.tmpdir(), "petition.txt"); fs.writeFileSync(tmp, "sample petition");
  const mkForm = (title, level) => { const f = new FormData(); f.append("case_id", caseId); f.append("title", title); f.append("access_level", level); f.append("file", new Blob([fs.readFileSync(tmp)]), "petition.txt"); return f; };
  const d1 = await call("POST", "/documents", law, null, mkForm("Petition", "client_visible"));
  const d2 = await call("POST", "/documents", law, null, mkForm("Petition", "client_visible"));
  const d3 = await call("POST", "/documents", law, null, mkForm("Strategy memo", "internal"));
  check("document upload + versioning (v1 -> v2)", d1.data.version === 1 && d2.data.version === 2);
  const cliDocs = (await call("GET", `/documents/case/${caseId}`, cli)).data;
  const lawDocs = (await call("GET", `/documents/case/${caseId}`, law)).data;
  check("client cannot see internal documents", !cliDocs.some((d) => d.title === "Strategy memo") && cliDocs.length === 2);
  check("lawyer sees internal documents", lawDocs.some((d) => d.title === "Strategy memo"));
  const dl = await fetch(`${B}/documents/${d3.data.id}/download`, { headers: { Authorization: `Bearer ${cli}` } });
  check("client cannot download internal doc (403)", dl.status === 403);
  const dl2 = await fetch(`${B}/documents/${d1.data.id}/download`, { headers: { Authorization: `Bearer ${cli}` } });
  check("client can download shared doc", dl2.status === 200 && (await dl2.text()).includes("sample petition"));

  const reg = await call("POST", "/auth/register", null, { name: "Eve", email: `eve${Date.now()}@x.com`, password: "longpassword", role: "admin" });
  check("self-registration cannot create privileged role", reg.status === 201 && reg.data.user.role === "client");
  check("short password rejected", (await call("POST", "/auth/register", null, { name: "A", email: "a@b.co", password: "short" })).status === 400);

  console.log(`\n${pass} passed, ${fail} failed`);
  server.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
