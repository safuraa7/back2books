// Complete starter course catalogue for all eight SSC subjects.
// IMPORTANT: these are clearly-labelled STARTER lessons written to be accurate
// and beginner-friendly — they are NOT the official Telangana syllabus or
// textbook. Official uploaded material is the primary source and overrides this.

import { seedFoundationMaths, starterLesson, starterQuestion } from "./content";
import type { Chapter, FormulaCard, Question, SubjectCode } from "./types";

interface LessonOptions {
  why?: string;
  realLife?: string;
  visual?: string;
  formulas?: FormulaCard[];
  solved?: { problem: string; steps: string[]; answer: string }[];
  memoryTips?: string[];
  commonMistakes?: string[];
  keyTerms?: { term: string; meaning: string; transliteration?: string; pronunciation?: string; example?: string }[];
}

function chapter(subjectId: SubjectCode, id: string, number: number, title: string, simple: string, opts: LessonOptions, questions: Question[], difficulty: Chapter["difficulty"] = "easy"): Chapter {
  const topicId = id + "-t1";
  return {
    id, subjectId, number, title: { en: title }, official: false, difficulty,
    topics: [{
      id: topicId, chapterId: id, title: { en: title }, order: 1,
      lessons: [starterLesson({ id: id + "-l1", topicId, title, simple, ...opts, easy: questions })],
    }],
  };
}

function q(subjectId: SubjectCode, id: string, text: string, options: string[], correctIndex: number, explanation: string): Question {
  return starterQuestion({ id, subjectId, text, type: "mcq", options, correctIndex, answer: options[correctIndex], explanation, marks: 1 });
}

function tf(subjectId: SubjectCode, id: string, text: string, answer: "True" | "False", explanation: string): Question {
  return starterQuestion({ id, subjectId, text, type: "true-false", answer, explanation, marks: 1 });
}

/* ------------------------------------------------------------------ */
/* Telugu — zero to SSC                                                */
/* ------------------------------------------------------------------ */

