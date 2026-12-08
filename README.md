# Back2Books — Telangana SSC Class 10

**A free, source-grounded learning platform for Telangana SSC Class 10.** Eight courses, a 60-day plan, an AI personal teacher, Memory Lab, tests, games, previous-paper analysis and a secure admin content pipeline — built for students who need to start from zero.

> **Honesty first:** the built-in lessons are clearly labelled **starter content**. They are not the official Telangana syllabus or textbooks. Upload the official syllabus, textbooks, papers and marking schemes in **Admin** for your academic year; those become the primary sources for the AI teacher.

---

## What is implemented

### Student experience

| Area | What works |
|---|---|
| **Dashboard** (`/`) | Greeting/account name, search, continue-learning card, today's target and schedule, countdown, streak, chapter progress, quiz average, course grid, 60-day progress, Memory Lab due count, achievements, quick tools. |
| **Courses** (`/subjects`, `/learn`) | Eight subject courses: Mathematics, Telugu, English, Hindi, Urdu, Physical Science, Biological Science, Social Studies. Course cards with progress, chapter lists, lesson pages, prev/next navigation and completion tracking. |
| **Lessons** | Beginner explanation, why it matters, real-life example, visual, key terms, formulas, solved examples, practice, board-style and previous-year questions, memory tips, common mistakes, text-to-speech. |
| **Telugu from zero** | Vowels, consonants, vowel signs (గుణింతాలు), pronunciation, transliteration, examples and reading/writing practice. |
| **60-day planner** (`/my-60-day`) | Four stages, adjustable daily minutes, realistic block lengths, day selector, tickable study blocks, catch-up redistribution, rest day, progress and personalisation notes. It sequences the built-in starter chapters across all subjects. |
| **AI Personal Teacher** (`/teacher`) | Source-grounded answers from uploaded material, citations (document, chapter, page where available), strict refusal when no relevant source exists, conversation history for follow-ups, 10 modes including teach-from-zero, simple, examples, step-by-step, board, short notes, practice questions, memorise, summarise and test-understanding. |
| **Memory Lab** (`/revision`) | SM-2 spaced repetition, confidence grading (Again/Hard/Good/Easy), 40 seed cards across subjects, custom cards, subject filters, measured retention, mistake notebook, weak-topic drills and a mnemonic helper. |
| **Tests** (`/tests`) | Daily, topic, chapter, subject, weekly, PYQ and mock sets; timed mode; auto-graded objective questions; explanations; weak areas; mistake notebook. |
| **Games** (`/games`) | Working maths, language, science and social-studies games with points, feedback and study-day tracking. |
| **Camera & upload** (`/camera`) | Camera capture or file upload; server-side PDF text extraction or OCR; the extracted text is sent with the request and used as an explicitly **student-provided, non-official** source for the teacher. It is not persisted in the official library. |
| **Previous papers** (`/previous-papers`) | Analyses uploaded papers by year, subject, chapter and question type; shows repeated questions and insufficient-evidence states rather than inventing weightage. |
| **Answer trainer** (`/answer-trainer`) | Board-style answer practice with keyword/structure feedback and a clear "educational estimate, not an official examiner" disclaimer. |
| **Progress** (`/progress`) | Streak, completed chapters, quiz results, weak topics, revision and success metrics. |
| **Languages & access** | English, Telugu, Hindi and Urdu interface/teaching/study language settings, RTL Urdu, Noto fonts, large text, high contrast, reduced motion, dyslexia-friendly font, keyboard focus and mobile-first navigation. |
| **Offline shell** | A production service worker caches the app shell and page fallbacks; API requests and admin pages are never cached. In development the worker is unregistered so hot reloads are not hidden. |

### Admin, storage and RAG

