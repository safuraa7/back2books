import { test } from "node:test";
import assert from "node:assert/strict";
import { extractQuestions, normalizeQuestion, similarity, analyzePapers, inferChapter } from "../lib/pyq.ts";

const paper = `SECTION A
1. What is the SI unit of force? [1]
2. Solve 2x + 3 = 7. [2]
3. State Ohm's law. [1]
A. one
B. two
SECTION B
4. Derive the quadratic formula. [4]
5. What is the SI unit of force? [1]`;

test("extractQuestions finds numbered questions + marks", () => { const qs = extractQuestions({ documentId: "p", title: "Paper", year: "2023", text: paper }); assert.ok(qs.length >= 4, `got ${qs.length}`); assert.ok(qs.some((q) => q.marks === 1)); assert.ok(qs.some((q) => q.marks === 4)); });
test("normalizeQuestion", () => { assert.equal(normalizeQuestion("What is  X? [1]"), normalizeQuestion("what is x")); });
test("similarity", () => { assert.ok(similarity("what is ohms law", "what is ohm law") > 0.5); assert.equal(similarity("cat", "dog"), 0); });
test("inferChapter", () => { assert.equal(inferChapter("Explain Pythagoras theorem in a triangle"), "Triangles"); });
test("analyzePapers no fabrication + disclaimers + insufficient evidence", () => { const a = analyzePapers({ papers: [{ documentId: "p", title: "P", year: "2023", text: paper }], knownChapters: ["Triangles", "Circles"] }); assert.ok(a.disclaimers.some((d) => /guarantee/i.test(d))); assert.ok(a.insufficientEvidence.includes("Circles")); assert.equal(a.officialWeightage, null); });
test("repeated questions with year + source", () => { const a = analyzePapers({ papers: [{ documentId: "p", title: "Paper", year: "2023", text: paper }] }); const rep = a.repeatedQuestions.find((r) => /unit of force/i.test(r.text)); assert.ok(rep, "repeated unit-of-force not found"); assert.ok(rep!.occurrences.length >= 2); assert.equal(rep!.occurrences[0].sourcePaper, "Paper"); });
test("no papers -> insufficient evidence", () => { const a = analyzePapers({ papers: [] }); assert.equal(a.totalQuestions, 0); assert.ok(a.insufficientEvidence.length >= 1); });
