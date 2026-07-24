/*
# FlowPilot AI - Core Schema

Creates the full data model for the FlowPilot AI enterprise productivity app:
profiles, tasks, workflows, chat history, and productivity logs. All tables are
owner-scoped (multi-user) with Row Level Security so each authenticated user
only ever sees their own data.

## 1. New Tables

### profiles
- `id` (uuid PK, references auth.users) — one row per user
- `full_name` (text) — display name
- `avatar_url` (text) — profile picture URL
- `bio` (text) — short bio
- `job_title` (text) — role
- `theme_preference` (text) — 'light' | 'dark'
- `created_at` / `updated_at` (timestamps)

### tasks
- `id` (uuid PK)
- `user_id` (uuid, defaults to auth.uid()) — owner
- `title` (text, not null)
- `description` (text)
- `priority` (text) — 'high' | 'medium' | 'low'
- `status` (text) — 'pending' | 'completed'
- `deadline` (timestamptz) — due date
- `category` (text) — optional grouping label
- `created_at` / `updated_at`

### workflows
- `id` (uuid PK)
- `user_id` (uuid, defaults to auth.uid()) — owner
- `name` (text, not null)
- `description` (text)
- `steps_total` (int, default 0) — total steps in the workflow
- `steps_completed` (int, default 0) — completed steps
- `status` (text) — 'active' | 'paused' | 'completed'
- `created_at` / `updated_at`

### chat_history
- `id` (uuid PK)
- `user_id` (uuid, defaults to auth.uid()) — owner
- `role` (text) — 'user' | 'assistant'
- `content` (text, not null) — message text
- `created_at`

### productivity_logs
- `id` (uuid PK)
- `user_id` (uuid, defaults to auth.uid()) — owner
- `log_date` (date, not null) — the day this score covers
- `score` (int) — productivity score 0-100
- `tasks_completed` (int) — count completed that day
- `tasks_pending` (int) — count pending that day
- `notes` (text)
- `created_at`

## 2. Security
- RLS enabled on every table.
- Owner-scoped CRUD (select/insert/update/delete) on tasks, workflows,
  chat_history, productivity_logs scoped to `auth.uid() = user_id`.
- Profiles: a user can read + update only their own profile row (id = auth.uid()).
- Owner columns default to `auth.uid()` so client inserts omitting user_id succeed.
- Unique constraint prevents duplicate productivity logs per user per day.

## 3. Important Notes
- `auth.uid()` is used for all ownership checks (never current_user).
- Separate policies per CRUD verb (no FOR ALL).
- Indexes added for user_id and log_date for query performance.
*/

-- PROFILES ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text DEFAULT '',
  avatar_url text DEFAULT '',
  bio text DEFAULT '',
  job_title text DEFAULT '',
  theme_preference text DEFAULT 'light',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- TASKS ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed')),
  deadline timestamptz,
  category text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_tasks" ON tasks;
CREATE POLICY "select_own_tasks" ON tasks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tasks" ON tasks;
CREATE POLICY "insert_own_tasks" ON tasks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tasks" ON tasks;
CREATE POLICY "update_own_tasks" ON tasks FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tasks" ON tasks;
CREATE POLICY "delete_own_tasks" ON tasks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);

-- WORKFLOWS --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  steps_total int NOT NULL DEFAULT 0,
  steps_completed int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_workflows" ON workflows;
CREATE POLICY "select_own_workflows" ON workflows FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_workflows" ON workflows;
CREATE POLICY "insert_own_workflows" ON workflows FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_workflows" ON workflows;
CREATE POLICY "update_own_workflows" ON workflows FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_workflows" ON workflows;
CREATE POLICY "delete_own_workflows" ON workflows FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_workflows_user_id ON workflows(user_id);

-- CHAT HISTORY -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_chat" ON chat_history;
CREATE POLICY "select_own_chat" ON chat_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_chat" ON chat_history;
CREATE POLICY "insert_own_chat" ON chat_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_chat" ON chat_history;
CREATE POLICY "delete_own_chat" ON chat_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_chat_user_id ON chat_history(user_id);

-- PRODUCTIVITY LOGS ------------------------------------------------------
CREATE TABLE IF NOT EXISTS productivity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  score int NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  tasks_completed int NOT NULL DEFAULT 0,
  tasks_pending int NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE productivity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_logs" ON productivity_logs;
CREATE POLICY "select_own_logs" ON productivity_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_logs" ON productivity_logs;
CREATE POLICY "insert_own_logs" ON productivity_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_logs" ON productivity_logs;
CREATE POLICY "update_own_logs" ON productivity_logs FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_logs" ON productivity_logs;
CREATE POLICY "delete_own_logs" ON productivity_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_logs_user_date ON productivity_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON productivity_logs(user_id);

-- AUTO-UPDATE updated_at trigger -----------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON tasks;
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_workflows_updated_at ON workflows;
CREATE TRIGGER trg_workflows_updated_at BEFORE UPDATE ON workflows
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