- **Real admin auth:** scrypt password hashing, httpOnly session cookies, server-side sessions, one-time first-admin bootstrap with `ADMIN_SETUP_KEY`, rate limiting and same-origin checks on state-changing requests.
- **One-time setup:** any production build requires `ADMIN_SETUP_KEY`. Only during local development (`npm run dev`) on localhost, when no admin exists and no key is configured, bootstrap is allowed for developer convenience.
- **Upload console** (`/admin`): drag/drop, file preview, progress display, metadata (kind, title, academic year, subject, chapter, language, paper year, exam name), library search/filter, view/download, reprocess, replace, delete and review status.
- **Secure pipeline:** type/size validation, persistent original storage, UTF-8/BOM handling, page-aware chunking, deterministic local embeddings, hybrid lexical/vector retrieval, citations and a strict no-source guard.
- **Persistence adapters:** embedded JSON files (`DATA_DIR`) for zero-config local use; PostgreSQL (`DATABASE_URL`) for durable metadata/sessions; local disk or Vercel Blob (`BLOB_READ_WRITE_TOKEN`) for original files.
- **Audit trail:** admin upload/update/replace/reprocess/delete actions are recorded in `admin-audit`.
- **Student uploads do not write to the official library.** They are processed in memory and returned to the browser, with rate limiting.

---

## Tech stack

Next.js 16 App Router · React 19 · TypeScript · Tailwind CSS v4 · Node runtime API routes · `pdfjs-dist` for PDF text · `tesseract.js`/optional OCR provider · optional PostgreSQL (`pg`) · optional Vercel Blob REST storage · optional OpenAI-compatible LLM.

The default AI teacher works **without any API key**: it quotes/structures retrieved source chunks and refuses when it cannot find a relevant source. A hosted LLM can be enabled with the `LLM_*` variables.

---

## Run locally

