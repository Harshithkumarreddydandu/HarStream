import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { buildPassages, parseTranscript, passagesThrough, transcriptCitations } from "../utils/videoTranscript.js";
import { answerVideoQuestion, retrievePassages } from "../utils/videoAiModel.js";

const fixture = `WEBVTT

NOTE Sample captions
An ignored note.

scene one
00:00:02.000 --> 00:00:04.000 align:start
<v Narrator>The lantern is silver &amp; green.</v>

00:00:05.000 --> 00:00:07.000
The cabinet is by the western stairs.

00:00:23.000 --> 00:00:27.000
The telescope session starts at seven forty-five.
`;

const passages = buildPassages(parseTranscript(fixture));
const indexed = passages.map((passage, i) => ({ ...passage, vector: i === 0 ? [1, 0] : [0, 1] }));
const config = {
  endpoint: "http://127.0.0.1:11434/api/chat",
  embeddingEndpoint: "http://127.0.0.1:11434/api/embed",
  embeddingModel: "nomic-embed-text",
  model: "qwen",
  headers: {},
  timeout: 1000,
  ollama: true,
};

afterEach(() => jest.restoreAllMocks());

describe("Video transcript grounding", () => {
  test("handles cue identifiers, markup, and separate scenes", () => {
    expect(passages).toHaveLength(2);
    expect(passages[0]).toMatchObject({ start: 2, end: 7, text: "The lantern is silver & green. The cabinet is by the western stairs." });
    expect(passages[1].start).toBe(23);
    expect(() => parseTranscript("WEBVTT\n\n00:00.000 --> 00:01.000\n[Music]")).toThrow("no spoken text");
  });

  test("rejects invalid captions and backward timestamps", () => {
    expect(() => parseTranscript("caption text")).toThrow("WebVTT");
    expect(() => parseTranscript("WEBVTT\n\n00:05.000 --> 00:01.000\nBackward")).toThrow("valid");
  });

  test("derives jump targets from the source cue rather than model-supplied timestamps", () => {
    expect(transcriptCitations(passages, [{ passageId: "1", quote: "THE CABINET IS BY THE WESTERN STAIRS." }]))
      .toEqual([{ seconds: 5, quote: "The cabinet is by the western stairs." }]);
    expect(transcriptCitations(passages, [{ passageId: "1", quote: "The lantern is ruby red." }])).toEqual([]);
    expect(transcriptCitations(passages, [{ passageId: "99", quote: "The cabinet is by the western stairs." }])).toEqual([]);
  });

  test("retrieves relevant passages for both semantic queries and exact dialogue", () => {
    expect(retrievePassages(indexed, "When does the stargazing event begin?", [0, 1], 1)[0].id).toBe("2");
    expect(retrievePassages(indexed, "What color is the lantern?", [0, 1], 1)[0].id).toBe("1");
    expect(() => retrievePassages(indexed, "What color?", [1], 1)).toThrow("different embedding model");
  });

  test("abstains when the answer model returns a quote outside the retrieved transcript", async () => {
    const fetch = jest.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ embeddings: [[0, 1]] }))
      .mockResolvedValueOnce(Response.json({ message: { content: JSON.stringify({
        answer: "The narrator has a dog named Max.",
        citations: [{ passageId: "2", quote: "The dog is named Max." }],
      }) } }));
    await expect(answerVideoQuestion(config, { passages: indexed }, "What is the dog's name?"))
      .resolves.toEqual({ answer: null, citations: [], model: "qwen" });
    expect(JSON.parse(fetch.mock.calls[0][1].body).input).toEqual(["search_query: What is the dog's name?"]);
  });

  test("withholds a claim that fails the evidence check even when the quote exists", async () => {
    const fetch = jest.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ embeddings: [[1, 0]] }))
      .mockResolvedValueOnce(Response.json({ message: { content: JSON.stringify({
        answer: "The lantern is red.",
        citations: [{ passageId: "1", quote: "The lantern is silver & green." }],
      }) } }))
      .mockResolvedValueOnce(Response.json({ message: { content: '{"supported":false}' } }));
    await expect(answerVideoQuestion(config, { passages: indexed }, "What color is the lantern?"))
      .resolves.toEqual({ answer: null, citations: [], model: "qwen" });
    expect(JSON.parse(JSON.parse(fetch.mock.calls[2][1].body).messages[1].content).quotes)
      .toEqual(["The lantern is silver & green."]);
  });

  test("filters unfinished cues and hides partial legacy passages from playback-limited answers", () => {
    expect(passagesThrough(passages, 6)).toEqual([{
      id: "1", start: 2, end: 4, text: "The lantern is silver & green.", anchors: [[0, 2, 4]],
    }]);
    expect(passagesThrough([{ ...passages[0], anchors: [[0, 2], [32, 5]] }], 6)).toEqual([]);
    expect(passagesThrough(passages, 7)).toEqual([passages[0]]);
  });

  test("sends only dialogue already reached to the recap model", async () => {
    const fetch = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ message: { content: JSON.stringify({
      answer: "The lantern is silver and green.",
      citations: [{ passageId: "1", quote: "The lantern is silver & green." }],
    }) } })).mockResolvedValueOnce(Response.json({ message: { content: '{"supported":true}' } }));

    const result = await answerVideoQuestion(config, { passages: indexed }, undefined, undefined, 6);
    const request = JSON.parse(fetch.mock.calls[0][1].body);
    expect(JSON.parse(request.messages[1].content).passages).toEqual([{ id: "1", text: "The lantern is silver & green." }]);
    expect(result.citations).toEqual([{ seconds: 2, quote: "The lantern is silver & green." }]);
  });
});
