import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dataDir = await mkdtemp(join(tmpdir(), "harstream-e2e-data-"));
process.env.NODE_ENV = "test";
process.env.HARSTREAM_DATA_DIR = dataDir;
process.env.HARSTREAM_STORAGE_DIR = join(dataDir, "storage");

let server;
try {
  const { default: app } = await import("../app.js");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const call = async (route, status, { body, token, cookie } = {}) => {
    const response = await fetch(baseUrl + route, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(cookie && { Cookie: cookie }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (status) assert.equal(response.status, status, route);
    return {
      status: response.status,
      data: await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  };

  const email = "e2e@harstream.example";
  const name = "E2E Tester";
  const password = "ExamplePassword123!";
  const otp = "123456";

  await call("/auth/register", 201, { body: { name, email, password, confirmPassword: password } });
  await call("/auth/login", 403, { body: { email, password } });
  await call("/auth/verify-otp", 200, { body: { email, otp, mode: "signup", name } });

  const login = await call("/auth/login", 200, { body: { email, password } });
  assert.ok(login.data.token);
  assert.ok(login.cookie);
  const account = await call("/auth/me", 200, { token: login.data.token });
  assert.equal(account.data.user.email, email);
  const watchlist = await call("/user/watchlist", 200, { token: login.data.token });
  assert.deepEqual(watchlist.data, []);

  const rotations = await Promise.all([1, 2].map(() => call("/auth/refresh", null, { body: {}, cookie: login.cookie })));
  assert.deepEqual(rotations.map(({ status }) => status).sort(), [200, 401]);
  const refreshed = rotations.find(({ status }) => status === 200);
  assert.notEqual(refreshed.data.token, login.data.token);
  await call("/auth/refresh", 401, { body: {}, cookie: login.cookie });
  await call("/auth/logout", 200, { body: {}, token: refreshed.data.token, cookie: refreshed.cookie });
  await call("/auth/me", 401, { token: refreshed.data.token });

  await call("/auth/forgot-password", 200, { body: { email } });
  const resetBody = { email, otp, password: "NewExamplePassword123!", confirmPassword: "NewExamplePassword123!" };
  await call("/auth/verify-reset-code", 200, { body: { email, otp } });
  await call("/auth/reset-password", 200, { body: resetBody });
  await call("/auth/reset-password", 401, { body: resetBody });
  await call("/auth/login", 401, { body: { email, password } });
  await call("/auth/login", 200, { body: { email, password: resetBody.password } });
  console.log("End-to-end signup, login, refresh, logout, and password reset passed.");
} finally {
  if (server?.listening) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  await rm(dataDir, { recursive: true, force: true });
}
