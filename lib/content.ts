// Curriculum structure + clearly-labelled STARTER content.
// NOT official Telangana SSC content. Official syllabus + textbooks, once
// uploaded by an administrator for a specific academic year, override this.
// We never fabricate official chapter lists, weightage, or previous-year papers.

import type { Subject, SubjectCode, Lesson, Question, FormulaCard, Chapter } from "./types";

export const ACADEMIC_YEAR_DEFAULT = "2025-2026";
export const BOARD_DEFAULT = "Telangana SSC";

export const SUBJECTS: Subject[] = [
  {
    id: "maths", icon: "🔢",
    name: { en: "Mathematics", te: "గణితం", hi: "गणित", ur: "ریاضی" },
    description: { en: "Learn from absolute zero: arithmetic → algebra → geometry → trigonometry → statistics.", te: "సున్నా నుండి నేర్చుకో.", hi: "शून्य से सीखें।", ur: "صفر سے سیکھیں۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "telugu", icon: "అ", nativeName: "తెలుగు",
    name: { en: "Telugu", te: "తెలుగు", hi: "तेलुगु", ur: "تیلگو" },
    description: { en: "Zero-to-SSC Telugu. Learn the alphabet with no prior Telugu knowledge.", te: "సున్నా నుండి SSC తెలుగు.", hi: "शून्य से SSC तेलुगु।", ur: "صفر سے SSC تیلگو۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "english", icon: "Aa",
    name: { en: "English", te: "ఇంగ్లీష్", hi: "अंग्रेज़ी", ur: "انگریزی" },
    description: { en: "Complete English: grammar, comprehension, writing. Start from the alphabet.", te: "పూర్తి ఇంగ్లీష్.", hi: "पूर्ण अंग्रेज़ी।", ur: "مکمل انگریزی۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "hindi", icon: "अ",
    name: { en: "Hindi", te: "హిందీ", hi: "हिन्दी", ur: "ہندی" },
    description: { en: "Complete Hindi course per your prescribed syllabus.", te: "పూర్తి హిందీ.", hi: "पूर्ण हिन्दी।", ur: "مکمل ہندی۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "urdu", icon: "ا",
    name: { en: "Urdu", te: "ఉర్దూ", hi: "اردو", ur: "اردو" },
    description: { en: "Complete Urdu course per your prescribed syllabus. Right-to-left rendering.", te: "పూర్తి ఉర్దూ.", hi: "पूर्ण اردو۔", ur: "مکمل اردو۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "physical-science", icon: "⚛️",
    name: { en: "Physical Science", te: "భౌతిక శాస్త్రం", hi: "भौतिक विज्ञान", ur: "طبیعیاتی سائنس" },
    description: { en: "Physics + Chemistry: laws, formulas, derivations, numericals, equations, diagrams.", te: "భౌతిక శాస్త్రం.", hi: "भौतिक विज्ञान।", ur: "طبیعیاتی سائنس۔" },
    streams: ["Physics", "Chemistry"], officialWeightageMarks: null, chapters: [],
  },
  {
    id: "biological-science", icon: "🧬",
    name: { en: "Biological Science", te: "జీవ శాస్త్రం", hi: "जीव विज्ञान", ur: "حیاتیاتی سائنس" },
    description: { en: "Human body, nutrition, heredity, environment; labelled diagrams.", te: "జీవ శాస్త్రం.", hi: "जीव विज्ञान।", ur: "حیاتیاتی سائنس۔" },
    officialWeightageMarks: null, chapters: [],
  },
  {
    id: "social-studies", icon: "🌍",
    name: { en: "Social Studies", te: "సాంఘిక శాస్త్రం", hi: "सामाजिक विज्ञान", ur: "سماجیاتی علوم" },
    description: { en: "History, Geography, Political Science, Economics.", te: "చరిత్ర, భూగోళం, రాజకీయ, ఆర్థిక.", hi: "इतिहास, भूगोल, राजनीति, अर्थशास्त्र।", ur: "تاریخ، جغرافیہ، سیاسیات، معاشیات۔" },
    streams: ["History", "Geography", "Political Science", "Economics"], officialWeightageMarks: null, chapters: [],
  },
];

export function getSubject(id: SubjectCode): Subject | undefined { return SUBJECTS.find((s) => s.id === id); }

// ---------------- Telugu alphabet data (factual language knowledge) ----------------
export const TELUGU_VOWELS: { letter: string; name: string; sound: string; translit: string }[] = [
  { letter: "అ", name: "అ", sound: "a", translit: "a" }, { letter: "ఆ", name: "ఆ", sound: "aa", translit: "ā" },
  { letter: "ఇ", name: "ఇ", sound: "i", translit: "i" }, { letter: "ఈ", name: "ఈ", sound: "ee", translit: "ī" },
  { letter: "ఉ", name: "ఉ", sound: "u", translit: "u" }, { letter: "ఊ", name: "ఊ", sound: "oo", translit: "ū" },
  { letter: "ఋ", name: "ఋ", sound: "ru", translit: "ṛ" }, { letter: "ౠ", name: "ౠ", sound: "roo", translit: "ṝ" },
  { letter: "ఌ", name: "ఌ", sound: "lu", translit: "ḷ" }, { letter: "ౡ", name: "ౡ", sound: "loo", translit: "ḹ" },
  { letter: "ఎ", name: "ఎ", sound: "e", translit: "e" }, { letter: "ఏ", name: "ఏ", sound: "ae", translit: "ē" },
  { letter: "ఐ", name: "ఐ", sound: "ai", translit: "ai" }, { letter: "ఒ", name: "ఒ", sound: "o", translit: "o" },
  { letter: "ఓ", name: "ఓ", sound: "oh", translit: "ō" }, { letter: "ఔ", name: "ఔ", sound: "au", translit: "au" },
  { letter: "అం", name: "అం (అనుస్వారం)", sound: "am", translit: "aṁ" },
  { letter: "అః", name: "అః (విసర్గ)", sound: "ah", translit: "aḥ" },
];

export const TELUGU_CONSONANTS: { letter: string; sound: string; translit: string }[] = [
  { letter: "క", sound: "ka", translit: "ka" }, { letter: "ఖ", sound: "kha", translit: "kha" }, { letter: "గ", sound: "ga", translit: "ga" }, { letter: "ఘ", sound: "gha", translit: "gha" }, { letter: "ఙ", sound: "nga", translit: "ṅa" },
  { letter: "చ", sound: "cha", translit: "ca" }, { letter: "ఛ", sound: "chha", translit: "cha" }, { letter: "జ", sound: "ja", translit: "ja" }, { letter: "ఝ", sound: "jha", translit: "jha" }, { letter: "ఞ", sound: "nya", translit: "ña" },
  { letter: "ట", sound: "ta", translit: "ṭa" }, { letter: "ఠ", sound: "tha", translit: "ṭha" }, { letter: "డ", sound: "da", translit: "ḍa" }, { letter: "ఢ", sound: "dha", translit: "ḍha" }, { letter: "ణ", sound: "na", translit: "ṇa" },
  { letter: "త", sound: "ta", translit: "ta" }, { letter: "థ", sound: "tha", translit: "tha" }, { letter: "ద", sound: "da", translit: "da" }, { letter: "ధ", sound: "dha", translit: "dha" }, { letter: "న", sound: "na", translit: "na" },
  { letter: "ప", sound: "pa", translit: "pa" }, { letter: "ఫ", sound: "pha", translit: "pha" }, { letter: "బ", sound: "ba", translit: "ba" }, { letter: "భ", sound: "bha", translit: "bha" }, { letter: "మ", sound: "ma", translit: "ma" },
  { letter: "య", sound: "ya", translit: "ya" }, { letter: "ర", sound: "ra", translit: "ra" }, { letter: "ఱ", sound: "rra", translit: "ṟa" }, { letter: "ల", sound: "la", translit: "la" }, { letter: "వ", sound: "va", translit: "va" },
  { letter: "శ", sound: "sha", translit: "śa" }, { letter: "ష", sound: "sha", translit: "ṣa" }, { letter: "స", sound: "sa", translit: "sa" }, { letter: "హ", sound: "ha", translit: "ha" }, { letter: "ళ", sound: "lla", translit: "ḷa" }, { letter: "క్ష", sound: "ksha", translit: "kṣa" }, { letter: "ఱ", sound: "rra", translit: "ṟa" },
];

// Vowel signs (గుణింతాలు / మాత్రలు) appended to consonants.
export const TELUGU_VOWEL_SIGNS: { sign: string; vowel: string; example: string; note: string }[] = [
  { sign: "(none)", vowel: "అ", example: "క + అ = క", note: "inherent 'a'; no mark" },
  { sign: "ా", vowel: "ఆ", example: "క + ఆ = కా", note: "adds 'aa'" },
  { sign: "ి", vowel: "ఇ", example: "క + ఇ = కి", note: "adds 'i'" },
  { sign: "ీ", vowel: "ఈ", example: "క + ఈ = కీ", note: "adds 'ee'" },
  { sign: "ు", vowel: "ఉ", example: "క + ఉ = కు", note: "adds 'u'" },
  { sign: "ూ", vowel: "ఊ", example: "క + ఊ = కూ", note: "adds 'oo'" },
  { sign: "ృ", vowel: "ఋ", example: "క + ఋ = కృ", note: "adds 'ru'" },
  { sign: "ె", vowel: "ఎ", example: "క + ఎ = కె", note: "adds 'e'" },
  { sign: "ే", vowel: "ఏ", example: "క + ఏ = కే", note: "adds 'ae'" },
  { sign: "ై", vowel: "ఐ", example: "క + ఐ = కై", note: "adds 'ai'" },
  { sign: "ొ", vowel: "ఒ", example: "క + ఒ = కొ", note: "adds 'o'" },
  { sign: "ో", vowel: "ఓ", example: "క + ఓ = కో", note: "adds 'oh'" },
  { sign: "ౌ", vowel: "ఔ", example: "క + ఔ = కౌ", note: "adds 'au'" },
  { sign: "ం", vowel: "అం", example: "క + అం = కం", note: "anusvaram" },
  { sign: "ః", vowel: "అః", example: "క + అః = కః", note: "visarga" },
  { sign: "్", vowel: "(none)", example: "క + ్ = క్", note: "virāma/halant: removes inherent vowel" },
];

// గుణింతాలు table for a sample consonant క + each vowel.
export const GUNINTHALU_EXAMPLE = TELUGU_VOWEL_SIGNS.map((v) => ({ combo: v.example, sound: v.vowel, note: v.note }));

// ---------------- Foundation Maths sequence (safe starter content) ----------------
export const FOUNDATION_MATH_TOPICS = [
  "Number recognition", "Counting", "Addition", "Subtraction", "Multiplication", "Division", "Multiplication tables",
  "Fractions", "Decimals", "Integers", "Rational numbers", "Basic arithmetic", "Variables and constants", "Basic algebra",
];

// ---------------- Starter lesson builder ----------------
export function starterLesson(opts: {
  id: string; topicId: string; title: string; simple: string; why?: string; realLife?: string;
  visual?: string; formulas?: FormulaCard[]; solved?: { problem: string; steps: string[]; answer: string }[];
  easy?: Question[]; board?: Question[]; pyq?: Question[]; memoryTips?: string[]; commonMistakes?: string[]; keyTerms?: Lesson["keyTerms"];
}): Lesson {
  return {
    id: opts.id, topicId: opts.topicId,
    title: { en: opts.title },
    simpleExplanation: opts.simple, whyNeeded: opts.why, realLifeExample: opts.realLife, visualExplanation: opts.visual,
    keyTerms: opts.keyTerms ?? [],
    sections: [
      { kind: "concept", title: "What it means", body: opts.simple },
      ...(opts.why ? [{ kind: "why" as const, title: "Why it is needed", body: opts.why }] : []),
      ...(opts.realLife ? [{ kind: "real-life" as const, title: "Real-life example", body: opts.realLife }] : []),
      ...(opts.visual ? [{ kind: "visual" as const, title: "Picture it", body: opts.visual }] : []),
    ],
    formulas: opts.formulas ?? [],
    solvedExamples: opts.solved ?? [],
    easyPractice: opts.easy ?? [],
    boardQuestions: opts.board ?? [],
    previousYearQuestions: opts.pyq ?? [],
    shortTest: opts.easy ? opts.easy.slice(0, 3) : [],
    memoryTips: opts.memoryTips ?? [],
    commonMistakes: opts.commonMistakes ?? [],
    estimatedMinutes: 30, difficulty: "easy",
    source: { kind: "starter", note: "Starter content, not official. Replace with uploaded official syllabus/textbook." },
    audioText: opts.simple,
  };
}

export function starterQuestion(q: Partial<Question> & { text: string; answer: string; subjectId: SubjectCode }): Question {
  return {
    id: q.id ?? "starter-" + Math.random().toString(36).slice(2, 9),
    type: q.type ?? "short", marks: q.marks ?? 1, difficulty: q.difficulty ?? "easy",
    source: "starter", explanation: q.explanation ?? "", ...q,
  };
}

// ---------------- seed foundational content ----------------
export function seedFoundationMaths(): Chapter[] {
  const chapters: Chapter[] = [];
  const add = (id: string, number: number, title: string, simple: string, extra?: Partial<Parameters<typeof starterLesson>[0]>) => {
    const topicId = id + "-t1";
    chapters.push({
      id, subjectId: "maths", number, title: { en: title }, official: false, difficulty: "easy",
      topics: [{ id: topicId, chapterId: id, title: { en: title }, order: 1, lessons: [starterLesson({ id: id + "-l1", topicId, title, simple, ...extra })] }],
    });
  };

  add("found-numbers", 1, "Number recognition", "Numbers are symbols that tell us 'how many'. 0 means nothing, 1 means one, 2 means two... You read and write numbers every day, like your age or a phone number.", {
    realLife: "Counting apples in a basket, days in a week, or pages in a book.",
    visual: "0 1 2 3 4 5 6 7 8 9 are the ten digits. Bigger numbers are built from these ten.",
  });
  add("found-add", 2, "Addition", "Addition means putting things together and finding the total. 2 + 3 = 5 because two and three make five.", {
    realLife: "You have 2 mangoes and get 3 more — you now have 5.", why: "To find totals: total money, total marks, total distance.",
    solved: [{ problem: "7 + 5 = ?", steps: ["Start at 7.", "Count on 5: 8, 9, 10, 11, 12.", "Answer is 12."], answer: "12" }],
    easy: [starterQuestion({ text: "4 + 3 = ?", answer: "7", subjectId: "maths", explanation: "Put 4 and 3 together: 7." }), starterQuestion({ text: "9 + 1 = ?", answer: "10", subjectId: "maths" })],
  });
  add("found-sub", 3, "Subtraction", "Subtraction means taking away and finding what is left. 5 − 2 = 3.", {
    realLife: "You have 5 sweets and eat 2 — 3 are left.", why: "To find what remains, or the difference between two amounts.",
    solved: [{ problem: "10 − 4 = ?", steps: ["Start at 10.", "Take away 4: 9, 8, 7, 6.", "Answer is 6."], answer: "6" }],
  });
  add("found-mul", 4, "Multiplication", "Multiplication is repeated addition. 3 × 4 means 3 added four times: 3+3+3+3 = 12.", {
    realLife: "4 packets with 3 pencils each = 12 pencils.", why: "Faster counting of equal groups.",
    memoryTips: ["Learn tables 2 to 20.", "a × b = b × a.", "Anything × 0 = 0.", "Anything × 1 = itself."],
  });
  add("found-div", 5, "Division", "Division means sharing equally. 12 ÷ 3 = 4 because 12 shared into 3 groups gives 4 in each.", {
    realLife: "12 sweets shared among 3 friends = 4 each.", why: "To split things equally or find how many groups.",
    commonMistakes: ["Dividing by zero is not allowed.", "Remember remainder when not exact."],
  });
  add("found-tables", 6, "Multiplication tables", "Tables are shortcuts you memorise so multiplication becomes instant. Learn tables 2 to 20.", { memoryTips: ["Say them aloud.", "a × b = b × a halves the work.", "Practise daily for a week."] });
  add("found-fractions", 7, "Fractions", "A fraction shows part of a whole. 1/2 is one of two equal parts. Top = numerator, bottom = denominator.", { realLife: "Half a pizza; 3/4 of a tank.", visual: "Draw a circle, split into equal parts, shade some." });
  add("found-decimals", 8, "Decimals", "Decimals write parts of a whole using a decimal point. 0.5 = 1/2. Digits after the point are tenths, hundredths…", { realLife: "₹10.50; 1.75 km." });
  add("found-integers", 9, "Integers", "Integers are whole numbers including negatives and zero: … −2, −1, 0, 1, 2 …. −5 means 5 below zero.", { realLife: "Temperature below zero; profit/loss." });
  add("found-rational", 10, "Rational numbers", "A rational number can be written as p/q (q ≠ 0). Integers and fractions are rational. Decimals that repeat or end are rational.", { memoryTips: ["q ≠ 0.", "Every integer is rational."] });
  add("found-variables", 11, "Variables & constants", "A constant is a fixed number (like 2). A variable is a letter (like x) that can stand for any number.", { realLife: "x = number of apples; price is constant." });
  add("found-algebra", 12, "Basic algebra", "Algebra uses letters for numbers and follows the same rules. 2x means 2 × x. We can solve for x.", { solved: [{ problem: "x + 5 = 8", steps: ["We want x alone.", "Subtract 5 from both sides.", "x = 3."], answer: "3" }] });

  // ---- Progressive SSC-level starter topics (clearly NOT official; verify against uploaded syllabus) ----
  const ext = (id: string, number: number, title: string, simple: string, extra?: Partial<Parameters<typeof starterLesson>[0]>) =>
    add(id, number, title, simple, extra);
  ext("found-algexpr", 13, "Algebraic expressions", "An algebraic expression combines numbers, variables and operations, e.g. 3x + 2. No equals sign.", {});
  ext("found-lineq", 14, "Linear equations", "A linear equation is like ax + b = c; the highest power of x is 1. Solve by isolating x on one side.", { solved: [{ problem: "2x + 3 = 7", steps: ["2x = 7 − 3 = 4", "x = 4/2 = 2"], answer: "2" }] });
  ext("found-poly", 15, "Polynomials", "A polynomial is a sum of terms like axⁿ. Degree = highest power. Factorise to find zeros.", {});
  ext("found-quad", 16, "Quadratic equations", "ax² + bx + c = 0 (a ≠ 0). Solve by factoring or the quadratic formula x = [−b ± √(b²−4ac)]/2a. Discriminant D = b²−4ac tells the number of real roots.", {
    formulas: [{ id: "quad", name: "Quadratic formula", expression: "x = [−b ± √(b² − 4ac)] / 2a", meaning: "Solves ax²+bx+c=0", symbols: [{ symbol: "a,b,c", meaning: "coefficients" }, { symbol: "D=b²−4ac", meaning: "discriminant" }], whenToUse: "Any quadratic.", commonMistakes: ["Forgetting ±.", "Sign errors."], source: { kind: "starter" } }],
    solved: [{ problem: "x² − 5x + 6 = 0", steps: ["D = 25 − 24 = 1", "x = [5 ± 1]/2", "x = 3 or x = 2"], answer: "x=2 or x=3" }],
  });
  ext("found-ap", 17, "Arithmetic progression", "An AP adds a constant difference d. nth term aₙ = a + (n−1)d. Sum Sₙ = n/2 [2a + (n−1)d].", { formulas: [{ id: "ap", name: "nth term & sum", expression: "aₙ = a + (n−1)d ; Sₙ = n/2[2a + (n−1)d]", meaning: "AP nth term & sum", symbols: [{ symbol: "a", meaning: "first term" }, { symbol: "d", meaning: "common difference" }], whenToUse: "Sequences with constant difference.", source: { kind: "starter" } }] });
  ext("found-coord", 18, "Coordinate geometry", "Points are (x, y). Distance = √[(x₂−x₁)² + (y₂−y₁)²]. Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2).", {});
  ext("found-geo", 19, "Geometry", "Shapes, angles, lines, triangles, circles. Parallel lines, transversal, congruence & similarity.", {});
  ext("found-tri", 20, "Triangles", "Angles sum to 180°. Similar triangles share angles; sides in proportion. Pythagoras: a² + b² = c² for right triangles.", { formulas: [{ id: "pyth", name: "Pythagoras", expression: "a² + b² = c²", meaning: "right triangle sides", symbols: [{ symbol: "c", meaning: "hypotenuse" }], whenToUse: "Right triangle.", source: { kind: "starter" } }] });
  ext("found-trig", 21, "Trigonometry", "Ratios in a right triangle: sinθ = opp/hyp, cosθ = adj/hyp, tanθ = opp/adj. sin²θ + cos²θ = 1.", { formulas: [{ id: "trig", name: "Trig ratios", expression: "sinθ=opp/hyp ; cosθ=adj/hyp ; tanθ=opp/adj", meaning: "right-triangle ratios", symbols: [{ symbol: "θ", meaning: "angle" }], whenToUse: "Right triangle.", source: { kind: "starter" } }] });
  ext("found-mens", 22, "Mensuration", "Area/volume of shapes. Circle: A=πr², C=2πr. Cylinder volume=πr²h. Surface areas per shape.", {});
  ext("found-stats", 23, "Statistics", "Mean = sum/n. Median = middle. Mode = most frequent. Ogive & cumulative frequency; grouped data.", { formulas: [{ id: "mean", name: "Mean", expression: "mean = (Σx)/n", meaning: "average", symbols: [{ symbol: "n", meaning: "number of items" }], whenToUse: "Average.", source: { kind: "starter" } }] });
  ext("found-prob", 24, "Probability", "Probability = favourable outcomes / total outcomes, 0 ≤ P ≤ 1. P(E) + P(not E) = 1.", { formulas: [{ id: "prob", name: "Probability", expression: "P(E) = favourable/total", meaning: "chance", symbols: [{ symbol: "P", meaning: "probability" }], whenToUse: "Chance of an event.", source: { kind: "starter" } }] });
  // Logarithms — explain basic concept & prerequisites BEFORE properties (never show complicated formula unexplained).
  add("found-log", 25, "Logarithms", "First, powers: 2³ = 8 means 2×2×2 = 8. A logarithm asks the reverse question: 'what power gives this?' log₂ 8 = 3 because 2³ = 8. We need solid +, −, ×, ÷, powers & roots first. THEN properties: log(ab)=log a + log b; log(a/b)=log a − log b; log(aⁿ)=n·log a; logₐ b = (log b)/(log a). logₐ 1 = 0; logₐ a = 1. log₁₀ & natural log ln.", {
    why: "To solve exponential equations and handle very large/small numbers; foundation for growth & science.",
    realLife: "Earthquake scale (Richter), sound (decibels), pH, compound interest.",
    formulas: [{ id: "log-def", name: "Definition", expression: "a^x = b  ⇔  logₐ b = x   (a>0, a≠1, b>0)", meaning: "log is the exponent", symbols: [{ symbol: "a", meaning: "base" }, { symbol: "b", meaning: "number" }, { symbol: "x", meaning: "power" }], whenToUse: "Convert power ↔ log.", commonMistakes: ["log(a+b) ≠ log a + log b.", "base must not be 1."], source: { kind: "starter" } }],
    solved: [{ problem: "Solve 2ˣ = 8", steps: ["Rewrite 8 = 2³.", "2ˣ = 2³ → x = 3.", "(equivalently log₂ 8 = 3)"], answer: "3" }],
    commonMistakes: ["log(a+b) ≠ log a + log b.", "Domain b > 0."],
  });
  return chapters;
}

export type SeedChapter = Chapter;
