# Telangana SSC Success

**A complete, free, AI-powered personalised Telangana SSC (Class 10) learning & examination-preparation platform.**

> Core philosophy: **"Start from zero. Understand everything. Remember what you learn. Prepare confidently."**

Built for students with **6–7 years of educational gaps**, forgotten foundations, little/no Telugu, or struggling English. Nothing is assumed known. No shame. ~2 hours/day. **MY 60-DAY SSC SUCCESS JOURNEY.**

It is **not** a generic educational website: it behaves like a personal teacher, tutor, revision assistant and examination coach, grounded in **officially uploaded materials**.

---

## What it does

| Area | Feature |
|---|---|
| **60-Day Programme** (`/my-60-day`) | Realistic **120-min/day** timetable; 4 stages (Days 1–7 foundation+diagnostic, 8–30 concepts+syllabus, 31–45 exam practice, 46–60 revision+mocks); adjustable structure; personalised from remaining time, exam date, difficulty, **official weightage**, **previous-paper analysis**, diagnostics, weak areas; **catch-up & rest**; never overloads; honest disclaimers (no promised score/mastery). |
| **Onboarding** (`/onboarding`) | Optional, skippable. Exam, days remaining, subjects, best language, daily time, difficult subjects, studied chapters + **short per-subject diagnostic** → individual learning profile + plan. **Guest access**. |
| **Multilingual** | Interface / **teaching** / **study** language independent. **English · Telugu · Hindi · Urdu**. **RTL for Urdu**. Correct Unicode **Noto** fonts. Natural (not word-for-word) explanations; original terminology preserved; provider-pluggable translation. |
| **Foundation School** (`/foundation-school`) | **Maths from absolute zero** (number recognition→addition→subtraction→multiplication→division→tables→fractions→decimals→integers→rational→algebra…); **English basics**; **తెలుగు Zero-to-SSC** (అచ్చులు, హల్లులు, pronunciation, audio, గుణింతాలు, translit, examples, reading/writing); reading & writing. |
| **Subjects** (`/subjects`, `/learn`) | A separate complete course per prescribed subject: **Mathematics, Telugu, English, Hindi, Urdu, Physical Science, Biological Science, Social Studies (History/Geography/Political Science/Economics)**. Curriculum hierarchy **Academic Year → Board → Subject → Chapter → Topic → Lesson → Practice → Assessment → Revision**. |
| **Lessons** | Every concept: simple explanation · why needed · real-life example · visual · step-by-step solved examples · **formulas** (meaning, symbols, units, when to use, example, common mistakes) · easy→hard practice · textbook questions · previous-year · short test · memory tips · audio. Never shows a complicated formula without explaining it. |
| **AI Personal Teacher** (`/teacher`, `/api/teacher`) | "My Personal Teacher". Explain, solve maths, simplify, formulas, diagrams, history, short/revision notes, important questions, quizzes, incorrect answers, answer writing, vocabulary, **translate**. Modes: **teach-from-zero · simple · examples · step-by-step · diagram · board · short-notes · test-understanding**. **"I still don't understand" → different approach**, not repetition. **RAG** over approved library + uploads; **cites** source; **never invents** facts/official info; marks official vs AI; honest uncertainty; adapts level. |
| **Math solver** (`lib/math.ts`) | Safe **non-eval** recursive-descent engine; **step-by-step**; order-of-operations; fractions/decimals/integers; percentages; **linear** & **quadratic** solving; powers/roots; **validates** results. No code injection. |
| **Camera & Upload** (`/camera`, `/api/documents`) | Camera capture; photos; handwritten/printed notes; PDF; previous papers; maths problems; diagrams; written answers. **OCR** (tesseract.js, provider hook); **PDF text extraction** (pdfjs-dist); unclear-image prompt; original kept; actions (explain/solve/simplify/translate/notes/Q&A/quiz/diagram/formulas/chapter/**check answer**/memorise). File type + size validation; safe names; nothing executed. |
| **Previous-Year Analyser** (`/previous-papers`, `/api/analyze-papers`, `lib/pyq.ts`) | Admin uploads papers/model papers/answer keys/marking schemes. Auto-extract & organise by subject/chapter/topic/year/type/marks. Repeated questions + concepts; frequent topics/chapters; diagrams; formulas; short/long patterns; **official weightage (separate) vs historical frequency vs teacher vs AI**; insufficient-evidence; **no fabrication; no "guaranteed"**; actual year+source. |
| **Test Centre** (`/tests`) | Daily · topic · chapter · subject · weekly · previous-year · full **mock** · **timed**. Official marking scheme where available. Results: marks, correct/incorrect/unanswered, solutions, topic performance, weak areas, revision; **generates practice from mistakes**. |
| **Answer-Writing Trainer** (`/answer-trainer`, `/api/answer-check`, `lib/ai/answer-grade.ts`) | 1/2-mark · short · long · definition · difference · explanation · diagram · mathematical · letter · paragraph · essay. Weak→improved. Type or **upload handwritten**. AI estimate on accuracy/completeness/keywords/structure/grammar/missing + improved answer. **Clearly educational estimate, not official examiner**; official scheme separate. |
| **Mistake Notebook** | Auto-save incorrect answer + correct explanation + concept + recommended lesson + scheduled re-practice + revision. No shame. |
| **Smart Revision** (`/revision`, `lib/srs.ts`) | **Active recall · spaced repetition (SM-2) · retrieval · interleaving · worked examples · progressive difficulty · dual coding · immediate feedback**. Cards: formula/vocabulary/definition/Q&A/fill-blank/match/MCQ/TF/diagram-label/timeline. Forgotten→sooner. **Retention measured after days**. Re-queues wrong answers. |
| **Games** (`/games`) | Maths (add/multiply, equation, formula match, find-mistake, number puzzle); language (Telugu recognition, vocab match, grammar, word formation); science (label body, identify, match formulas, process, symbols); social (dates↔events, timeline, personalities, concepts). Points, achievements, streaks; no punishment. |
| **Video/Audio/Visual** | Provider-agnostic hooks; **Web Speech TTS** (Telugu `te-IN`, etc.) + **playback speed**; speech-to-text; text alternatives; labelled diagrams; offline caching. (Short videos integrate via admin `videos-extra`.) |
| **Dashboard** (`/progress`) | Welcome · countdown · today's 2h · completed/pending · subject/chapter · weak topics · quiz scores · revision · upcoming · mock · streak · progress. **Success measurement** (not just time/lessons opened). |
| **Guest + Accounts** (`/settings`, `/api/auth`) | Guest by default. Optional free account: **scrypt** password hashing, httpOnly **secure sessions**, consent, **export** & **deletion**. Saves progress/notes/schedules/quiz/revision/uploads. No mandatory personal info. |
| **Admin** (`/admin`, `/api/documents`, `/api/content`) | Upload official textbooks/syllabus/workbooks/notebooks/papers/answer keys; add/edit chapters/lessons/questions/diagrams/videos/audio; correct AI; review extracted; manage academic years/languages/subjects; exam info; **per-academic-year/board tagging, never mixed**; **indexed**; admin auth (`ADMIN_SETUP_KEY` or admin session). |
| **Content accuracy & safety** | Official uploads are **primary source**; **RAG + citations**; **never invent** PYQs/weightage; validate maths; check science; official vs AI clear; uncertain flagged; no silent syllabus change; **correct academic year**; clarify unclear; protect data; validate uploads; secure storage; **server-only API keys**; **rate limiting**; age-appropriate privacy + Indian data-protection considerations. |
| **Search** (`/api/search`) | Chapters, concepts, questions, formulas, definitions, documents; prominent **"What do you want to understand today?"**. |

