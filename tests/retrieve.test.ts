import { test } from "node:test";
import assert from "node:assert/strict";
import { retrieve, chunkText, keywords, tokenizeText } from "../lib/ai/retrieve.ts";
import type { DocChunk } from "../lib/types.ts";

test("retrieve ranks relevant + never mixes academic years", () => {
  const chunks: DocChunk[] = [
    { id: "1", documentId: "d", text: "Ohm law voltage current resistance", keywords: ["ohm", "voltage"], academicYear: "2024-2025" },
    { id: "2", documentId: "d", text: "Photosynthesis chlorophyll sunlight", keywords: ["photosynthesis"], academicYear: "2025-2026" },
  ];
  const res = retrieve("ohm law", [{ chunks }], { academicYear: "2024-2025" });
  assert.equal(res.length, 1); assert.equal(res[0].text.includes("Ohm"), true);
});
test("chunkText splits long text", () => { const big = "x".repeat(5000); assert.ok(chunkText(big).length > 1); });
test("keywords", () => { assert.ok(keywords("apple apple banana").includes("apple")); });
test("tokenizeText strips punctuation", () => { assert.ok(tokenizeText("Hello, world!").includes("world")); });
