import { randomBytes, randomUUID } from "node:crypto";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { frontendOrigins, jwtSecret } from "./config/runtime.js";
import { readDB } from "./utils/db.js";
import { isTokenBlacklisted } from "./utils/tokenBlacklist.js";

const roomIdPattern = /^[a-f0-9]{16}$/;
const maxParticipants = 12;
const maxMessages = 100;
const idleRoomMs = 60_000;
const maxPositionSeconds = 24 * 60 * 60;

export function setupWebSocket(server) {
  const rooms = new Map();
  const io = new Server(server, {
    cors: { origin: frontendOrigins },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, !origin || frontendOrigins.includes(origin));
    },
    maxHttpBufferSize: 8 * 1024,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const user = jwt.verify(token, jwtSecret);
      if (!user.id || !user.emailVerified || await isTokenBlacklisted(token)) throw new Error("Invalid session");
      socket.data.user = user;
      next();
    } catch {
      next(new Error("Sign in again to open a watch party."));
    }
  });

  function playback(room) {
    const { position, rate, playing, updatedAt } = room.playback;
    const elapsed = playing ? Math.max(0, Date.now() - updatedAt) / 1000 * rate : 0;
    return { position: Math.min(position + elapsed, room.duration), rate, playing };
  }

  function publishRoom(room) {
    io.to(room.id).emit("party-state", {
      id: room.id,
      movieId: room.movieId,
      hostSocketId: room.hostSocketId,
      participantCount: room.members.size,
      playback: playback(room),
    });
  }

  function leaveRoom(socket) {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    socket.leave(room.id);
    delete socket.data.roomId;
    room.members.delete(socket.id);

    if (socket.id === room.hostSocketId) {
      room.playback = { ...playback(room), playing: false, updatedAt: Date.now() };
      room.hostSocketId = room.members.values().next().value ?? null;
    }

    if (room.members.size) {
      publishRoom(room);
    } else {
      room.expiry = setTimeout(() => rooms.delete(room.id), idleRoomMs);
      room.expiry.unref();
    }
  }

  function enterRoom(socket, room) {
    if (socket.data.roomId !== room.id) leaveRoom(socket);
    clearTimeout(room.expiry);
    room.hostSocketId ??= socket.id;
    room.members.add(socket.id);
    socket.data.roomId = room.id;
    socket.join(room.id);
    socket.emit("chat-history", room.messages);
    publishRoom(room);
  }

  io.on("connection", (socket) => {
    socket.on("create-party", (movieId, acknowledge) => {
      if (typeof acknowledge !== "function") return;
      if (socket.data.roomId) return acknowledge({ error: "Leave your current party first." });
      if (typeof movieId !== "string" || !/^[\w-]{1,100}$/.test(movieId)) {
        return acknowledge({ error: "Choose a ready video from the HarStream catalog." });
      }
      const movie = readDB("movies.json").find((item) =>
        item.id === movieId && item.status === "ready" && item.videoUrl);
      if (!movie) return acknowledge({ error: "That video is unavailable for watch parties." });

      const room = {
        id: randomBytes(8).toString("hex"),
        movieId: movie.id,
        duration: movie.durationSeconds > 0 ? movie.durationSeconds : maxPositionSeconds,
        hostSocketId: socket.id,
        playback: { position: 0, rate: 1, playing: false, updatedAt: Date.now() },
        members: new Set(),
        messages: [],
      };
      rooms.set(room.id, room);
      enterRoom(socket, room);
      acknowledge({ id: room.id });
    });

    socket.on("join-party", (id, acknowledge) => {
      if (typeof acknowledge !== "function") return;
      const room = typeof id === "string" && roomIdPattern.test(id) && rooms.get(id);
      if (!room) return acknowledge({ error: "This watch party has ended or the invite is invalid." });
      if (room.members.size >= maxParticipants && !room.members.has(socket.id)) {
        return acknowledge({ error: "This watch party is full." });
      }
      enterRoom(socket, room);
      acknowledge({ id: room.id });
    });

    socket.on("sync-playback", (update) => {
      const room = rooms.get(socket.data.roomId);
      if (!room || room.hostSocketId !== socket.id || !update) return;
      const { position, rate, playing } = update;
      if (!Number.isFinite(position) || position < 0 ||
          !Number.isFinite(rate) || rate < 0.25 || rate > 2 || typeof playing !== "boolean") return;

      room.playback = {
        position: Math.min(position, room.duration),
        rate,
        playing,
        updatedAt: Date.now(),
      };
      socket.to(room.id).emit("playback-sync", playback(room));
    });

    socket.on("chat-message", (input, acknowledge) => {
      if (typeof acknowledge !== "function") return;
      const room = rooms.get(socket.data.roomId);
      const message = typeof input === "string" ? input.trim() : "";
      if (!room || !message || message.length > 500) {
        return acknowledge({ error: "Enter a message between 1 and 500 characters in an active party." });
      }

      const now = Date.now();
      if (now - (socket.data.lastMessageAt ?? 0) < 500) {
        return acknowledge({ error: "Wait a moment before sending another message." });
      }
      socket.data.lastMessageAt = now;
      const entry = { id: randomUUID(), userName: socket.data.user.name, message };
      room.messages.push(entry);
      if (room.messages.length > maxMessages) room.messages.shift();
      io.to(room.id).emit("chat-message", entry);
      acknowledge({ ok: true });
    });

    socket.on("leave-party", () => leaveRoom(socket));
    socket.on("disconnect", () => leaveRoom(socket));
  });

  return io;
}