const TELUGU_CHAPTERS: Chapter[] = [
  chapter("telugu", "tel-vowels", 1, "అచ్చులు — Telugu vowels", "Telugu has 16 main vowels (అచ్చులు). A vowel is a sound you can say on its own. Start with అ (a), ఆ (aa), ఇ (i), ఈ (ee). Say each sound slowly, then write the shape while saying it.",
    {
      why: "Every Telugu word is built from vowels and consonants. Without vowels you cannot read or write Telugu.",
      realLife: "Your name, your village, a bus destination — all start with these sounds.",
      visual: "Draw each vowel large. Trace it with your finger three times, then write it five times.",
      keyTerms: [
        { term: "అ", meaning: "a — like the a in 'about'", transliteration: "a", pronunciation: "a", example: "అమ్మ (amma) = mother" },
        { term: "ఆ", meaning: "aa — long a", transliteration: "ā", pronunciation: "aa", example: "ఆవు (aavu) = cow" },
        { term: "ఇ", meaning: "i — short i", transliteration: "i", pronunciation: "i", example: "ఇల్లు (illu) = house" },
        { term: "ఈ", meaning: "ee — long i", transliteration: "ī", pronunciation: "ee", example: "ఈగ (eega) = fly" },
      ],
      memoryTips: ["Say the sound aloud while you write the letter.", "Short vs long: ఇ is quick, ఈ is stretched."],
      commonMistakes: ["Mixing ఇ and ఈ — listen for length.", "Writing the shape without saying the sound."],
    },
    [
      q("telugu", "tel-v1", "Which vowel sounds like 'aa'?", ["అ", "ఆ", "ఇ", "ఈ"], 1, "ఆ is the long 'aa' sound."),
      q("telugu", "tel-v2", "అమ్మ (amma) means…", ["father", "mother", "house", "cow"], 1, "అమ్మ = mother."),
      tf("telugu", "tel-v3", "ఈ is a longer sound than ఇ.", "True", "ఇ is short i; ఈ is long ee."),
    ]),
  chapter("telugu", "tel-consonants", 2, "హల్లులు — Telugu consonants", "Consonants (హల్లులు) need a vowel sound to be pronounced. క is 'ka', గ is 'ga', చ is 'cha'. They are arranged in families: throat sounds, tongue sounds, lip sounds. Learn five at a time.",
    {
      why: "Consonants carry the main meaning of words. Reading Telugu means joining consonants and vowel signs.",
      realLife: "కల (kala) = dream, గడి (gadi) = room, చేయి (cheyi) = hand.",
      keyTerms: [
        { term: "క", meaning: "ka", transliteration: "ka", example: "కల (kala) = dream" },
        { term: "గ", meaning: "ga", transliteration: "ga", example: "గడి (gadi) = room" },
        { term: "చ", meaning: "cha", transliteration: "ca", example: "చేయి (cheyi) = hand" },
        { term: "త", meaning: "ta", transliteration: "ta", example: "తల (tala) = head" },
        { term: "ప", meaning: "pa", transliteration: "pa", example: "పల (pala) = tooth" },
      ],
      memoryTips: ["Learn in families: క ఖ గ ఘ ఙ.", "Touch the place in your mouth where the sound is made."],
      commonMistakes: ["క and గ sound similar to English ears — practise voiced vs voiceless.", "Do not add a strong extra 'a' at the end."],
    },
    [
      q("telugu", "tel-c1", "Which letter is 'ga'?", ["క", "గ", "చ", "త"], 1, "గ = ga."),
      q("telugu", "tel-c2", "చేయి (cheyi) means…", ["leg", "hand", "eye", "ear"], 1, "చేయి = hand."),
    ]),
  chapter("telugu", "tel-guninthalu", 3, "గుణింతాలు — consonant + vowel signs", "A consonant plus a vowel sign makes a new syllable. క + ా = కా (kaa), క + ి = కి (ki), క + ు = కు (ku). The small mark attached to the consonant changes the vowel sound. This table is called గుణింతం.",
    {
      why: "Without vowel signs you can only read bare consonants. Guninthalu unlock almost every Telugu word.",
      realLife: "కి (ki), కు (ku), కో (ko) appear in words like ఇంటికి (to the house), పుస్తకం (book).",
      visual: "Write క in the centre. Around it write కా, కి, కీ, కు, కూ, కె, కే, కొ, కో.",
      formulas: [],
      memoryTips: ["The sign position matters: ి is at the top, ు is at the bottom right.", "Practise one consonant fully before the next."],
      commonMistakes: ["Putting the sign on the wrong side.", "Forgetting the inherent 'a' when no sign is present."],
    },
    [
      q("telugu", "tel-g1", "క + ి = ?", ["క", "కి", "కు", "కా"], 1, "The ి sign gives 'ki'."),
      q("telugu", "tel-g2", "Which is 'ku'?", ["కి", "కు", "కె", "కో"], 1, "ు gives the 'u' sound: కు."),
    ], "medium"),
  chapter("telugu", "tel-words", 4, "Everyday Telugu words", "Build a small word bank before grammar. Learn 10 nouns, 5 verbs and 5 useful phrases. Read each word aloud, write it once, and use it in a sentence.",
    {
      why: "Words are the building blocks of sentences. A small bank lets you speak and read immediately.",
      realLife: "నీళ్ళు (neellu) = water, అన్నం (annam) = rice, ఇల్లు (illu) = house, బడి (badi) = school.",
      keyTerms: [
        { term: "నీళ్ళు", meaning: "water", transliteration: "neellu", example: "నాకు నీళ్ళు కావాలి. = I want water." },
        { term: "అన్నం", meaning: "cooked rice / meal", transliteration: "annam", example: "అన్నం తినండి. = Eat your meal." },
        { term: "బడి", meaning: "school", transliteration: "badi", example: "నేను బడికి వెళ్తాను. = I go to school." },
        { term: "రావాలి", meaning: "come (polite)", transliteration: "raavali", example: "రేపు రావాలి. = Please come tomorrow." },
      ],
      memoryTips: ["Stick labels on objects at home.", "Learn words in pairs: opposite meanings together."],
    },
    [
      q("telugu", "tel-w1", "నీళ్ళు means…", ["rice", "water", "house", "school"], 1, "నీళ్ళు = water."),
      q("telugu", "tel-w2", "బడి means…", ["market", "school", "road", "book"], 1, "బడి = school."),
    ]),
  chapter("telugu", "tel-sentences", 5, "Simple Telugu sentences", "Telugu sentence order is usually Subject + Object + Verb. 'I eat rice' = నేను అన్నం తింటాను. Start with short sentences of 3–5 words. Learn the polite verb endings.",
    {
      why: "Sentences let you answer questions, write answers and speak with confidence.",
      realLife: "నేను బడికి వెళ్తాను. (I go to school.) మీరు ఎలా ఉన్నారు? (How are you?)",
      keyTerms: [
        { term: "నేను", meaning: "I", transliteration: "nenu", example: "నేను చదువుతాను. = I study." },
        { term: "మీరు", meaning: "you (polite)", transliteration: "meeru", example: "మీరు ఎలా ఉన్నారు? = How are you?" },
        { term: "తింటాను", meaning: "eat (I)", transliteration: "tintaanu", example: "నేను అన్నం తింటాను. = I eat rice." },
      ],
      memoryTips: ["Verb goes at the end in Telugu.", "Polite forms use -ారు / -ండి endings."],
      commonMistakes: ["Using English word order (verb in the middle).", "Mixing polite and familiar forms."],
    },
    [
      q("telugu", "tel-s1", "'I go to school' is…", ["నేను బడికి వెళ్తాను.", "బడి నేను వెళ్తాను.", "నేను వెళ్తాను బడికి.", "వెళ్తాను నేను బడికి."], 0, "Telugu order is subject–object–verb."),
      tf("telugu", "tel-s2", "In Telugu the verb usually comes at the end.", "True", "Subject–object–verb is the normal order."),
    ], "medium"),
];

/* ------------------------------------------------------------------ */
/* English                                                             */
/* ------------------------------------------------------------------ */

