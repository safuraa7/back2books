-- Telangana SSC platform — normalized PostgreSQL schema (reference).
--
-- NOTE: the running production adapter (lib/store-pg.ts) uses a single
-- `app_collections` table with a JSONB `items` column and creates it
-- automatically. The normalized tables below document the intended domain
-- model and are useful for future migrations/analytics, but are NOT required
-- by the current app and are not created automatically.
--
-- Content is ALWAYS scoped by academic_year + board so versions never mix.

CREATE TABLE academic_years (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  board TEXT NOT NULL DEFAULT 'Telangana SSC',
  exam_date DATE,
  official_syllabus_loaded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
  password_hash TEXT,
  password_salt TEXT,
  consent_given_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE subjects (
  id TEXT PRIMARY KEY,
  name JSONB NOT NULL,
  icon TEXT,
  academic_year TEXT NOT NULL REFERENCES academic_years(id),
  official_weightage_marks INTEGER
);

CREATE TABLE chapters (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  title JSONB NOT NULL,
  official BOOLEAN NOT NULL DEFAULT FALSE,
  academic_year TEXT NOT NULL,
  board TEXT NOT NULL DEFAULT 'Telangana SSC',
  difficulty TEXT NOT NULL DEFAULT 'medium',
  historical_frequency INTEGER,
  UNIQUE (subject_id, number, academic_year)
);

CREATE TABLE topics (
  id TEXT PRIMARY KEY, chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title JSONB NOT NULL, ord INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE lessons (
  id TEXT PRIMARY KEY, topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title JSONB NOT NULL, body JSONB NOT NULL, source JSONB, academic_year TEXT
);

CREATE TABLE questions (
  id TEXT PRIMARY KEY, subject_id TEXT NOT NULL, chapter_id TEXT, topic_id TEXT,
  topic TEXT, text TEXT NOT NULL, type TEXT NOT NULL, marks INTEGER NOT NULL DEFAULT 1,
  options JSONB, correct_index INTEGER, answer TEXT, explanation TEXT,
  difficulty TEXT NOT NULL DEFAULT 'medium', source TEXT NOT NULL DEFAULT 'ai-generated',
  year TEXT, source_paper TEXT, page TEXT, academic_year TEXT
);

CREATE TABLE documents (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL,
  academic_year TEXT NOT NULL, board TEXT NOT NULL DEFAULT 'Telangana SSC',
  subject_id TEXT, chapter TEXT, language TEXT NOT NULL DEFAULT 'en',
  original_name TEXT NOT NULL, mime_type TEXT NOT NULL, size_bytes BIGINT NOT NULL,
  storage_path TEXT, status TEXT NOT NULL DEFAULT 'uploaded', extraction_note TEXT,
  extracted_text TEXT, paper_year TEXT, exam_name TEXT, uploaded_by TEXT,
  reviewed_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE doc_chunks (
  id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  text TEXT NOT NULL, page TEXT, chapter TEXT, academic_year TEXT, keywords TEXT[]
);
CREATE INDEX idx_doc_chunks_doc ON doc_chunks(document_id);
CREATE INDEX idx_doc_chunks_year ON doc_chunks(academic_year);
-- full-text search (PostgreSQL): CREATE INDEX idx_doc_chunks_fts ON doc_chunks USING GIN (to_tsvector('simple', text));

CREATE TABLE flashcards (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, subject_id TEXT, chapter_id TEXT,
  front TEXT NOT NULL, back TEXT NOT NULL, image_ref TEXT,
  ease REAL NOT NULL DEFAULT 2.5, interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0, due_at DATE NOT NULL DEFAULT CURRENT_DATE,
  last_reviewed_at DATE, retained_after_days INTEGER, user_id TEXT, source JSONB
);

CREATE TABLE mistakes (
  id TEXT PRIMARY KEY, user_id TEXT, question_id TEXT, question TEXT NOT NULL,
  subject_id TEXT, chapter_id TEXT, topic TEXT, your_answer TEXT, correct_answer TEXT,
  explanation TEXT, concept TEXT, recommended_lesson TEXT,
  scheduled_review_at DATE NOT NULL, times_seen INTEGER NOT NULL DEFAULT 1,
  times_corrected INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE study_plans (
  id TEXT PRIMARY KEY, user_id TEXT, plan JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE assessments (
  id TEXT PRIMARY KEY, user_id TEXT, kind TEXT NOT NULL, subject_id TEXT, chapter_id TEXT,
  title TEXT NOT NULL, taken_at TIMESTAMPTZ NOT NULL DEFAULT now(), total_marks INTEGER NOT NULL,
  obtained_marks REAL NOT NULL, result JSONB NOT NULL
);

-- Append-only progress events for success measurement (not just time-on-task).
CREATE TABLE progress_events (
  id TEXT PRIMARY KEY, user_id TEXT, event TEXT NOT NULL, subject_id TEXT, chapter_id TEXT,
  topic TEXT, value REAL, meta JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
