import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const waitForOutput = (child, state, pattern, timeoutMs) =>
  new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const check = () => {
      if (pattern.test(state.output)) return resolve(state.output);
      if (state.exitCode !== null) {
        return reject(new Error(`server exited early (code ${state.exitCode}):\n${state.output}`));
      }
      if (Date.now() - startedAt > timeoutMs) {
        return reject(new Error(`timed out waiting for ${pattern}:\n${state.output}`));
      }
      return setTimeout(check, 50);
    };
    check();
  });

const waitForExit = (child, timeoutMs) =>
  new Promise((resolve, reject) => {
    if (child.exitCode !== null) return resolve({ code: child.exitCode, signal: child.signalCode });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("process did not exit in time"));
    }, timeoutMs);
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });

const spawnServer = (env) => {
  const state = { output: "", exitCode: null, signalCode: null };
  const child = spawn(process.execPath, ["server.js"], {
    cwd: backendDir,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (chunk) => {
    state.output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    state.output += chunk.toString();
  });
  child.once("exit", (code, signal) => {
    state.exitCode = code;
    state.signalCode = signal;
  });
  return { child, state };
};

const health = async (port) => {
  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  return { response, body: await response.json() };
};

test("server.js boots, reports readiness from a real MongoDB ping, degrades to 503 and shuts down cleanly", async (t) => {
  const mongo = await MongoMemoryServer.create();
  const port = await freePort();
  const jwtSecret = "careos-boot-test-jwt-secret-0123456789abcdef";
  const adminPassword = "BootTestAdminPass!42";

  const { child, state } = spawnServer({
    NODE_ENV: "production",
    PORT: String(port),
    MONGODB_URI: mongo.getUri(),
    JWT_SECRET: jwtSecret,
    ADMIN_EMAIL: "admin@careos.boot.test",
    ADMIN_PASSWORD: adminPassword,
  });

  t.after(async () => {
    if (child.exitCode === null) child.kill("SIGKILL");
    await mongo.stop({ doCleanup: true, force: true }).catch(() => {});
  });

  await waitForOutput(child, state, /CareOS API listening on 0\.0\.0\.0:\d+/, 40000);

  // Startup logs name every variable as set/missing but never print secret values.
  assert.match(state.output, /MONGODB_URI=set/);
  assert.match(state.output, /JWT_SECRET=set/);
  assert.match(state.output, /ADMIN_EMAIL=set/);
  assert.match(state.output, /ADMIN_PASSWORD=set/);
  assert.match(state.output, /Admin bootstrap: created the first admin account/);
  assert.match(state.output, /Cloudinary is not configured/);
  assert.match(state.output, /ZEGO video is not configured/);
  assert.doesNotMatch(state.output, new RegExp(jwtSecret));
  assert.doesNotMatch(state.output, new RegExp(adminPassword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(state.output, /mongodb:\/\/[^@\s]+@/);

  // The seeded admin is stored in MongoDB and can sign in and reach the dashboard.
  const login = await fetch(`http://127.0.0.1:${port}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@careos.boot.test", password: adminPassword }),
  });
  assert.equal(login.status, 200);
  const { token: adminToken } = await login.json();
  assert.ok(adminToken);
  const dashboard = await fetch(`http://127.0.0.1:${port}/api/admin/dashboard`, {
    headers: { atoken: adminToken },
  });
  assert.equal(dashboard.status, 200);

  const status = await fetch(`http://127.0.0.1:${port}/api/admin/registration-status`).then((response) =>
    response.json()
  );
  assert.equal(status.registrationOpen, false, "public registration closes once the first admin exists");

  // Healthy: 200 JSON with a live database ping and API hardening headers.
  const up = await health(port);
  assert.equal(up.response.status, 200);
  assert.equal(up.body.success, true);
  assert.equal(up.body.status, "ok");
  assert.equal(up.body.service, "careos-api");
  assert.equal(up.body.checks.database.status, "up");
  assert.equal(typeof up.body.checks.database.latencyMs, "number");
  assert.equal(up.response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(up.response.headers.get("x-frame-options"), "DENY");
  assert.match(up.response.headers.get("content-security-policy"), /default-src 'none'/);
  assert.match(up.response.headers.get("strict-transport-security"), /max-age=/);
  assert.equal(up.response.headers.get("x-powered-by"), null);

  // Unknown routes are JSON 404, not HTML, with the same headers.
  const missing = await fetch(`http://127.0.0.1:${port}/api/nope`);
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("content-type"), /application\/json/);
  assert.equal(missing.headers.get("x-content-type-options"), "nosniff");

  // Dependency outage: once MongoDB is gone the probe must stop reporting healthy.
  await mongo.stop({ doCleanup: true, force: true });
  let down;
  const deadline = Date.now() + 15000;
  do {
    down = await health(port);
    if (down.response.status === 503) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  } while (Date.now() < deadline);

  assert.equal(down.response.status, 503);
  assert.equal(down.body.success, false);
  assert.equal(down.body.status, "unavailable");
  assert.equal(down.body.checks.database.status, "down");
  assert.match(down.response.headers.get("content-type"), /application\/json/);

  // SIGTERM closes the HTTP server and exits 0.
  child.kill("SIGTERM");
  const exit = await waitForExit(child, 12000);
  assert.equal(exit.code, 0);
  assert.match(state.output, /SIGTERM received/);
  assert.match(state.output, /Shutdown complete/);
});

test("server.js exits non-zero with a clear, secret-free error when required configuration is missing", async () => {
  const sentinel = "sentinel-secret-that-must-not-be-logged-123456";
  const { child, state } = spawnServer({
    NODE_ENV: "production",
    JWT_SECRET: sentinel,
    ADMIN_EMAIL: "admin@careos.boot.test",
    ADMIN_PASSWORD: "SomePassword123!",
  });

  const exit = await waitForExit(child, 15000);
  assert.equal(exit.code, 1);
  assert.match(state.output, /MONGODB_URI is required but is not set/);
  assert.match(state.output, /Failed to start server/);
  assert.match(state.output, /MONGODB_URI=missing/);
  assert.doesNotMatch(state.output, new RegExp(sentinel));
  assert.doesNotMatch(state.output, /CareOS API listening/);
});

test("server.js rejects placeholder credentials at boot instead of starting insecurely", async () => {
  const { child, state } = spawnServer({
    NODE_ENV: "production",
    PORT: "4500",
    MONGODB_URI: "mongodb://127.0.0.1:27017/careos",
    JWT_SECRET: "replace-with-a-long-random-secret",
    ADMIN_EMAIL: "admin@careos.boot.test",
    ADMIN_PASSWORD: "replace-with-a-strong-password",
  });

  const exit = await waitForExit(child, 15000);
  assert.equal(exit.code, 1);
  assert.match(state.output, /JWT_SECRET still contains a placeholder value/);
  assert.match(state.output, /ADMIN_PASSWORD still contains a placeholder value/);
  assert.doesNotMatch(state.output, /CareOS API listening/);
  assert.doesNotMatch(state.output, /Connecting to MongoDB/, "must fail before attempting a database connection");
});