const ENGLISH_CHAPTERS: Chapter[] = [
  chapter("english", "eng-pos", 1, "Parts of speech", "Every English word belongs to a family: noun (name), pronoun (replaces a noun), verb (action), adjective (describes a noun), adverb (describes a verb), preposition (shows place/time), conjunction (joins), interjection (emotion).",
    {
      why: "You cannot build a correct sentence until you recognise what each word is doing.",
      realLife: "'The **tall** boy **quickly** ate **rice** in the **kitchen**.' — adjective, adverb, verb, noun, preposition.",
      keyTerms: [
        { term: "noun", meaning: "name of a person, place, thing or idea", example: "Sita, Hyderabad, book, honesty" },
        { term: "verb", meaning: "action or state", example: "run, eat, is, seem" },
        { term: "adjective", meaning: "describes a noun", example: "tall, green, honest" },
        { term: "adverb", meaning: "describes a verb/adjective", example: "quickly, very, yesterday" },
      ],
      memoryTips: ["Ask: what is it? (noun) / what is happening? (verb) / what kind? (adjective).", "Many adverbs end in -ly."],
      commonMistakes: ["Calling every -ly word an adverb (friendly is an adjective).", "Confusing pronouns and nouns."],
    },
    [
      q("english", "eng-p1", "In 'She runs quickly', 'quickly' is a…", ["noun", "verb", "adverb", "adjective"], 2, "It tells us how she runs → adverb."),
      q("english", "eng-p2", "Which word is a noun?", ["beautiful", "Hyderabad", "run", "quickly"], 1, "Hyderabad is a place name."),
    ]),
  chapter("english", "eng-tenses", 2, "Tenses made simple", "Tense tells when an action happens. Simple present: habits and facts (She goes). Present continuous: happening now (She is going). Simple past: finished (She went). Simple future: will happen (She will go).",
    {
      why: "Tense errors lose marks in every writing task and make meaning unclear.",
      realLife: "I study every day. I am studying now. I studied yesterday. I will study tomorrow.",
      formulas: [],
      keyTerms: [
        { term: "simple present", meaning: "habits, facts", example: "He plays cricket." },
        { term: "present continuous", meaning: "happening now", example: "He is playing cricket." },
        { term: "simple past", meaning: "finished action", example: "He played cricket." },
        { term: "simple future", meaning: "will happen", example: "He will play cricket." },
      ],
      memoryTips: ["Look for time words: every day, now, yesterday, tomorrow.", "Third person singular takes -s in simple present."],
      commonMistakes: ["'She go' instead of 'She goes'.", "Mixing past and present in one sentence."],
    },
    [
      q("english", "eng-t1", "Choose the correct sentence.", ["She go to school daily.", "She goes to school daily.", "She going to school daily.", "She gone to school daily."], 1, "Third person singular adds -s."),
      q("english", "eng-t2", "'I ___ my homework yesterday.'", ["do", "did", "will do", "am doing"], 1, "Yesterday signals simple past: did."),
    ], "medium"),
  chapter("english", "eng-sentence", 3, "Building clear sentences", "A sentence needs a subject and a verb, and it must express a complete idea. Keep sentences short. Use capital letters at the start and a full stop, question mark or exclamation mark at the end.",
    {
      why: "Clear sentences earn marks in letters, essays and short answers.",
      realLife: "Weak: 'Because rain.' Strong: 'We stayed at home because it was raining.'",
      keyTerms: [
        { term: "subject", meaning: "who/what the sentence is about", example: "The students" },
        { term: "predicate", meaning: "what is said about the subject", example: "are writing a test." },
      ],
      memoryTips: ["One idea per sentence.", "Read it aloud; if you run out of breath, split it."],
      commonMistakes: ["Sentence fragments (no verb).", "Run-on sentences joined by commas."],
    },
    [
      q("english", "eng-s1", "Which is a complete sentence?", ["Because it was raining.", "We stayed at home.", "Running very fast.", "The tall green tree."], 1, "It has a subject and a verb and a complete idea."),
      tf("english", "eng-s2", "Every sentence needs a verb.", "True", "A sentence must say what the subject does or is."),
    ]),
  chapter("english", "eng-writing", 4, "Letters, paragraphs and comprehension", "A formal letter has: sender's address, date, receiver's address, subject, salutation, body, closing and signature. A paragraph has one main idea, supporting sentences and a closing sentence. Comprehension means reading carefully and answering in your own words.",
    {
      why: "Writing and comprehension carry a large share of the English paper.",
      realLife: "Application for leave, complaint letter, notice, essay on pollution.",
      keyTerms: [
        { term: "salutation", meaning: "greeting in a letter", example: "Dear Sir/Madam," },
        { term: "topic sentence", meaning: "the main idea of a paragraph", example: "Trees are essential for life." },
      ],
      memoryTips: ["Plan: point → explain → example → link.", "Underline keywords in the question before writing."],
      commonMistakes: ["Writing one long paragraph for a whole essay.", "Copying the question instead of answering it."],
    },
    [
      q("english", "eng-w1", "A formal letter should begin with…", ["Hey!", "Dear Sir/Madam,", "Hi buddy,", "To my friend"], 1, "Formal letters use a respectful salutation."),
      q("english", "eng-w2", "The main idea of a paragraph is usually in the…", ["last word", "topic sentence", "title only", "punctuation"], 1, "The topic sentence states the main idea."),
    ], "medium"),
];

/* ------------------------------------------------------------------ */
/* Hindi                                                               */
/* ------------------------------------------------------------------ */

