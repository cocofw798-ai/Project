-- Pawprint — PostgreSQL schema (DESIGN ONLY, NOT YET WIRED)
--
-- The app currently stores all learner state in the browser (localStorage) through
-- the StorageAdapter in src/lib/storage.ts. This schema is the target for accounts
-- and cross-device sync. Course content (disciplines, subjects, lessons, exercises)
-- stays in version-controlled TypeScript under src/content and is referenced here
-- by its stable string ids; it is not duplicated into the database.
--
-- Privacy: store the minimum. No real names are required (display_name is free text),
-- syllabus uploads are optional, and every table cascades on user deletion.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text UNIQUE,                 -- nullable: allow anonymous/local-first accounts
  display_name   text NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz
);

-- Onboarding answers and learning path (mirrors Profile in src/lib/state-types.ts)
CREATE TABLE profiles (
  user_id            uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  onboarded          boolean NOT NULL DEFAULT false,
  primary_field      text,                    -- 'cs' | 'ce' | 'se' | 'ai' | 'cyber' | 'ds'
  secondary_fields   text[] NOT NULL DEFAULT '{}',
  path_type          text CHECK (path_type IN ('university','independent','pre-university','alongside')),
  experience         text,
  goals              text[] NOT NULL DEFAULT '{}',
  preferred_language text NOT NULL DEFAULT 'python',
  pace               text NOT NULL DEFAULT 'steady',
  diagnostic         jsonb,                   -- {score,total,byArea}
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- University mode: what the learner told us. Never invented by the app.
CREATE TABLE university_enrolments (
  user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  institution    text NOT NULL,
  degree         text NOT NULL,
  year           smallint,
  semester       text,
  syllabus_name  text,
  syllabus_text  text,                        -- optional; capped at 200 KB in the app
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE university_courses (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_name  text NOT NULL,                 -- as typed by the learner
  subject_id   text,                          -- learner-confirmed mapping, NULL = unmapped
  PRIMARY KEY (user_id, course_name)
);

CREATE TABLE preferences (
  user_id     uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  prefs       jsonb NOT NULL,                 -- theme, mode, accent, text scale, motion, sound, streak prefs
  companion   jsonb NOT NULL,                 -- {catId, names, lastSeenAt}
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Curriculum board customisation
CREATE TABLE board_subjects (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id  text NOT NULL,
  state       text NOT NULL CHECK (state IN ('added','hidden')),
  term        text,                           -- 'this' | 'next' | 'later' | 'done'
  pinned      boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, subject_id)
);

-- Completion and mastery are tracked separately
CREATE TABLE lesson_progress (
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id        text NOT NULL,
  content_version  integer NOT NULL,          -- detects "lesson updated since you completed it"
  started_at       timestamptz NOT NULL,
  last_visited_at  timestamptz NOT NULL,
  completed_at     timestamptz,
  mastered_at      timestamptz,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE exercise_progress (
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id       text NOT NULL,
  attempts          integer NOT NULL DEFAULT 0,
  correct           boolean NOT NULL DEFAULT false,
  revealed          boolean NOT NULL DEFAULT false,
  hints_used        smallint NOT NULL DEFAULT 0,
  practiced         integer NOT NULL DEFAULT 0,
  first_correct_at  timestamptz,
  last_attempt_at   timestamptz,
  PRIMARY KEY (user_id, exercise_id)
);

CREATE TABLE code_submissions (
  id           bigserial PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id  text NOT NULL,
  language     text NOT NULL CHECK (language IN ('python','javascript')),
  code         text NOT NULL CHECK (length(code) <= 100000),
  passed       smallint NOT NULL,
  total        smallint NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX code_submissions_user_ex ON code_submissions (user_id, exercise_id, created_at DESC);

-- Gamification: XP is an append-only ledger; totals are derived, never stored
CREATE TABLE xp_events (
  id          text NOT NULL,                  -- idempotency key, e.g. 'ex:<id>'
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount      integer NOT NULL CHECK (amount > 0),
  reason      text NOT NULL,
  ref         text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE study_days (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      date NOT NULL,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE achievements (
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id  text NOT NULL,
  earned_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE activity (
  id          bigserial PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        text NOT NULL,
  label       text NOT NULL,
  href        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_user_time ON activity (user_id, created_at DESC);

-- Projects and portfolio
CREATE TABLE project_progress (
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id    text NOT NULL,
  started_at    timestamptz NOT NULL,
  completed_at  timestamptz,
  reflection    text,
  milestones    jsonb NOT NULL DEFAULT '{}', -- {milestoneId: completedAt}
  PRIMARY KEY (user_id, project_id)
);

-- Saved items and notes
CREATE TABLE saved_items (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind      text NOT NULL CHECK (kind IN ('subject','lesson','exercise','concept','project')),
  item_id   text NOT NULL,
  title     text NOT NULL,
  href      text NOT NULL,
  saved_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, item_id)
);

CREATE TABLE notes (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_key    text NOT NULL,                  -- 'lesson:<id>' | 'subject:<id>' ...
  body        text NOT NULL CHECK (length(body) <= 50000),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, note_key)
);

CREATE TABLE lab_usage (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lab_key  text NOT NULL,                     -- 'ds:bst', 'algo:compare', 'logic:circuit' ...
  uses     integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lab_key)
);

-- AI tutor: usage metering only. Conversation text is not persisted by design.
CREATE TABLE tutor_usage (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day         date NOT NULL,
  requests    integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
