import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL } from "../config/api.js";
import authApi from "../services/authService.js";

const requestTimeout = 5000;
const playbackWithReceivedTime = (playback) => ({ ...playback, receivedAt: performance.now() });

export default function useWatchParty(initialRoomId) {
  const socketRef = useRef(null);
  const roomIdRef = useRef(initialRoomId);
  const [party, setParty] = useState(null);
  const [playback, setPlayback] = useState(null);
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let refreshed = false;
    const socket = io(API_URL || window.location.origin, {
      autoConnect: false,
      auth: (done) => done({ token: localStorage.getItem("harstream_token") }),
    });
    socketRef.current = socket;

    socket.on("connect", async () => {
      refreshed = false;
      setConnected(true);
      setError("");
      if (!roomIdRef.current) return;
      try {
        const response = await socket.timeout(requestTimeout).emitWithAck("join-party", roomIdRef.current);
        if (!active) return;
        if (response.error) {
          roomIdRef.current = null;
          setParty(null);
          setMessages([]);
          setError(response.error);
        }
      } catch {
        if (active && socket.connected) {
          setParty(null);
          setMessages([]);
          setError("Could not rejoin. Reopen your invitation to try again.");
        }
      }
    });

    socket.on("connect_error", async (failure) => {
      if (socket.active) {
        setError("Connecting to the party server…");
        return;
      }
      if (!refreshed) {
        refreshed = true;
        try {
          await authApi.get("/auth/me");
          if (active) socket.connect();
          return;
        } catch {
          // Show the sign-in message from the server.
        }
      }
      if (active) setError(failure.message);
    });

    socket.on("disconnect", () => setConnected(false));
    socket.on("party-state", (room) => {
      roomIdRef.current = room.id;
      setParty({ ...room, isHost: room.hostSocketId === socket.id });
      setPlayback(playbackWithReceivedTime(room.playback));
    });
    socket.on("playback-sync", (state) => setPlayback(playbackWithReceivedTime(state)));
    socket.on("chat-history", setMessages);
    socket.on("chat-message", (message) => setMessages((current) => [...current.slice(-99), message]));
    socket.connect();

    return () => {
      active = false;
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const request = async (event, input) => {
    setError("");
    const socket = socketRef.current;
    if (!socket?.connected) {
      setError("The party server is disconnected.");
      return false;
    }
    try {
      const response = await socket.timeout(requestTimeout).emitWithAck(event, input);
      if (!response.error) return true;
      setError(response.error);
    } catch {
      setError("The party server did not respond. Try again.");
    }
    return false;
  };

  const publish = useCallback((update) => {
    const socket = socketRef.current;
    if (socket?.connected) socket.emit("sync-playback", update);
  }, []);

  function leave() {
    const socket = socketRef.current;
    if (socket?.connected) socket.emit("leave-party");
    roomIdRef.current = null;
    setParty(null);
    setMessages([]);
    setError("");
  }

  return { party, playback, messages, connected, error, request, publish, leave };
}
