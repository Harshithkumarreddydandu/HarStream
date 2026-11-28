import request from "supertest";
import app from "../app.js";
import { readDB, writeDB } from "../utils/db.js";

// Ensure NODE_ENV is test
process.env.NODE_ENV = "test";

describe("Auth Flow Integration Tests", () => {
  const testUser = {
    name: "Test Runner",
    email: "testrunner@harstream.com",
    password: "Password123!",
  };

  let accessToken = "";
  let refreshTokenCookie = "";

  beforeAll(() => {
    // Clean test user if exists
    const users = readDB("users.json");
    const filtered = users.filter((u) => u.email !== testUser.email);
    writeDB("users.json", filtered);
  });

  afterAll(() => {
    // Clean test user after tests
    const users = readDB("users.json");
    const filtered = users.filter((u) => u.email !== testUser.email);
    writeDB("users.json", filtered);
  });

  describe("Input Validation & Registration", () => {
    it("should reject registration with invalid email format", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Bad Email",
        email: "not-an-email",
        password: "Password123!",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("should reject registration with short password (<8 chars)", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Short Pass",
        email: "short@harstream.com",
        password: "short",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("should successfully register a valid user and return 201", async () => {
      const res = await request(app).post("/api/auth/register").send(testUser);

      expect(res.status).toBe(201);
      expect(res.body.requiresVerification).toBe(true);
      expect(res.body.email).toBe(testUser.email);
    });

    it("should reject login for unverified user", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: testUser.email,
        password: testUser.password,
      });

      expect(res.status).toBe(403);
      expect(res.body.requiresVerification).toBe(true);
    });
  });

  describe("OTP Verification & Login", () => {
    it("should verify email using test OTP and issue session", async () => {
      const res = await request(app).post("/api/auth/verify-otp").send({
        email: testUser.email,
        otp: "123456",
        mode: "signup",
        name: testUser.name,
      });

      expect(res.status).toBe(200);
      expect(res.body.requiresVerification).toBe(false);
    });

    it("should login successfully after verifying email", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: testUser.email,
        password: testUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe(testUser.email);

      accessToken = res.body.token;
      const cookies = res.headers["set-cookie"];
      expect(cookies).toBeDefined();
      refreshTokenCookie = cookies.find((c) => c.startsWith("harstream_refresh"));
      expect(refreshTokenCookie).toBeDefined();
    });
  });

  describe("Protected Endpoint & Refresh Token Rotation", () => {
    it("should allow authenticated access to /api/auth/me", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(testUser.email);
    });

    it("should rotate refresh token and return new access token via /refresh", async () => {
      const res = await request(app)
        .post("/api/auth/refresh")
        .set("Cookie", [refreshTokenCookie]);

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.token).not.toEqual(accessToken);

      accessToken = res.body.token;
      const cookies = res.headers["set-cookie"];
      refreshTokenCookie = cookies.find((c) => c.startsWith("harstream_refresh"));
    });

    it("should reject reused/revoked refresh token", async () => {
      const oldCookie = refreshTokenCookie;
      // Trigger a fresh refresh to rotate — capture new token and cookie
      const rotateRes = await request(app)
        .post("/api/auth/refresh")
        .set("Cookie", [oldCookie]);
      expect(rotateRes.status).toBe(200);

      // Update shared state to the new token so later tests are valid
      accessToken = rotateRes.body.token;
      const newCookies = rotateRes.headers["set-cookie"];
      refreshTokenCookie = newCookies?.find((c) => c.startsWith("harstream_refresh")) || refreshTokenCookie;

      // Now reuse the old (revoked) cookie — must be rejected
      const res = await request(app)
        .post("/api/auth/refresh")
        .set("Cookie", [oldCookie]);
      expect(res.status).toBe(401);
    });
  });

  describe("Logout & Token Blacklisting", () => {
    it("should logout and blacklist the active access token", async () => {
      const res = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${accessToken}`)
        .set("Cookie", [refreshTokenCookie]);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Logged out");
    });

    it("should reject requests using a blacklisted token", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${accessToken}`);

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Token revoked");
    });
  });
});