const HINDI_CHAPTERS: Chapter[] = [
  chapter("hindi", "hi-vowels", 1, "स्वर — Hindi vowels", "Hindi has 11 vowels: अ आ इ ई उ ऊ ऋ ए ऐ ओ औ (plus अं and अः). Each vowel has an independent form and a short matra form used with consonants. Start by saying and writing अ, आ, इ, ई.",
    {
      why: "Vowels are the base of every Hindi word and are needed for reading and writing.",
      realLife: "अनार (pomegranate), आम (mango), इमली (tamarind).",
      keyTerms: [
        { term: "अ", meaning: "a (short)", example: "अनार = pomegranate" },
        { term: "आ", meaning: "aa (long)", example: "आम = mango" },
        { term: "इ", meaning: "i (short)", example: "इमली = tamarind" },
        { term: "ई", meaning: "ee (long)", example: "ईख = sugarcane" },
      ],
      memoryTips: ["Say the sound while tracing the letter.", "Long vowels take longer to say."],
      commonMistakes: ["Confusing इ and ई.", "Forgetting matras when writing words."],
    },
    [
      q("hindi", "hi-v1", "'आम' means…", ["mango", "apple", "banana", "orange"], 0, "आम = mango."),
      q("hindi", "hi-v2", "Which is a long 'ee' sound?", ["इ", "ई", "उ", "ऊ"], 1, "ई is long ee."),
    ]),
  chapter("hindi", "hi-consonants", 2, "व्यंजन — Hindi consonants", "Hindi consonants are grouped by where the sound is made: क वर्ग (throat), च वर्ग (palate), ट वर्ग (roof), त वर्ग (teeth), प वर्ग (lips). Learn one group at a time: क ख ग घ ङ.",
    {
      why: "Consonants plus matras make words; recognising them is essential for reading.",
      realLife: "कमल (lotus), घर (home), चाय (tea), पानी (water).",
      keyTerms: [
        { term: "क", meaning: "ka", example: "कमल = lotus" },
        { term: "ग", meaning: "ga", example: "गमला = flower pot" },
        { term: "च", meaning: "cha", example: "चाय = tea" },
        { term: "प", meaning: "pa", example: "पानी = water" },
      ],
      memoryTips: ["Practise each varg (group) aloud in order.", "Match the sound to the mouth position."],
    },
    [
      q("hindi", "hi-c1", "'घर' means…", ["school", "home", "market", "road"], 1, "घर = home."),
      q("hindi", "hi-c2", "Which letter is 'cha'?", ["क", "च", "ट", "प"], 1, "च = cha."),
    ]),
  chapter("hindi", "hi-sentences", 3, "सरल वाक्य — simple sentences", "Hindi sentence order is Subject + Object + Verb: मैं चावल खाता हूँ (I eat rice). Learn pronouns मैं, तुम, वह, हम, आप and simple verbs.",
    {
      why: "Short sentences let you speak, write answers and read stories.",
      realLife: "मैं स्कूल जाता हूँ। (I go to school.) आप कैसे हैं? (How are you?)",
      keyTerms: [
        { term: "मैं", meaning: "I", example: "मैं पढ़ता हूँ। = I study." },
        { term: "आप", meaning: "you (polite)", example: "आप कैसे हैं? = How are you?" },
        { term: "खाता हूँ", meaning: "eat (I, masculine)", example: "मैं चावल खाता हूँ। = I eat rice." },
      ],
      memoryTips: ["Verb goes at the end.", "Verb ending changes with gender and politeness."],
      commonMistakes: ["Using English word order.", "Ignoring masculine/feminine verb forms."],
    },
    [
      q("hindi", "hi-s1", "'मैं स्कूल जाता हूँ' means…", ["I go to school.", "I eat rice.", "I read a book.", "I am at home."], 0, "मैं = I, स्कूल = school, जाता हूँ = go."),
      tf("hindi", "hi-s2", "In Hindi the verb usually comes at the end.", "True", "Hindi follows subject–object–verb order."),
    ], "medium"),
];

/* ------------------------------------------------------------------ */
/* Urdu                                                                */
/* ------------------------------------------------------------------ */

const URDU_CHAPTERS: Chapter[] = [
  chapter("urdu", "ur-alphabet", 1, "حروفِ تہجی — Urdu alphabet", "Urdu is written right to left. The alphabet has about 38 letters. Start with ا (alif), ب (be), پ (pe), ت (te), ٹ (tte). Letters change shape slightly depending on whether they join the next letter.",
    {
      why: "Reading and writing Urdu begins with recognising letter shapes and their positions.",
      realLife: "اردو (Urdu), اب (now), باپ (father), پانی (water).",
      keyTerms: [
        { term: "ا", meaning: "alif — 'a' sound", example: "اب = now" },
        { term: "ب", meaning: "be — 'b' sound", example: "باپ = father" },
        { term: "پ", meaning: "pe — 'p' sound", example: "پانی = water" },
        { term: "ت", meaning: "te — soft 't'", example: "تارا = star" },
      ],
      memoryTips: ["Write right to left.", "Learn the four positional forms: beginning, middle, end, isolated."],
      commonMistakes: ["Writing left to right.", "Using the wrong positional form."],
    },
    [
      q("urdu", "ur-a1", "پانی means…", ["father", "water", "star", "now"], 1, "پانی = water."),
      q("urdu", "ur-a2", "Urdu is written…", ["left to right", "right to left", "top to bottom only", "in circles"], 1, "Urdu script runs right to left."),
    ]),
  chapter("urdu", "ur-reading", 2, "Reading and joining letters", "Most Urdu letters join to the next letter. A word is a connected shape with breaks only where the script allows. Practise reading small words aloud: اب، باپ، پانی، تارا. Then copy them.",
    {
      why: "Joining rules turn separate letters into readable words.",
      realLife: "Signboards, newspapers, SMS messages.",
      keyTerms: [
        { term: "اب", meaning: "now", transliteration: "ab" },
        { term: "باپ", meaning: "father", transliteration: "baap" },
        { term: "تارا", meaning: "star", transliteration: "tara" },
      ],
      memoryTips: ["Read one word at a time.", "Copy the whole word, not separate letters."],
    },
    [
      q("urdu", "ur-r1", "باپ means…", ["mother", "father", "brother", "sister"], 1, "باپ = father."),
      tf("urdu", "ur-r2", "Urdu letters always stay separate.", "False", "Most letters join within a word."),
    ]),
  chapter("urdu", "ur-sentences", 3, "Simple Urdu sentences", "Urdu sentence order is Subject + Object + Verb: میں چاول کھاتا ہوں (I eat rice). Learn pronouns میں, تم, وہ, ہم, آپ and common verbs.",
    {
      why: "Sentences let you answer questions and write short paragraphs.",
      realLife: "میں اسکول جاتا ہوں۔ (I go to school.) آپ کیسے ہیں؟ (How are you?)",
      keyTerms: [
        { term: "میں", meaning: "I", example: "میں پڑھتا ہوں۔ = I study." },
        { term: "آپ", meaning: "you (polite)", example: "آپ کیسے ہیں؟ = How are you?" },
        { term: "کھاتا ہوں", meaning: "eat (I, masculine)", example: "میں چاول کھاتا ہوں۔ = I eat rice." },
      ],
      memoryTips: ["Verb at the end.", "Polite forms use آپ."],
    },
    [
      q("urdu", "ur-s1", "میں اسکول جاتا ہوں means…", ["I go to school.", "I eat rice.", "I read a book.", "I am at home."], 0, "میں = I, اسکول = school, جاتا ہوں = go."),
      tf("urdu", "ur-s2", "The Urdu verb usually comes at the end.", "True", "Urdu follows subject–object–verb."),
    ], "medium"),
];

