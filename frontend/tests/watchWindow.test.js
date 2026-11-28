import test from "node:test";
import assert from "node:assert/strict";
import { buildWatchWindow, formatWatchTime } from "../src/utils/watchWindow.js";

const movie = (id, durationSeconds, options = {}) => ({
  id, title: id, durationSeconds, status: "ready", videoUrl: "/streams/master.m3u8", ...options,
});

test("uses saved progress and preserves the requested buffer at the exact boundary", () => {
  const movies = [movie("new", 20 * 60), movie("started", 90 * 60), movie("over", 25 * 60 + 1)];
  const history = [
    { movieId: "started", totalDuration: 90 * 60, watchedSeconds: 65 * 60, updatedAt: "2026-11-25" },
    { movieId: "started", totalDuration: 90 * 60, watchedSeconds: 30, updatedAt: "2026-11-24" },
  ];
  const { fits, closest } = buildWatchWindow(movies, history, 30, 5);
  assert.deepEqual(fits.map((pick) => pick.movie.id), ["started", "new"]);
  assert.equal(fits[0].spareSeconds, 5 * 60);
  assert.equal(fits[0].resumeSeconds, 65 * 60);
  assert.equal(closest.movie.id, "over");
});

test("only plans playable titles with a known duration and skips finished progress", () => {
  const movies = [
    movie("unknown", null),
    movie("failed", 300, { status: "failed" }),
    movie("unplayable", 300, { videoUrl: "" }),
    movie("finished", 300),
    movie("older-upload", null),
  ];
  const history = [
    { movieId: "finished", totalDuration: 300, watchedSeconds: 300 },
    { movieId: "older-upload", totalDuration: 600, watchedSeconds: 599 },
  ];
  const { fits } = buildWatchWindow(movies, history, 5);
  assert.deepEqual(fits.map((pick) => pick.movie.id), ["older-upload"]);
  assert.equal(formatWatchTime(fits[0].remainingSeconds), "1 sec");
});
