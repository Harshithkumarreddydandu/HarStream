const timestamp = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/;
const cueTiming = /^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/;
const entities = { amp: "&", lt: "<", gt: ">", nbsp: " ", quot: '"', apos: "'" };
export const maxVideoAiSeconds = 3 * 60 * 60;

function seconds(value) {
  const parts = timestamp.exec(value);
  if (!parts) return NaN;
  return Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3]) + Number(parts[4]) / 1000;
}

export function cleanText(text) {
  return text.replace(/\s+/g, " ").trim();
}

export function parseTranscript(vtt) {
  const blocks = vtt.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim().split(/\n[ \t]*\n+/);
  if (!/^WEBVTT(?:[ \t][^\n]*)?(?:\n|$)/.test(blocks.shift() || "")) {
    throw new Error("Choose a valid WebVTT (.vtt) transcript.");
  }

  const cues = [];
  for (const block of blocks) {
    if (/^(?:NOTE(?:\s|$)|STYLE(?:\n|$)|REGION(?:\n|$))/.test(block)) continue;
    const lines = block.split("\n");
    const timeLine = lines[0]?.includes("-->") ? 0 : 1;
    const times = cueTiming.exec(lines[timeLine] || "");
    if (!times) throw new Error("The transcript has a cue with invalid timing.");
    const start = seconds(times[1]);
    const end = seconds(times[2]);
    if (!Number.isFinite(start) || !(end > start) || end > maxVideoAiSeconds) {
      throw new Error("Transcript timestamps must be valid and within three hours.");
    }
    const text = cleanText(lines.slice(timeLine + 1).join(" ")
      .replace(/<[^>]*>/g, "")
      .replace(/&(amp|lt|gt|nbsp|quot|apos);/g, (_, name) => entities[name]));
    if (!text || /^(?:\[[^\]]+\]|\([^()]+\)|[♪♫\s]+)$/.test(text)) continue;
    if (text.length > 1000) throw new Error("Split transcript cues longer than 1,000 characters.");
    cues.push({ start, end, text });
  }
  if (!cues.length) throw new Error("The transcript contains no spoken text.");
  return cues.sort((a, b) => a.start - b.start);
}

export function buildPassages(cues) {
  const passages = [];
  let current;
  for (const cue of cues) {
    if (!current || cue.start - current.end > 6 || cue.end - current.start > 35 ||
        current.text.length + cue.text.length > 520) {
      current = { id: String(passages.length + 1), start: cue.start, end: cue.end, text: cue.text, anchors: [[0, cue.start, cue.end]] };
      passages.push(current);
    } else {
      current.anchors.push([current.text.length + 1, cue.start, cue.end]);
      current.end = Math.max(cue.end, current.end);
      current.text += " " + cue.text;
    }
  }
  if (passages.length > 2400) throw new Error("The transcript contains too many separate passages to index.");
  return passages;
}

export function passagesThrough(passages, beforeSeconds) {
  return passages.flatMap((passage) => {
    if (passage.end <= beforeSeconds) return [passage];
    if (passage.start >= beforeSeconds) return [];

    const boundary = passage.anchors.findIndex(([, , end]) => !Number.isFinite(end) || end > beforeSeconds);
    if (boundary <= 0) return [];
    const allowed = passage.anchors.slice(0, boundary);
    const text = passage.text.slice(0, passage.anchors[boundary][0]).trimEnd();
    return [{ ...passage, text, anchors: allowed, end: Math.max(...allowed.map(([, , end]) => end)) }];
  });
}

export function transcriptCitations(passages, refs) {
  const available = new Map(passages.map((passage) => [passage.id, passage]));
  const citations = [];
  const seen = new Set();
  for (const { passageId, quote } of refs) {
    const passage = available.get(passageId);
    const term = cleanText(quote);
    const literal = term.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&");
    const match = passage && new RegExp(literal, "iu").exec(passage.text);
    if (!match) return [];
    const location = match.index;
    const seconds = passage.anchors.findLast(([offset]) => offset <= location)?.[1] ?? passage.start;
    const exactQuote = match[0];
    const key = JSON.stringify([seconds, exactQuote]);
    if (seen.has(key)) continue;
    seen.add(key);
    citations.push({ seconds, quote: exactQuote });
  }
  return citations;
}
