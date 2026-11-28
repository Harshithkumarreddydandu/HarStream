import test from "node:test";
import assert from "node:assert/strict";
import { getYouTubeTrailer } from "../src/utils/trailer.js";

test("playback links require a valid YouTube trailer for the selected film", () => {
  const clip = { type: "Clip", site: "YouTube", key: "ABCDEFGHIJK" };
  const malformed = { type: "Trailer", site: "YouTube", key: "clip?bad=1" };
  const trailer = { type: "Teaser", site: "YouTube", key: "Abc_123-xYz" };
  assert.equal(getYouTubeTrailer({ videos: { results: [clip, malformed, trailer] } }), trailer);
  assert.equal(getYouTubeTrailer({ videos: { results: [clip, malformed] } }), undefined);
  assert.equal(getYouTubeTrailer({}), undefined);
});
