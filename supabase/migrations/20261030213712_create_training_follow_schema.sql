/*
# Create training follow-up schema

1. New Tables
- `profiles`: one row per signed-in user with full name, birth date and email. Created automatically when an account is registered.
- `trainings`: catalog of training themes (name, number of days, daily content). Rows with no owner are the built-in catalog shared by everyone (read-only for users). Users can add their own themes, which only they see.
- `training_sessions`: each training session a user has delivered, with start date, computed end date and paid / unpaid status.

2. Security
- RLS enabled on all three tables.
- `profiles`: each user can read only their own profile.
- `trainings`: everyone signed in can read the built-in catalog and their own themes; users can only create, update and delete their own themes.
- `training_sessions`: owner-scoped CRUD only. A session can only reference a theme the user is allowed to see.
- The profile creation function is not callable by app users.

3. Important notes
- No existing data is modified or removed.
- The `user_id` of built-in themes is left empty on purpose so they remain shared.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  birth_date date,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_training_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, birth_date, email)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(CONCAT_WS(' ', NEW.raw_user_meta_data->>'first_name', NEW.raw_user_meta_data->>'last_name')), ''),
      NEW.email
    ),
    CASE
      WHEN NEW.raw_user_meta_data->>'birth_date' ~ '^\d{4}-\d{2}-\d{2}$'
        THEN (NEW.raw_user_meta_data->>'birth_date')::date
      ELSE NULL
    END,
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_training_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_training ON auth.users;
CREATE TRIGGER on_auth_user_created_training
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_training_user();

CREATE TABLE IF NOT EXISTS trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(TRIM(name)) > 0),
  days integer NOT NULL CHECK (days BETWEEN 1 AND 30),
  position integer NOT NULL DEFAULT 0,
  content jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE trainings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON trainings TO authenticated;

DROP POLICY IF EXISTS "select_catalog_trainings" ON trainings;
CREATE POLICY "select_catalog_trainings" ON trainings FOR SELECT
  TO authenticated USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_trainings" ON trainings;
CREATE POLICY "insert_own_trainings" ON trainings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_trainings" ON trainings;
CREATE POLICY "update_own_trainings" ON trainings FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_trainings" ON trainings;
CREATE POLICY "delete_own_trainings" ON trainings FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  training_id uuid NOT NULL REFERENCES trainings(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid', 'unpaid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS training_sessions_user_start_idx ON training_sessions (user_id, start_date);
CREATE INDEX IF NOT EXISTS training_sessions_training_idx ON training_sessions (training_id);

ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON training_sessions TO authenticated;

DROP POLICY IF EXISTS "select_own_training_sessions" ON training_sessions;
CREATE POLICY "select_own_training_sessions" ON training_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_training_sessions" ON training_sessions;
CREATE POLICY "insert_own_training_sessions" ON training_sessions FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "update_own_training_sessions" ON training_sessions;
CREATE POLICY "update_own_training_sessions" ON training_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "delete_own_training_sessions" ON training_sessions;
CREATE POLICY "delete_own_training_sessions" ON training_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
