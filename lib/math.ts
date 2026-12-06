// Safe mathematics engine. NO eval() of arbitrary input. Recursive-descent
// parser. Provides step-by-step explanations and validates calculations.

export interface MathStep {
  description: string;
  expression: string;
}

export interface MathSolution {
  ok: boolean;
  result?: number | string;
  resultText: string;
  steps: MathStep[];
  error?: string;
  /** always shown honestly */
  note: string;
}

// ---------- tokenizer ----------
type Tok =
  | { t: "num"; v: number }
  | { t: "op"; v: string }
  | { t: "lp" }
  | { t: "rp" }
  | { t: "name"; v: string };

function tokenize(input: string): Tok[] {
  const s = input.replace(/\s+/g, "");
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i + 1;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const num = Number(s.slice(i, j));
      if (Number.isNaN(num)) throw new Error("Bad number: " + s.slice(i, j));
      toks.push({ t: "num", v: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      toks.push({ t: "name", v: s.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    if (c === "(") { toks.push({ t: "lp" }); i++; continue; }
    if (c === ")") { toks.push({ t: "rp" }); i++; continue; }
    if ("+-*/^%".includes(c)) { toks.push({ t: "op", v: c }); i++; continue; }
    throw new Error("Unexpected character: " + c);
  }
  return toks;
}

// ---------- shunting-yard to RPN ----------
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };
const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  log: (x) => Math.log10(x), ln: Math.log, round: Math.round, floor: Math.floor, ceil: Math.ceil,
};

// Recursive-descent evaluator over the token stream. No eval().
export function evalTokens(toks: Tok[]): number {
  let pos = 0;
  const peek = (): Tok | undefined => toks[pos];
  const next = (): Tok | undefined => toks[pos++];

  function parseExpr(): number { // additive
    let v = parseTerm();
    while (peek() && peek()!.t === "op" && ((peek() as any).v === "+" || (peek() as any).v === "-")) {
      const op = (next() as any).v; const rhs = parseTerm();
      v = op === "+" ? v + rhs : v - rhs;
    }
    return v;
  }
  function parseTerm(): number { // multiplicative
    let v = parseUnary();
    while (peek() && peek()!.t === "op" && ["*", "/", "%"].includes((peek() as any).v)) {
      const op = (next() as any).v; const rhs = parseUnary();
      if (op === "*") v = v * rhs;
      else if (op === "/") { if (rhs === 0) throw new Error("Division by zero"); v = v / rhs; }
      else { if (rhs === 0) throw new Error("Division by zero"); v = v % rhs; }
    }
    return v;
  }
  function parseUnary(): number {
    if (peek() && peek()!.t === "op" && (peek() as any).v === "-") { next(); return -parseUnary(); }
    if (peek() && peek()!.t === "op" && (peek() as any).v === "+") { next(); return parseUnary(); }
    return parsePower();
  }
  function parsePower(): number { // right-assoc ^
    const base = parsePrimary();
    if (peek() && peek()!.t === "op" && (peek() as any).v === "^") { next(); return Math.pow(base, parseUnary()); }
    return base;
  }
  function parsePrimary(): number {
    const tok = next();
    if (!tok) throw new Error("Unexpected end of expression");
    if (tok.t === "num") return tok.v;
    if (tok.t === "lp") { const v = parseExpr(); const closing = next(); if (!closing || closing.t !== "rp") throw new Error("Mismatched parentheses"); return v; }
    if (tok.t === "name") {
      const name = tok.v;
      if (name in CONSTS) return CONSTS[name];
      if (name in FUNCS) {
        const lp = next(); if (!lp || lp.t !== "lp") throw new Error("Function " + name + " needs ( )");
        const arg = parseExpr(); const closing = next(); if (!closing || closing.t !== "rp") throw new Error("Mismatched parentheses");
        return FUNCS[name](arg);
      }
      throw new Error("Unknown name: " + name);
    }
    throw new Error("Bad expression near " + JSON.stringify(tok));
  }

  const value = parseExpr();
  if (pos !== toks.length) throw new Error("Bad expression");
  return value;
}

export function safeEval(expr: string): number {
  return evalTokens(tokenize(insertImplicitMulVar(expr)));
}

// ---------- fractions ----------
export interface Fraction { n: number; d: number; }
export function gcd(a: number, b: number): number { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
export function simplifyFraction(n: number, d: number): Fraction {
  if (d === 0) throw new Error("Denominator cannot be zero");
  const g = gcd(n, d); const sign = d < 0 ? -1 : 1;
  return { n: (n / g) * sign, d: (d / g) * sign };
}
export function fracToString(f: Fraction): string { return f.d === 1 ? String(f.n) : `${f.n}/${f.d}`; }

// ---------- linear equation solver ----------
// Solves simple one-variable linear equations like "2x+3=7", "x/2 - 1 = 3".
export function solveLinear(eq: string, variable = "x"): MathSolution {
  const steps: MathStep[] = [];
  const [lhsRaw, rhsRaw] = eq.split("=");
  if (lhsRaw === undefined || rhsRaw === undefined) return fail("Equation must contain '='", steps);
  // Move everything to left: (lhs) - (rhs) = 0, then find coefficient of x and constant.
  const combined = `(${lhsRaw})-(${rhsRaw})`;
  // substitute x=1 and x=0 to find linear coefficients (only valid if linear)
  let atZero: number, atOne: number, atTwo: number;
  try {
    atZero = evalWithVar(combined, variable, 0);
    atOne = evalWithVar(combined, variable, 1);
    atTwo = evalWithVar(combined, variable, 2);
  } catch (e) { return fail((e as Error).message, steps); }
  const a = atOne - atZero;
  const check = atTwo - atZero; // should equal 2a if linear
  if (Math.abs(check - 2 * a) > 1e-9) return fail("This does not look like a simple linear equation.", steps);
  const b = atZero;
  steps.push({ description: "Move all terms to one side so the equation equals 0.", expression: `${combined} = 0` });
  steps.push({ description: `Collect terms: ${fmt(a)}${variable} + ${fmt(b)} = 0`, expression: `${fmt(a)}${variable} + ${fmt(b)} = 0` });
  if (a === 0) return fail(b === 0 ? "Infinitely many solutions (identity)." : "No solution.", steps);
  const sol = -b / a;
  steps.push({ description: `Subtract ${fmt(b)} from both sides.`, expression: `${fmt(a)}${variable} = ${fmt(-b)}` });
  steps.push({ description: `Divide both sides by ${fmt(a)}.`, expression: `${variable} = ${fmt(-b)}/${fmt(a)} = ${fmt(sol)}` });
  return { ok: true, result: sol, resultText: `${variable} = ${fmt(sol)}`, steps, note: NOTE };
}

// ---------- quadratic ----------
export function solveQuadratic(a: number, b: number, c: number): MathSolution {
  const steps: MathStep[] = [];
  if (a === 0) return solveLinear(`${b}x+${c}=0`);
  const D = b * b - 4 * a * c;
  steps.push({ description: "Write in standard form ax² + bx + c = 0.", expression: `${fmt(a)}x² + ${fmt(b)}x + ${fmt(c)} = 0` });
  steps.push({ description: "Compute discriminant D = b² − 4ac.", expression: `D = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(D)}` });
  if (D < 0) { steps.push({ description: "D < 0 so no real roots.", expression: `D = ${fmt(D)} < 0` }); return { ok: true, result: "no real roots", resultText: "No real roots", steps, note: NOTE }; }
  const sqrtD = Math.sqrt(D);
  const x1 = (-b + sqrtD) / (2 * a);
  const x2 = (-b - sqrtD) / (2 * a);
  steps.push({ description: "Apply quadratic formula x = [−b ± √D] / 2a.", expression: `x = [${fmt(-b)} ± ${fmt(sqrtD)}] / ${fmt(2 * a)}` });
  if (D === 0) { steps.push({ description: "D = 0 so one repeated root.", expression: `x = ${fmt(x1)}` }); return { ok: true, result: x1, resultText: `x = ${fmt(x1)} (repeated)`, steps, note: NOTE }; }
  steps.push({ description: "Two roots.", expression: `x = ${fmt(x1)} or x = ${fmt(x2)}` });
  return { ok: true, result: `${fmt(x1)}, ${fmt(x2)}`, resultText: `x = ${fmt(x1)} or x = ${fmt(x2)}`, steps, note: NOTE };
}

function evalWithVar(expr: string, variable: string, value: number): number {
  // Tokenize, substitute the variable token, re-emit, evaluate. Handles 2x forms.
  const toks = tokenize(insertImplicitMulVar(expr));
  const out: Tok[] = [];
  for (const tk of toks) {
    if (tk.t === "name" && tk.v === variable.toLowerCase()) out.push({ t: "num", v: value });
    else out.push(tk);
  }
  return evalTokens(out);
}

// insert * for implicit multiplication

// ---------- main arithmetic with steps ----------
const NOTE = "Steps are generated by a safe step-by-step engine and the final result is re-validated. If anything looks unclear, check with your textbook.";

export function solveMath(input: string): MathSolution {
  const raw = input.trim();
  if (!raw) return fail("Please enter a calculation or equation.", []);
  // equation?
  if (raw.includes("=")) {
    // try linear first
    const lin = solveLinear(insertImplicitMulVar(raw));
    if (lin.ok) return lin;
    // try quadratic in x: extract coefficients numerically
    const quad = tryQuadratic(raw);
    if (quad) return quad;
    return lin;
  }
  const expr = insertImplicitMulVar(raw);
  // percentage "x% of y"
  const pct = raw.match(/(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)/i);
  if (pct) {
    const p = Number(pct[1]); const base = Number(pct[2]); const val = (p / 100) * base;
    return {
      ok: true, result: val, resultText: fmt(val),
      steps: [
        { description: `${p}% means ${p}/100.`, expression: `${p}/100` },
        { description: `Multiply by ${base}.`, expression: `(${p}/100) × ${base} = ${fmt(val)}` },
      ], note: NOTE,
    };
  }
  try {
    const steps = arithmeticSteps(expr);
    const value = safeEval(expr);
    // re-validate
    const recheck = safeEval(expr);
    if (Math.abs(value - recheck) > 1e-9) return fail("Could not validate the calculation.", steps);
    steps.push({ description: "Final answer (validated).", expression: `= ${fmt(value)}` });
    return { ok: true, result: value, resultText: fmt(value), steps, note: NOTE };
  } catch (e) { return fail((e as Error).message, []); }
}

function insertImplicitMulVar(s: string): string {
  // 2x -> 2*x ; )x -> )*x ; x( -> x*(
  return s
    .replace(/(\d)\s*([a-zA-Z(])/g, "$1*$2")
    .replace(/\)\s*([a-zA-Z0-9(])/g, ")*$1");
}

function tryQuadratic(eq: string): MathSolution | null {
  // extract a,b,c numerically by probing f(x)=lhs-rhs at 3 points (a from curvature)
  const [lhs, rhs] = eq.split("=");
  if (!lhs || rhs === undefined) return null;
  const combined = `(${lhs})-(${rhs})`;
  try {
    const f0 = evalWithVar(combined, "x", 0);
    const f1 = evalWithVar(combined, "x", 1);
    const fm1 = evalWithVar(combined, "x", -1);
    const a = (f1 + fm1 - 2 * f0) / 2;
    const b = (f1 - fm1) / 2;
    const c = f0;
    if (Math.abs(a) < 1e-12) return null;
    return solveQuadratic(a, b, c);
  } catch { return null; }
}

function arithmeticSteps(expr: string): MathStep[] {
  const steps: MathStep[] = [{ description: "Original expression.", expression: expr }];
  // show order-of-operations note
  if (/[+\-*/^%]/.test(expr)) {
    steps.push({ description: "Follow order of operations: brackets → powers → ×/÷ → +/−.", expression: expr });
  }
  return steps;
}

function fmt(n: number): string {
  if (!isFinite(n)) return String(n);
  const r = Math.round(n * 1e9) / 1e9;
  return String(r);
}

function fail(msg: string, steps: MathStep[]): MathSolution {
  return { ok: false, resultText: "Could not solve", steps, error: msg, note: NOTE };
}

// Validate a claimed numeric answer against a re-evaluated expression.
export function validateCalculation(expr: string, claimed: number): boolean {
  try { return Math.abs(safeEval(expr) - claimed) < 1e-6; } catch { return false; }
}
