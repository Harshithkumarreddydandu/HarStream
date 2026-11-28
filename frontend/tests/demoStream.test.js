import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const stream = new URL("../public/demo/night-crossing/", import.meta.url);

test("the bundled demo contains three complete 24-second renditions", async () => {
  const master = await readFile(new URL("master.m3u8", stream), "utf8");
  const heights = [...master.matchAll(/RESOLUTION=\d+x(\d+)/g)].map((match) => Number(match[1]));
  assert.deepEqual(heights, [480, 720, 1080]);

  const variants = master.split("\n").filter((line) => line.endsWith(".m3u8"));
  assert.equal(variants.length, 3);
  for (const variant of variants) {
    const playlist = await readFile(new URL(variant, stream), "utf8");
    assert.match(playlist, /#EXT-X-ENDLIST/);
    const duration = [...playlist.matchAll(/#EXTINF:([\d.]+)/g)]
      .reduce((total, match) => total + Number(match[1]), 0);
    assert.equal(duration, 24);

    const segments = playlist.split("\n").filter((line) => line.endsWith(".ts"));
    assert.equal(segments.length, 12);
    for (const segment of segments) {
      assert.ok((await stat(new URL(segment, stream))).size > 0, segment);
    }
  }
});