/* ------------------------------------------------------------------ */
/* Physical Science                                                    */
/* ------------------------------------------------------------------ */

const PHYSICAL_CHAPTERS: Chapter[] = [
  chapter("physical-science", "ps-measurement", 1, "Measurement and SI units", "Science measures things. Length is measured in metres (m), mass in kilograms (kg), time in seconds (s), temperature in kelvin (K). The International System (SI) gives every quantity one standard unit.",
    {
      why: "Numericals and experiments fail if units are wrong.",
      realLife: "Your height in cm, weight in kg, fever temperature in °C.",
      formulas: [{ id: "density", name: "Density", expression: "density = mass / volume", meaning: "How much mass is packed into a volume", symbols: [{ symbol: "m", meaning: "mass", unit: "kg" }, { symbol: "V", meaning: "volume", unit: "m³" }], units: "kg/m³", whenToUse: "Comparing how heavy equal volumes are", commonMistakes: ["Using grams with cubic metres without converting."], source: { kind: "starter" } }],
      keyTerms: [
        { term: "SI unit", meaning: "internationally agreed standard unit", example: "metre, kilogram, second" },
        { term: "derived unit", meaning: "unit built from base units", example: "m/s for speed" },
      ],
      memoryTips: ["Use the 'unit ladder': km → m → cm → mm.", "Always write the unit in your answer."],
    },
    [
      q("physical-science", "ps-m1", "The SI unit of mass is…", ["gram", "kilogram", "newton", "litre"], 1, "The SI base unit of mass is the kilogram."),
      q("physical-science", "ps-m2", "Density equals…", ["mass × volume", "mass / volume", "volume / mass", "mass + volume"], 1, "density = mass / volume."),
    ]),
  chapter("physical-science", "ps-motion", 2, "Motion, speed and velocity", "An object is in motion if its position changes with time. Speed = distance ÷ time. Velocity is speed in a stated direction. Acceleration is the change in velocity per second.",
    {
      why: "Motion numericals appear every year and build the base for force and energy.",
      realLife: "A bus covering 60 km in 2 hours has an average speed of 30 km/h.",
      formulas: [
        { id: "speed", name: "Speed", expression: "v = d / t", meaning: "Distance covered per unit time", symbols: [{ symbol: "d", meaning: "distance", unit: "m" }, { symbol: "t", meaning: "time", unit: "s" }, { symbol: "v", meaning: "speed", unit: "m/s" }], units: "m/s", whenToUse: "Any uniform motion problem", example: "d = 100 m, t = 20 s → v = 5 m/s", commonMistakes: ["Forgetting to convert minutes to seconds."], source: { kind: "starter" } },
        { id: "accel", name: "Acceleration", expression: "a = (v − u) / t", meaning: "Change in velocity per second", symbols: [{ symbol: "u", meaning: "initial velocity" }, { symbol: "v", meaning: "final velocity" }, { symbol: "t", meaning: "time" }], units: "m/s²", whenToUse: "Velocity changing at a steady rate", source: { kind: "starter" } },
      ],
      solved: [{ problem: "A car travels 150 m in 10 s. Find its speed.", steps: ["v = d / t", "v = 150 / 10", "v = 15 m/s"], answer: "15 m/s" }],
      keyTerms: [
        { term: "speed", meaning: "distance per unit time" },
        { term: "velocity", meaning: "speed with direction" },
        { term: "acceleration", meaning: "change of velocity per second" },
      ],
      memoryTips: ["Write the formula, substitute, then calculate.", "Check units before calculating."],
      commonMistakes: ["Mixing km and m.", "Calling speed a vector — velocity has direction."],
    },
    [
      q("physical-science", "ps-mo1", "A cyclist covers 60 m in 10 s. Speed is…", ["6 m/s", "60 m/s", "10 m/s", "600 m/s"], 0, "v = 60/10 = 6 m/s."),
      q("physical-science", "ps-mo2", "Velocity differs from speed because it includes…", ["time", "direction", "mass", "temperature"], 1, "Velocity is speed in a stated direction."),
    ], "medium"),
  chapter("physical-science", "ps-force", 3, "Force and Newton's laws", "A force is a push or pull. Newton's first law: an object stays at rest or in uniform motion unless a net force acts. Second law: F = ma. Third law: every action has an equal and opposite reaction.",
    {
      why: "Force explains why things start, stop or change direction.",
      realLife: "Seat belts (first law), pushing a trolley (second law), rocket launch (third law).",
      formulas: [{ id: "fma", name: "Newton's second law", expression: "F = m × a", meaning: "Net force equals mass times acceleration", symbols: [{ symbol: "F", meaning: "force", unit: "N" }, { symbol: "m", meaning: "mass", unit: "kg" }, { symbol: "a", meaning: "acceleration", unit: "m/s²" }], units: "newton (N)", whenToUse: "Finding force, mass or acceleration", example: "m = 2 kg, a = 3 m/s² → F = 6 N", commonMistakes: ["Using weight (N) as mass (kg)."], source: { kind: "starter" } }],
      solved: [{ problem: "Find the force on a 5 kg object accelerating at 2 m/s².", steps: ["F = m × a", "F = 5 × 2", "F = 10 N"], answer: "10 N" }],
      keyTerms: [
        { term: "inertia", meaning: "resistance to change in motion" },
        { term: "net force", meaning: "combined effect of all forces" },
      ],
      memoryTips: ["1 N = 1 kg·m/s².", "Draw arrows for every force before solving."],
      commonMistakes: ["Forgetting to subtract opposing forces.", "Mixing mass and weight."],
    },
    [
      q("physical-science", "ps-f1", "F = ma is Newton's ___ law.", ["first", "second", "third", "zeroth"], 1, "The second law relates force, mass and acceleration."),
      q("physical-science", "ps-f2", "A 4 kg object accelerates at 3 m/s². Force is…", ["7 N", "12 N", "1.33 N", "0.75 N"], 1, "F = 4 × 3 = 12 N."),
    ], "medium"),
  chapter("physical-science", "ps-light", 4, "Reflection of light", "Light travels in straight lines. When it hits a smooth surface it bounces back — reflection. The angle of incidence equals the angle of reflection. A plane mirror forms a virtual, erect, laterally inverted image.",
    {
      why: "Mirrors, periscopes and many exam diagrams depend on the laws of reflection.",
      realLife: "Looking in a mirror, seeing a reflection in still water.",
      formulas: [{ id: "reflection", name: "Law of reflection", expression: "∠i = ∠r", meaning: "Angle of incidence equals angle of reflection", symbols: [{ symbol: "∠i", meaning: "angle of incidence" }, { symbol: "∠r", meaning: "angle of reflection" }], whenToUse: "Plane mirror problems", commonMistakes: ["Measuring angles from the surface instead of the normal."], source: { kind: "starter" } }],
      keyTerms: [
        { term: "normal", meaning: "line perpendicular to the mirror at the point of incidence" },
        { term: "virtual image", meaning: "image that cannot be caught on a screen" },
        { term: "lateral inversion", meaning: "left and right appear swapped" },
      ],
      memoryTips: ["Draw the normal first.", "i = r is for angles measured from the normal."],
      commonMistakes: ["Measuring from the mirror surface.", "Saying a plane mirror forms a real image."],
    },
    [
      q("physical-science", "ps-l1", "The angle of incidence is always ___ the angle of reflection.", ["greater than", "less than", "equal to", "unrelated to"], 2, "That is the law of reflection."),
      tf("physical-science", "ps-l2", "A plane mirror forms a real image.", "False", "It forms a virtual, erect image."),
    ]),
];

