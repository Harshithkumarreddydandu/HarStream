import { execFile, spawn } from "node:child_process";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { promisify } from "node:util";

const runFile = promisify(execFile);
const localInput = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm,avi,mpeg,mpegts,ogg"];

const renditions = [
  { width: 854, height: 480, videoBitrate: "800k", audioBitrate: "96k" },
  { width: 1280, height: 720, videoBitrate: "2500k", audioBitrate: "128k" },
  { width: 1920, height: 1080, videoBitrate: "5000k", audioBitrate: "192k" },
];

function invalidVideo(message) {
  return Object.assign(new Error(message), { retryable: false });
}

async function validateHls(outputDir) {
  const files = new Set(await readdir(outputDir));
  const master = await readFile(path.join(outputDir, "master.m3u8"), "utf8");
  const variants = master.match(/^stream_\d+\.m3u8$/gm) || [];
  if (variants.length !== renditions.length || new Set(variants).size !== renditions.length) {
    throw new Error("Encoding did not produce all HLS renditions.");
  }

  let durationSeconds = 0;
  for (const variant of variants) {
    const playlist = await readFile(path.join(outputDir, variant), "utf8");
    const segments = playlist.split(/\r?\n/).filter((line) => line && !line.startsWith("#"));
    if (!playlist.includes("#EXT-X-ENDLIST") || !segments.length ||
        segments.some((segment) => !/^stream_\d+_\d+\.ts$/.test(segment) || !files.has(segment))) {
      throw new Error("Encoding produced an incomplete HLS playlist.");
    }
    const variantDuration = [...playlist.matchAll(/^#EXTINF:([\d.]+)/gm)]
      .reduce((total, match) => total + Number(match[1]), 0);
    durationSeconds = Math.max(durationSeconds, variantDuration);
  }
  return durationSeconds;
}

export async function transcodeVideo(inputPath, outputDir, onProgress = () => {}, { signal } = {}) {
  let metadata;
  try {
    const { stdout } = await runFile("ffprobe", [
      "-v", "error", ...localInput, "-show_entries", "stream=codec_type:format=duration",
      "-of", "json", inputPath,
    ], { signal, killSignal: "SIGKILL" });
    metadata = JSON.parse(stdout);
  } catch (error) {
    signal?.throwIfAborted();
    if (error.code === "ENOENT") throw new Error("FFmpeg and ffprobe are required to transcode videos.");
    throw invalidVideo("Could not read the input video. Check its format and upload it again.");
  }

  if (!metadata.streams.some((stream) => stream.codec_type === "video")) {
    throw invalidVideo("The uploaded file does not contain a video stream.");
  }

  const hasAudio = metadata.streams.some((stream) => stream.codec_type === "audio");
  const durationSeconds = Number(metadata.format?.duration) || null;
  const args = ["-nostdin", "-hide_banner", "-loglevel", "error", "-progress", "pipe:1", "-filter_threads", "1", ...localInput, "-i", inputPath];
  const variants = [];

  for (const [index, { width, height, videoBitrate, audioBitrate }] of renditions.entries()) {
    args.push(
      "-map", "0:v:0",
      `-filter:v:${index}`,
      `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1`,
      `-b:v:${index}`, videoBitrate,
      `-maxrate:v:${index}`, videoBitrate,
      `-bufsize:v:${index}`, `${2 * parseInt(videoBitrate, 10)}k`,
      `-threads:v:${index}`, "2",
    );
    if (hasAudio) args.push("-map", "0:a:0", `-b:a:${index}`, audioBitrate, `-ac:a:${index}`, "2");
    variants.push(hasAudio ? `v:${index},a:${index}` : `v:${index}`);
  }

  args.push(
    "-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p",
    "-force_key_frames", "expr:gte(t,n_forced*6)", "-sc_threshold", "0",
  );
  if (hasAudio) args.push("-c:a", "aac");
  args.push(
    "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod",
    "-hls_flags", "independent_segments", "-var_stream_map", variants.join(" "),
    "-master_pl_name", "master.m3u8",
    "-hls_segment_filename", path.join(outputDir, "stream_%v_%03d.ts"),
    path.join(outputDir, "stream_%v.m3u8"),
  );

  await mkdir(outputDir, { recursive: true });
  signal?.throwIfAborted();
  await new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { signal, killSignal: "SIGKILL", stdio: ["ignore", "pipe", "pipe"] });
    let spawnError;
    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-4000); });
    child.on("error", (error) => { spawnError = error; });
    child.on("close", (code) => {
      if (signal?.aborted) return reject(signal.reason);
      if (spawnError?.code === "ENOENT") return reject(new Error("FFmpeg is required to transcode videos."));
      if (code === 0 && !spawnError) return resolve();
      console.error("FFmpeg could not transcode the upload:", stderr || spawnError?.message);
      reject(new Error("FFmpeg could not transcode the video."));
    });

    const progress = createInterface({ input: child.stdout });
    let previousPercent = 0;
    progress.on("line", (line) => {
      if (!durationSeconds || !line.startsWith("out_time_us=")) return;
      const seconds = Number(line.slice("out_time_us=".length)) / 1_000_000;
      const percent = Math.min(Math.floor((seconds / durationSeconds) * 100), 99);
      if (percent > previousPercent) {
        previousPercent = percent;
        onProgress(percent);
      }
    });
  });

  return { durationSeconds: await validateHls(outputDir) || durationSeconds };
}
