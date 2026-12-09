/*
# Per-user edits of built-in training themes

1. New Tables
- `training_overrides`: a signed-in user's own version of a built-in catalog theme.
  - `user_id` (uuid, defaults to the signed-in user)
  - `training_id` (uuid, the built-in theme being edited)
  - `name` (text, the theme title shown to this user)
  - `days` (integer, number of training days, at least 1)
  - `content` (jsonb, the teaching content per day, same shape as the catalog)
  - `updated_at` (timestamp)
  - One row per user and theme.

2. Security
- RLS enabled on `training_overrides`.
- Signed-in users can read, create, update and delete only their own overrides.
- An override can only be set on a built-in catalog theme (not on another user's theme).
- Anonymous access is revoked, matching the other training tables.

3. Important notes
- The shared catalog is never changed by these edits; each user sees their own version.
- Themes without a row here use the catalog values.
- Custom themes are edited directly on their own row, not through this table.
*/

CREATE TABLE IF NOT EXISTS training_overrides (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  training_id uuid NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  days integer NOT NULL CHECK (days >= 1),
  content jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, training_id)
);

ALTER TABLE training_overrides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON training_overrides FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON training_overrides TO authenticated;

DROP POLICY IF EXISTS "select_own_training_overrides" ON training_overrides;
CREATE POLICY "select_own_training_overrides" ON training_overrides FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_training_overrides" ON training_overrides;
CREATE POLICY "insert_own_training_overrides" ON training_overrides FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND t.user_id IS NULL
    )
  );

DROP POLICY IF EXISTS "update_own_training_overrides" ON training_overrides;
CREATE POLICY "update_own_training_overrides" ON training_overrides FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND t.user_id IS NULL
    )
  );

DROP POLICY IF EXISTS "delete_own_training_overrides" ON training_overrides;
CREATE POLICY "delete_own_training_overrides" ON training_overrides FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