/* ------------------------------------------------------------------ */
/* Biological Science                                                  */
/* ------------------------------------------------------------------ */

const BIOLOGY_CHAPTERS: Chapter[] = [
  chapter("biological-science", "bio-cell", 1, "The cell — unit of life", "All living things are made of cells. A cell has a cell membrane, cytoplasm and genetic material. Plant cells also have a cell wall and chloroplasts. Cells → tissues → organs → organ systems → organism.",
    {
      why: "Every chapter in biology — nutrition, respiration, reproduction — starts with the cell.",
      realLife: "Onion peel cells under a microscope; your skin constantly replaces cells.",
      keyTerms: [
        { term: "cell membrane", meaning: "thin boundary that controls what enters and leaves" },
        { term: "nucleus", meaning: "control centre containing genetic material" },
        { term: "chloroplast", meaning: "green structure in plant cells where photosynthesis happens" },
      ],
      memoryTips: ["Cell → tissue → organ → system → organism.", "Plant cell: wall + chloroplast; animal cell: neither."],
      commonMistakes: ["Saying animal cells have a cell wall.", "Confusing nucleus with nucleolus."],
    },
    [
      q("biological-science", "bio-c1", "The basic unit of life is the…", ["tissue", "cell", "organ", "organ system"], 1, "All living things are made of cells."),
      q("biological-science", "bio-c2", "Which is found in plant cells but not animal cells?", ["cell membrane", "cytoplasm", "cell wall", "nucleus"], 2, "Plant cells have a cell wall."),
    ]),
  chapter("biological-science", "bio-nutrition", 2, "Nutrition and photosynthesis", "Green plants make their own food by photosynthesis. They use carbon dioxide, water and sunlight; chlorophyll captures light. Glucose is produced and oxygen is released. Animals cannot make food and depend on plants.",
    {
      why: "Photosynthesis links food, oxygen and energy for almost every living thing.",
      realLife: "Leaves on a sunny day; the oxygen you breathe.",
      formulas: [{ id: "photo", name: "Photosynthesis", expression: "6CO₂ + 6H₂O --light/chlorophyll--> C₆H₁₂O₆ + 6O₂", meaning: "Plants make glucose and release oxygen", symbols: [{ symbol: "CO₂", meaning: "carbon dioxide" }, { symbol: "H₂O", meaning: "water" }, { symbol: "C₆H₁₂O₆", meaning: "glucose" }], whenToUse: "Explaining plant food production", commonMistakes: ["Saying plants use oxygen to make food."], source: { kind: "starter" } }],
      keyTerms: [
        { term: "chlorophyll", meaning: "green pigment that captures light" },
        { term: "stomata", meaning: "tiny pores for gas exchange" },
      ],
      memoryTips: ["Inputs: CO₂ + water + light. Outputs: glucose + oxygen.", "Only green parts photosynthesise."],
      commonMistakes: ["Thinking photosynthesis happens at night.", "Forgetting chlorophyll's role."],
    },
    [
      q("biological-science", "bio-n1", "Photosynthesis releases…", ["carbon dioxide", "oxygen", "nitrogen", "hydrogen"], 1, "Oxygen is released."),
      q("biological-science", "bio-n2", "The green pigment that captures light is…", ["haemoglobin", "chlorophyll", "melanin", "keratin"], 1, "Chlorophyll captures light energy."),
    ]),
  chapter("biological-science", "bio-digestion", 3, "Human digestive system", "Food is broken down mechanically and chemically. The path: mouth → oesophagus → stomach → small intestine → large intestine. Enzymes digest carbohydrates, proteins and fats. Absorption mainly happens in the small intestine.",
    {
      why: "Digestion explains how nutrients reach every cell.",
      realLife: "Chewing rice; the stomach churning food; energy after a meal.",
      keyTerms: [
        { term: "enzyme", meaning: "protein that speeds up digestion" },
        { term: "villi", meaning: "finger-like folds that increase absorption in the small intestine" },
        { term: "bile", meaning: "helps digest fats" },
      ],
      memoryTips: ["Mouth → food pipe → stomach → small intestine → large intestine.", "Small intestine absorbs; large intestine absorbs water."],
      commonMistakes: ["Saying food is absorbed in the stomach.", "Mixing mechanical and chemical digestion."],
    },
    [
      q("biological-science", "bio-d1", "Most nutrient absorption happens in the…", ["mouth", "stomach", "small intestine", "large intestine"], 2, "The small intestine absorbs nutrients."),
      q("biological-science", "bio-d2", "Bile helps digest…", ["proteins", "fats", "vitamins", "water"], 1, "Bile emulsifies fats."),
    ]),
  chapter("biological-science", "bio-ecosystem", 4, "Ecosystem and food chains", "An ecosystem is living things plus their environment. Energy flows from producers → herbivores → carnivores. A food chain shows this path; a food web joins many chains. Decomposers recycle nutrients.",
    {
      why: "Ecosystem questions connect biology with real environmental issues.",
      realLife: "Grass → grasshopper → frog → snake; pond ecosystems.",
      keyTerms: [
        { term: "producer", meaning: "makes its own food (plants)" },
        { term: "consumer", meaning: "eats other organisms" },
        { term: "decomposer", meaning: "breaks down dead matter" },
      ],
      memoryTips: ["Energy decreases at each level (10% rule).", "Arrows point in the direction of energy flow."],
      commonMistakes: ["Reversing food-chain arrows.", "Calling fungi producers."],
    },
    [
      q("biological-science", "bio-e1", "In a food chain, grass is a…", ["consumer", "producer", "decomposer", "carnivore"], 1, "Grass makes its own food."),
      q("biological-science", "bio-e2", "Food-chain arrows show the flow of…", ["water", "energy", "oxygen", "soil"], 1, "Arrows show energy flow."),
    ]),
];