```bash
npm install
cp .env.example .env.local    # optional for local; the app runs without keys
npm run dev                   # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Quality checks:

```bash
npm run lint
npm test
```

### First administrator (local)

1. Open `/admin`.
2. If no administrator exists, choose **Create first admin**.
3. On localhost during `npm run dev`, a setup key is not required when `ADMIN_SETUP_KEY` is unset. In any production build (including `npm start`), the key is mandatory.

For a shared or production environment, set a long random `ADMIN_SETUP_KEY` **before** first setup, create the admin, then keep the key secret. The setup route permanently returns `409` once an administrator exists.

---

## Environment variables

Copy `.env.example` to `.env.local` for local development, or add the values in your hosting dashboard. All secrets are server-only; never prefix them with `NEXT_PUBLIC_`.

| Variable | Required? | Purpose |
|---|---|---|
| `DATA_DIR` | No | Local JSON/file directory. Defaults to `./data`. On Vercel the filesystem is ephemeral/read-only, so use PostgreSQL + Blob instead. |
| `DATABASE_URL` | Production: yes, for durable metadata | PostgreSQL connection string (Neon, Supabase, Vercel Postgres, etc.). The adapter auto-creates the `app_collections` JSONB table. |
| `BLOB_READ_WRITE_TOKEN` | Production: yes, for durable files | Vercel Blob token. Without it, uploads on Vercel fail honestly instead of pretending to persist. |
| `ADMIN_SETUP_KEY` | Production: yes | One-time first-admin setup secret. Verified only on the server. |
| `LLM_BASE_URL` | No | Base URL of an OpenAI-compatible chat-completions API. |
| `LLM_API_KEY` | No | Server-side API key for the LLM. |
| `LLM_MODEL` | No | Model name, e.g. `gpt-4o-mini`. |
| `LLM_PROVIDER_NAME` | No | Label shown for the provider. |
| `OCR_PROVIDER_URL` | No | Optional OCR service accepting multipart `file` and `langs`. |
| `TESSDATA_PATH` | No | Local tesseract traineddata directory for offline OCR. |

There is no `SESSION_SECRET` requirement: sessions are random 256-bit tokens stored server-side and sent in httpOnly cookies.

---

## Database and storage setup

### Option A — local / single server (zero config)

- Set `DATA_DIR` to a writable directory (default `./data`).
- Metadata is stored in JSON collections; originals are stored under `DATA_DIR/uploads`.
- This is durable on a normal server, but **not** on Vercel's serverless filesystem.

### Option B — production on Vercel (recommended)

1. **PostgreSQL** — create a database (Neon, Supabase or Vercel Postgres) and set `DATABASE_URL`.
   - The running adapter creates `app_collections` automatically.
   - `db/schema.sql` is an optional normalized reference schema for future migrations; the current adapter does not require those tables.
2. **Vercel Blob** — create a Blob store in the Vercel dashboard and set `BLOB_READ_WRITE_TOKEN`.
3. Set `ADMIN_SETUP_KEY` to a long random value.
4. Deploy, open `/admin`, and create the first administrator.
5. Upload the official syllabus/textbooks for the correct academic year.

The PostgreSQL adapter stores each collection in one JSONB row and serialises insert/update/remove through transaction-scoped advisory locks, so concurrent sessions and document updates do not overwrite each other. Very large collections or heavy multi-writer traffic are better served by the normalized reference schema; the JSONB adapter is designed for a small-to-medium school deployment.

### Deploy to Vercel

```bash
# from the project root, with the Vercel CLI installed
vercel
# add environment variables in Project → Settings → Environment Variables
vercel --prod
```

Or import the Git repository in Vercel and add the same variables in the dashboard. `next.config.ts` already restricts the Node runtime for PDF/OCR packages via `serverExternalPackages`.

---

## Upload and AI pipeline

1. Admin chooses a PDF, image, TXT/MD/CSV/DOC/DOCX file (max 25 MB) and fills metadata.
2. The original is persisted to local disk or Blob.
3. Text is extracted: PDF text via `pdfjs-dist`, images via tesseract/OCR provider, plain text directly.
4. Text is chunked with chapter/page metadata and embedded with deterministic 320-dim feature hashing.
5. The AI teacher retrieves the best lexical + vector chunks for the student's question and answers only from them, with citations. If nothing relevant is found it says so and does not invent an answer.
6. The admin library shows processing status, chunk counts, review state and the original file.

**Known extraction limitation:** scanned PDFs may need page images/OCR; `.doc`/`.docx` files are accepted for storage but are not text-extracted by the current pipeline.

---

## Official content policy

- Built-in content is **starter content**, not official Telangana material. It is labelled as such throughout the UI.
- The platform does **not** fabricate official chapters, weightage, previous-year questions or marking schemes.
- Official uploads are tagged by academic year, board, subject, chapter and paper year; retrieval never mixes academic years.
- The 60-day planner currently sequences starter chapters. Importing a parsed official syllabus directly into the planner is a known limitation; official material still powers the AI teacher, search and source citations.

---

## Security notes

- Admin mutations call `requireAdmin` and reject cross-site browser requests.
- `ADMIN_SETUP_KEY` is never sent to the browser; it is compared with a constant-time scrypt-based comparison on the server.
- Admin document downloads require an admin session.
- Student camera uploads are rate-limited and processed in memory; they do not enter the official library.
- Uploaded filenames are sanitized, file types/sizes are validated, and uploaded content is never executed.
- Rate limiting is in-memory by default. For multi-instance production, use a shared Redis-backed limiter.
- Student accounts are optional. Guest progress lives in `localStorage`; signed-in progress can be synced through `/api/progress`. There is no email verification or password-reset email flow yet.

---

## Known limitations / next steps

- The starter catalogue has **52 chapters across eight subjects**, not the full official syllabus. Upload official books to ground the AI teacher.
- Local embeddings are deterministic feature hashing, not a hosted semantic embedding model. Retrieval is good for keyword/topic matching; a provider-backed embedding adapter is the next upgrade.
- The planner does not yet parse an uploaded official syllabus into its day-by-day queue.
- Vercel serverless functions have a request-body limit (about 4.5 MB) that is lower than the app's 25 MB validation limit. For large textbooks on Vercel, use the Blob direct-upload/API path or a dedicated server.
- OCR quality depends on image clarity and installed traineddata; scanned PDFs may need OCR workflow improvements.
- In-memory rate limiting is not shared across serverless instances.
- No email verification, password reset, payment/subscription or official Telangana content bundle is included.

---

## Project map

```
app/                    Next.js App Router pages and API routes
  admin/                Admin console (login/setup, upload, library)
  api/                  auth, documents, student-upload, teacher, progress, search, …
  learn/                Course catalogue and chapter lessons
  revision/             Memory Lab (SRS, mistakes, drills, mnemonics)
  tests/ games/         Assessments and learning games
components/             AppShell, Quiz, LessonView, SpeakButton, UI primitives
lib/                    Domain logic: courses, planner, SRS, RAG, storage, auth, docs
db/schema.sql           Optional normalized reference schema
tests/                  Node test runner suites
public/sw.js            Production offline shell worker
```

---

Built for students who deserve a patient teacher, not a paywall.
