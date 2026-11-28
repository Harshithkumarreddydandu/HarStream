import request from "supertest";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/runtime.js";
import { jest } from "@jest/globals";
import app from "../app.js";
import { generateChatReply } from "../utils/ai.js";
import { readDB, writeDB } from "../utils/db.js";

process.env.NODE_ENV = "test";

describe("HarAI behavior", () => {
  const email = `hai.user.${Date.now()}@harstream.com`;
  const password = "Password123!";
  let token = "";

  beforeAll(async () => {
    const users = readDB("users.json");
    const filtered = users.filter((user) => user.email !== email);
    writeDB("users.json", filtered);

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "HarAI User",
      email,
      password,
      confirmPassword: password,
    });

    expect(registerRes.status).toBe(201);

    const verifyRes = await request(app).post("/api/auth/verify-otp").send({
      email,
      otp: "123456",
      mode: "signup",
      name: "HarAI User",
    });

    expect(verifyRes.status).toBe(200);

    const loginRes = await request(app).post("/api/auth/login").send({ email, password });
    expect(loginRes.status).toBe(200);
    token = loginRes.body.token;
  });

  it("should return trending recommendations for show trending", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Show trending" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.intent).toBe("TRENDING");
    expect(Array.isArray(res.body.recommendations)).toBe(true);
    expect(res.body.recommendations.length).toBeGreaterThan(0);
  });

  it("should return recommendations for recommend me a movie", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Recommend me a movie" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.intent).toBe("RECOMMEND");
    expect(res.body.recommendations.length).toBeGreaterThan(0);
  });

  it("should return navigation action for watchlist requests", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Open watchlist" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.action).toEqual({ type: "NAVIGATE", path: "/my-list" });
  });

  it("should return similar movies for something like Interstellar", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Something like Interstellar" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.intent).toBe("SIMILAR_TO");
    expect(res.body.recommendations.length).toBeGreaterThan(0);
  });

  it("keeps follow-ups in the same account-owned conversation", async () => {
    const first = await request(app).post("/api/chat").set("Authorization", `Bearer ${token}`)
      .send({ message: "Show trending" });
    const { conversationId } = first.body;
    const next = await request(app).post("/api/chat").set("Authorization", `Bearer ${token}`)
      .send({ conversationId, message: "Something like Interstellar" });
    expect(next.status).toBe(200);
    expect(next.body.conversationId).toBe(conversationId);
    const saved = await request(app).get(`/api/chat/conversations/${conversationId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(saved.body.conversation.messages.map(({ sender }) => sender)).toEqual(["user", "ai", "user", "ai"]);
    const outsider = jwt.sign({ id: "different-user" }, jwtSecret);
    await request(app).get(`/api/chat/conversations/${conversationId}`).set("Authorization", `Bearer ${outsider}`).expect(404);
    await request(app).post("/api/chat").set("Authorization", `Bearer ${outsider}`)
      .send({ conversationId, message: "Which one was shortest?" }).expect(404);
  });

  it("explains catalog mode when conversational AI is not configured", async () => {
    const res = await request(app).get("/api/chat/status").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.mode).toBe("catalog");
    await request(app).get("/api/chat/status").expect(401);
  });

  it("greets viewers without unrelated movie cards", async () => {
    const reply = await generateChatReply("Hey!");
    expect(reply.source).toBe("catalog");
    expect(reply.message).toContain("movie night");
    expect(reply.recommendations).toEqual([]);
  });

  it("gives new viewers a useful next step when AI is unavailable", async () => {
    const reply = await generateChatReply("Help me use HarStream");
    expect(reply.message).toContain("Play on HarStream");
    expect(reply.action).toEqual({ type: "NAVIGATE", path: "/demo" });
    expect(reply.recommendations).toEqual([]);
  });

  it("should reject empty messages with validation error", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "   " });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("should deny unauthenticated private requests", async () => {
    const res = await request(app)
      .post("/api/chat")
      .send({ message: "Show trending" });

    expect(res.status).toBe(401);
  });
});

const completion = (data) => Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] });

describe("Conversational HarAI provider", () => {
  let providerFetch;

  beforeEach(() => {
    process.env.AI_API_KEY = "disposable-test-key";
    process.env.AI_MODEL = "test-model";
    providerFetch = jest.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    providerFetch.mockRestore();
    process.env.AI_MODEL = "";
    process.env.AI_API_KEY = "";
    process.env.TMDB_API_KEY = "";
  });

  it("uses earlier turns and returns only verified comparison cards", async () => {
    providerFetch
      .mockResolvedValueOnce(completion({ intent: "COMPARE", titles: ["Arrival", "Interstellar"] }))
      .mockResolvedValueOnce(completion({
        message: "Arrival is 116 minutes and Interstellar is 169. Choose Arrival if time is tight.",
        picks: [{ id: "arrival", reason: "The shorter film" }, { id: "invented-title", reason: "Should be ignored" }],
        suggestions: ["Something under 100 minutes"],
      }));
    const history = [
      { sender: "user", text: "I’m choosing between Arrival and Interstellar." },
      { sender: "ai", text: "Both are science fiction films." },
    ];
    const reply = await generateChatReply("Which of those is shorter?", { history });
    expect(reply).toMatchObject({ source: "model", intent: "COMPARE", suggestions: ["Something under 100 minutes"] });
    expect(reply.recommendations.map(({ title, streamable }) => [title, streamable])).toEqual([
      ["Arrival", false], ["Interstellar", false],
    ]);
    expect(reply.message).toContain("Arrival is the shortest at 116 minutes.");
    const plannerPayload = JSON.parse(providerFetch.mock.calls[0][1].body);
    expect(JSON.parse(plannerPayload.messages[1].content).history[0].text).toContain("Arrival");
    const writerPayload = JSON.parse(providerFetch.mock.calls[1][1].body);
    expect(JSON.parse(writerPayload.messages[1].content).films.map(({ runtime }) => runtime)).toEqual([116, 169]);
  });

  it("enforces multiple TMDB filters before giving the model any results", async () => {
    process.env.TMDB_API_KEY = "disposable-catalog-test-token";
    const makeMovie = (id, genre_ids, runtime) => ({
      id, title: `Candidate ${id}`, genre_ids, runtime, original_language: "ko", release_date: "2022-03-01",
    });
    const films = [
      makeMovie(101, [53], 94),
      makeMovie(102, [53, 27], 87),
      makeMovie(103, [53], 128),
    ];
    providerFetch.mockImplementation(async (input, options) => {
      const url = new URL(input);
      if (url.pathname.endsWith("/chat/completions")) {
        const [{ content }] = JSON.parse(options.body).messages.slice(1);
        const request = JSON.parse(content);
        if (!request.films) return completion({ intent: "RECOMMEND", genres: ["Thriller"], excludeGenres: ["Horror"], language: "ko", maxMinutes: 110 });
        expect(request.films.map(({ id, runtime }) => [id, runtime])).toEqual([["101", 94]]);
        return completion({ message: "This meets your filters.", picks: [{ id: "101", reason: "A Korean thriller that runs for 94 minutes" }] });
      }
      if (url.pathname.endsWith("/discover/movie")) {
        expect(url.searchParams.get("with_original_language")).toBe("ko");
        expect(url.searchParams.get("without_genres")).toBe("27");
        expect(url.searchParams.get("with_runtime.lte")).toBe("110");
        return Response.json({ results: films });
      }
      return Response.json(films.find((film) => url.pathname.endsWith("/" + film.id)));
    });
    const reply = await generateChatReply("A Korean thriller up to 110 minutes, no horror");
    expect(reply.recommendations).toMatchObject([{ id: "101", runtime: 94, source: "tmdb" }]);
    expect(reply.source).toBe("model");
  });

  it("keeps local discovery when the provider fails", async () => {
    providerFetch.mockRejectedValueOnce(new Error("Provider unavailable"));
    const reply = await generateChatReply("Something like Interstellar");
    expect(reply).toMatchObject({ source: "catalog", intent: "SIMILAR_TO" });
    expect(reply.recommendations.length).toBeGreaterThan(0);
  });
});