/* ------------------------------------------------------------------ */
/* Social Studies                                                      */
/* ------------------------------------------------------------------ */

const SOCIAL_CHAPTERS: Chapter[] = [
  chapter("social-studies", "soc-freedom", 1, "India's freedom movement — key milestones", "1857: First War of Independence. 1885: Indian National Congress founded. 1919: Jallianwala Bagh massacre. 1930: Dandi March. 1942: Quit India Movement. 1947: Independence. These dates are historical facts; your textbook gives the detailed narrative.",
    {
      why: "Timeline questions and 'describe the movement' answers depend on these milestones.",
      realLife: "National holidays, statues, documentaries and museum exhibits.",
      keyTerms: [
        { term: "1857", meaning: "First War of Independence" },
        { term: "1885", meaning: "Indian National Congress founded" },
        { term: "1930", meaning: "Dandi March (Salt Satyagraha)" },
        { term: "1947", meaning: "India becomes independent" },
      ],
      memoryTips: ["Make a timeline on one page.", "Link each year to one event and one person."],
      commonMistakes: ["Mixing 1857 with 1885.", "Writing 1947 as the year the Constitution was adopted (that is 1950)."],
    },
    [
      q("social-studies", "soc-f1", "The Indian National Congress was founded in…", ["1857", "1885", "1919", "1947"], 1, "The INC was founded in 1885."),
      q("social-studies", "soc-f2", "The Dandi March took place in…", ["1919", "1930", "1942", "1947"], 1, "Gandhi led the Dandi March in 1930."),
    ]),
  chapter("social-studies", "soc-constitution", 2, "The Constitution of India", "The Constitution is the supreme law of India. It was adopted on 26 November 1949 and came into force on 26 January 1950. It guarantees fundamental rights, sets out duties, and divides power between the Union and States.",
    {
      why: "Civics questions on rights, duties and governance come from here.",
      realLife: "Fundamental Rights, voting age, President and Parliament.",
      keyTerms: [
        { term: "26 November 1949", meaning: "Constitution adopted" },
        { term: "26 January 1950", meaning: "Constitution came into force (Republic Day)" },
        { term: "fundamental rights", meaning: "basic rights guaranteed to citizens" },
      ],
      memoryTips: ["Adopted 1949, enforced 1950.", "Remember six fundamental rights categories from your textbook."],
      commonMistakes: ["Saying the Constitution came into force in 1949."],
    },
    [
      q("social-studies", "soc-c1", "The Constitution came into force on…", ["15 August 1947", "26 November 1949", "26 January 1950", "2 October 1950"], 2, "It came into force on 26 January 1950."),
      tf("social-studies", "soc-c2", "The Constitution is the supreme law of India.", "True", "All laws must conform to it."),
    ]),
  chapter("social-studies", "soc-geography", 3, "Maps, latitude and longitude", "Maps show places using a scale and directions. Latitude lines run east–west and measure north–south; longitude lines run north–south and measure east–west. The Equator is 0° latitude; the Prime Meridian is 0° longitude.",
    {
      why: "Map reading and coordinates are regular geography questions.",
      realLife: "GPS, weather maps, railway maps.",
      keyTerms: [
        { term: "latitude", meaning: "distance north or south of the Equator" },
        { term: "longitude", meaning: "distance east or west of the Prime Meridian" },
        { term: "scale", meaning: "ratio between map distance and real distance" },
      ],
      memoryTips: ["Latitude = flat lines (like a ladder).", "Longitude = long up-down lines."],
      commonMistakes: ["Swapping latitude and longitude.", "Forgetting to use the map scale."],
    },
    [
      q("social-studies", "soc-g1", "The Equator is at ___ latitude.", ["0°", "23.5°", "90°", "180°"], 0, "The Equator is 0° latitude."),
      q("social-studies", "soc-g2", "Lines of longitude measure distance…", ["north–south", "east–west", "up–down", "in circles"], 1, "Longitude measures east–west of the Prime Meridian."),
    ]),
  chapter("social-studies", "soc-economy", 4, "Indian economy — basic ideas", "An economy produces and distributes goods and services. Sectors: primary (farming, mining), secondary (manufacturing), tertiary (services). GDP measures the value of goods and services produced. Agriculture still employs a large share of Indians.",
    {
      why: "Economics questions ask you to classify activities and explain development.",
      realLife: "A farmer (primary), a factory (secondary), a teacher or bank (tertiary).",
      keyTerms: [
        { term: "primary sector", meaning: "natural resources: farming, fishing, mining" },
        { term: "secondary sector", meaning: "manufacturing and construction" },
        { term: "tertiary sector", meaning: "services such as education, health, banking" },
      ],
      memoryTips: ["Primary = raw, secondary = make, tertiary = serve.", "GDP = total value produced in a year."],
      commonMistakes: ["Calling a factory worker 'primary'.", "Confusing GDP with income of one person."],
    },
    [
      q("social-studies", "soc-e1", "Farming belongs to the…", ["primary sector", "secondary sector", "tertiary sector", "quaternary sector"], 0, "Farming uses natural resources directly."),
      q("social-studies", "soc-e2", "Banking is part of the…", ["primary sector", "secondary sector", "tertiary sector", "agricultural sector"], 2, "Banking is a service."),
    ]),
];

