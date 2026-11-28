import { createServer } from "node:http";
import { once } from "node:events";
import jwt from "jsonwebtoken";
import { io as connectClient } from "socket.io-client";
import { jwtSecret } from "../config/runtime.js";
import { writeDB } from "../utils/db.js";
import { setupWebSocket } from "../websocket.js";

const movieId = "party-test-movie";
const clients = [];
let server;
let io;
let address;

beforeAll(async () => {
  writeDB("movies.json", [{ id: movieId, status: "ready", videoUrl: "/streams/sample.m3u8", durationSeconds: 100 }]);
  server = createServer();
  io = setupWebSocket(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  address = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  clients.forEach((socket) => socket.disconnect());
  if (io) await io.close();
});

function openClient(name) {
  const token = name && jwt.sign({ id: name, name, emailVerified: true }, jwtSecret, { expiresIn: "30s" });
  const socket = connectClient(address, { autoConnect: false, reconnection: false, auth: { token } });
  clients.push(socket);
  return socket;
}

function next(socket, event) {
  return new Promise((resolve) => socket.once(event, resolve));
}

async function open(name) {
  const socket = openClient(name);
  const connected = next(socket, "connect");
  socket.connect();
  await connected;
  return socket;
}

const send = (socket, event, data) => socket.timeout(1000).emitWithAck(event, data);

test("authenticates viewers and only allows existing invitations", async () => {
  const unauthorized = openClient(null);
  const failure = next(unauthorized, "connect_error");
  unauthorized.connect();
  expect((await failure).message).toMatch(/Sign in/);

  const viewer = await open("Viewer");
  expect(await send(viewer, "join-party", "0011223344556677")).toHaveProperty("error");
  expect(await send(viewer, "create-party", "missing-video")).toHaveProperty("error");
  expect(await send(viewer, "chat-message", "Outside the room")).toHaveProperty("error");
});

test("syncs host playback, delivers chat history, and hands hosting to a remaining viewer", async () => {
  const host = await open("Host");
  const guest = await open("Guest");
  const hostState = next(host, "party-state");
  const room = await send(host, "create-party", movieId);
  expect((await hostState).hostSocketId).toBe(host.id);

  const guestState = next(guest, "party-state");
  expect(await send(guest, "join-party", room.id)).toEqual(room);
  expect(await guestState).toMatchObject({ hostSocketId: host.id, participantCount: 2 });

  const playback = next(guest, "playback-sync");
  host.emit("sync-playback", { position: 12, rate: 1.25, playing: true });
  expect(await playback).toMatchObject({ position: expect.closeTo(12, 1), rate: 1.25, playing: true });

  guest.emit("sync-playback", { position: 90, rate: 1, playing: false });
  const incoming = next(host, "chat-message");
  expect(await send(guest, "chat-message", "  Hello everyone!  ")).toEqual({ ok: true });
  expect(await incoming).toMatchObject({ message: "Hello everyone!", userName: "Guest" });

  const later = await open("Later");
  const history = next(later, "chat-history");
  const lateState = next(later, "party-state");
  const guestSeesLater = next(guest, "party-state");
  expect(await send(later, "join-party", room.id)).toEqual(room);
  expect(await history).toEqual([expect.objectContaining({ message: "Hello everyone!" })]);
  const state = await lateState;
  expect(state.playback.rate).toBe(1.25);
  expect(state.playback.playing).toBe(true);
  expect(state.playback.position).toBeLessThan(90);
  expect(await guestSeesLater).toHaveProperty("participantCount", 3);

  const transferred = next(guest, "party-state");
  host.disconnect();
  expect(await transferred).toMatchObject({
    hostSocketId: guest.id, participantCount: 2, playback: { playing: false },
  });
});
