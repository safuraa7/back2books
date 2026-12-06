import { test } from "node:test";
import assert from "node:assert/strict";
import { safeEval, solveMath, solveLinear, solveQuadratic, simplifyFraction, validateCalculation } from "../lib/math.ts";

test("safeEval order of operations", () => { assert.equal(safeEval("2+3*4"), 14); assert.equal(safeEval("(2+3)*4"), 20); });
test("safeEval no code injection", () => { assert.throws(() => safeEval("process.exit(1)")); assert.throws(() => safeEval("1; rm -rf /")); });
test("safeEval division by zero throws", () => { assert.throws(() => safeEval("1/0")); });
test("safeEval implicit multiplication not built-in; explicit works", () => { assert.equal(safeEval("2*3"), 6); });
test("powers and sqrt", () => { assert.equal(safeEval("2^3"), 8); assert.equal(safeEval("sqrt(16)"), 4); });
test("solveMath addition steps", () => { const r = solveMath("7+8"); assert.equal(r.ok, true); assert.equal(r.result, 15); assert.ok(r.steps.length >= 1); });
test("solveMath percentage", () => { const r = solveMath("10% of 200"); assert.equal(r.result, 20); });
test("solveMath invalid", () => { const r = solveMath("hello world"); assert.equal(r.ok, false); });
test("solveLinear 2x+3=7", () => { const r = solveLinear("2x+3=7"); assert.equal(r.ok, true); assert.equal(r.result, 2); });
test("solveLinear implicit 2x", () => { const r = solveLinear("2x=10"); assert.equal(r.ok, true); assert.equal(Math.abs((r.result as number) - 5) < 1e-9, true); });
test("solveQuadratic discriminant", () => { const r = solveQuadratic(1, -5, 6); assert.equal(r.ok, true); assert.match(r.resultText, /2/); assert.match(r.resultText, /3/); });
test("solveQuadratic no real roots", () => { const r = solveQuadratic(1, 0, 1); assert.match(r.resultText, /No real roots/); });
test("simplifyFraction", () => { assert.deepEqual(simplifyFraction(4, 6), { n: 2, d: 3 }); });
test("validateCalculation", () => { assert.equal(validateCalculation("2+2", 4), true); assert.equal(validateCalculation("2+2", 5), false); });