/* ------------------------------------------------------------------ */
/* Catalogue helpers                                                   */
/* ------------------------------------------------------------------ */

const CATALOGUE: Record<SubjectCode, Chapter[]> = {
  maths: seedFoundationMaths(),
  telugu: TELUGU_CHAPTERS,
  english: ENGLISH_CHAPTERS,
  hindi: HINDI_CHAPTERS,
  urdu: URDU_CHAPTERS,
  "physical-science": PHYSICAL_CHAPTERS,
  "biological-science": BIOLOGY_CHAPTERS,
  "social-studies": SOCIAL_CHAPTERS,
};

export function chaptersFor(subjectId: SubjectCode): Chapter[] {
  return CATALOGUE[subjectId] ?? [];
}

export function allChapters(): Chapter[] {
  return (Object.keys(CATALOGUE) as SubjectCode[]).flatMap((s) => CATALOGUE[s]);
}

export function findChapter(subjectId: string, chapterId: string): Chapter | undefined {
  return chaptersFor(subjectId as SubjectCode).find((c) => c.id === chapterId);
}

export function findChapterById(chapterId: string): Chapter | undefined {
  return allChapters().find((c) => c.id === chapterId);
}

export function chapterCount(subjectId: SubjectCode): number {
  return chaptersFor(subjectId).length;
}

export function totalChapterCount(): number {
  return allChapters().length;
}

/** Course card theme (original Back2Books palette, not copied from any brand). */
export const COURSE_THEME: Record<SubjectCode, { gradient: string; soft: string; text: string }> = {
  maths: { gradient: "from-indigo-500 via-blue-500 to-sky-400", soft: "bg-indigo-50", text: "text-indigo-700" },
  telugu: { gradient: "from-amber-500 via-orange-500 to-rose-400", soft: "bg-amber-50", text: "text-amber-700" },
  english: { gradient: "from-sky-500 via-cyan-500 to-teal-400", soft: "bg-sky-50", text: "text-sky-700" },
  hindi: { gradient: "from-rose-500 via-pink-500 to-fuchsia-400", soft: "bg-rose-50", text: "text-rose-700" },
  urdu: { gradient: "from-emerald-500 via-teal-500 to-cyan-400", soft: "bg-emerald-50", text: "text-emerald-700" },
  "physical-science": { gradient: "from-violet-500 via-purple-500 to-indigo-400", soft: "bg-violet-50", text: "text-violet-700" },
  "biological-science": { gradient: "from-lime-500 via-green-500 to-emerald-400", soft: "bg-green-50", text: "text-green-700" },
  "social-studies": { gradient: "from-orange-500 via-amber-500 to-yellow-400", soft: "bg-orange-50", text: "text-orange-700" },
};
