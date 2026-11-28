import request from "supertest";
import app from "../app.js";
import { readDB, writeDB } from "../utils/db.js";

process.env.NODE_ENV = "test";

describe("Settings API", () => {
  const email = "settings.user@harstream.com";
  const password = "Password123!";
  const altEmail = "settings.new@harstream.com";
  let token = "";

  beforeAll(async () => {
    const users = readDB("users.json");
    const filtered = users.filter((u) => u.email !== email && u.email !== altEmail);
    writeDB("users.json", filtered);

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Settings User",
      email,
      password,
      confirmPassword: password,
    });

    expect(registerRes.status).toBe(201);

    const verifyRes = await request(app).post("/api/auth/verify-otp").send({
      email,
      otp: "123456",
      mode: "signup",
      name: "Settings User",
    });

    expect(verifyRes.status).toBe(200);

    const loginRes = await request(app).post("/api/auth/login").send({ email, password });
    expect(loginRes.status).toBe(200);
    token = loginRes.body.token;
  });

  afterAll(() => {
    const users = readDB("users.json");
    const filtered = users.filter((u) => u.email !== email && u.email !== altEmail);
    writeDB("users.json", filtered);
  });

  it("GET /api/user/settings should require auth", async () => {
    const res = await request(app).get("/api/user/settings");
    expect(res.status).toBe(401);
  });

  it("GET /api/user/settings should return profile and prefs", async () => {
    const res = await request(app).get("/api/user/settings").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.settings).toBeDefined();
  });

  it("PATCH /api/user/profile should update profile name", async () => {
    const res = await request(app)
      .patch("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Name" });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe("Updated Name");
  });

  it("POST /api/user/change-email/request should reject duplicate email", async () => {
    const duplicateUser = {
      id: "duplicate-user-id",
      name: "Duplicate User",
      email: "duplicate@harstream.com",
      password: "$2a$12$g.z6i6K1zKWH9mB4L7JQmuKZkCMT3iE2g9UvWz4v9Dv7nmYh8n5Q2",
      role: "user",
      emailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const users = readDB("users.json");
    users.push(duplicateUser);
    writeDB("users.json", users);

    const res = await request(app)
      .post("/api/user/change-email/request")
      .set("Authorization", `Bearer ${token}`)
      .send({ newEmail: "duplicate@harstream.com", currentPassword: password });

    expect(res.status).toBe(400);
  });

  it("POST /api/user/change-email/request should accept valid new email", async () => {
    const res = await request(app)
      .post("/api/user/change-email/request")
      .set("Authorization", `Bearer ${token}`)
      .send({ newEmail: altEmail, currentPassword: password });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/sent|verification/i);
  });

  it("POST /api/user/change-email/verify should reject invalid OTP", async () => {
    const res = await request(app)
      .post("/api/user/change-email/verify")
      .set("Authorization", `Bearer ${token}`)
      .send({ newEmail: altEmail, otp: "111111" });

    expect(res.status).toBe(401);
  });

  it("POST /api/user/change-password should reject wrong current password", async () => {
    const res = await request(app)
      .post("/api/user/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "WrongPass123!", newPassword: "NewPassword123!", confirmPassword: "NewPassword123!" });

    expect(res.status).toBe(401);
  });

  it("POST /api/user/change-password should update password", async () => {
    const res = await request(app)
      .post("/api/user/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: password, newPassword: "NewPassword123!", confirmPassword: "NewPassword123!" });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/updated|changed/i);

    const relog = await request(app).post("/api/auth/login").send({
      email,
      password: "NewPassword123!",
    });

    expect(relog.status).toBe(200);
    token = relog.body.token;
  });

  it("PATCH /api/user/preferences should persist values", async () => {
    const res = await request(app)
      .patch("/api/user/preferences")
      .set("Authorization", `Bearer ${token}`)
      .send({
        language: "en-US",
        appearance: "dark",
        autoplayNext: true,
        defaultQuality: "720p",
        dataSaver: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.preferences.defaultQuality).toBe("720p");
  });

  it("POST /api/user/sessions/logout-others should require valid auth", async () => {
    const res = await request(app)
      .post("/api/user/sessions/logout-others")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(200);
  });
});