---

## Technical architecture

**Frontend:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Noto (Telugu/Devanagari/Urdu/Latin). **Mobile-first, responsive, accessible** (WCAG-friendly: focus, labels, RTL, large-text/high-contrast/reduce-motion/dyslexia, skip link, keyboard), **lightweight, low-bandwidth**, **offline service worker** caching.

**Backend:** Next.js server **API routes** (Node). Modular `lib/`:

- `lib/ai/provider.ts` — **pluggable LLM provider** (`LLMProvider`); OpenAI-compatible HTTP; offline `LocalTeacherProvider`. **Secrets server-only.** Change provider without rebuilding.
- `lib/ai/teacher.ts`, `retrieve.ts` (**RAG** + inverted index + **never mix academic years**), `answer-grade.ts`, `translate.ts`.
- `lib/math.ts`, `lib/srs.ts`, `lib/planner.ts`, `lib/pyq.ts`, `lib/grade.ts`, `lib/questionbank.ts`, `lib/search.ts`.
- `lib/docs.ts` (secure upload validation, PDF/OCR, chunking/indexing), `lib/store.ts` (**Store** interface; embedded JSON default; **PostgreSQL** schema in `db/schema.sql` + adapter hook), `lib/auth.ts`, `lib/ratelimit.ts`.
- `lib/content.ts` (curriculum + **clearly-labelled starter** content; official content overrides; **never fabricates official chapters/weightage**).

**Database:** zero-config embedded store for local; **PostgreSQL** production schema (`db/schema.sql`). **Storage:** local secure uploads dir (Supabase Storage / object storage adapter hook). **Auth:** optional (Supabase Auth or equivalent adapter). **AI/OCR/TTS/STT:** provider hooks. **Android-ready:** same backend + content APIs.

**Persistence model:** `Academic Year → Board → Subject → Chapter → Topic → Lesson → Practice → Assessment → Revision`; `progress_events`, `mistakes`, `flashcards`, `study_plans`, `assessments`, `documents`, `doc_chunks`. See `lib/types.ts` + `db/schema.sql`.

---

## Run locally

```bash
npm install
cp .env.example .env.local   # optional; everything works offline with no keys
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
npm run lint
npm test                     # node --test tests/ (43 tests)
```

**No API keys required** to run. Without an LLM provider, an offline source-grounded teacher runs. Set `LLM_*` (server-only) for a hosted LLM; set `TESSDATA_PATH`/`OCR_PROVIDER_URL` for offline OCR.

---

## Official content (primary source of truth)

The platform ships **clearly-labelled starter content** so students can start immediately. **It does not fabricate official Telangana SSC chapters, marks weightage, syllabus changes, or previous-year questions.** Upload the **official Telangana SSC syllabus + academic-year textbooks + workbooks + notebooks + previous-year papers + answer keys + marking schemes** in **Admin** for your **academic year**. Everything is tagged per academic year/board, indexed, reviewed, and **never mixed across syllabus versions**. Chapter lists/weightage populate from official sources; nothing official is invented. AI explanations are marked separately.

---

## Honesty & safety (built in)

No hallucination; cite sources; mark uncertainty; official vs AI-generated; no guaranteed questions; no fabricated weightage; validated maths; AI feedback = **educational estimate, not official examiner**; no shame; **nothing sold; completely free for students**; data minimisation, consent, export, deletion, secure auth, server-only secrets, rate limiting, safe file handling, no executing uploads, academic-year isolation.

---

## Suggested next (scaling)

PostgreSQL adapter; Supabase Auth/Storage; pgvector embeddings RAG; dedicated OCR/vision service; TTS/STT provider; video CDN; PWA/Android wrapper; Postgres full-text; Redis rate limiting; analytics; official Telangana content import.
