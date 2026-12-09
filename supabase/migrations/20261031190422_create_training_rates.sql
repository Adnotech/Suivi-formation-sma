/*
# Per-user daily rates for training themes

1. New Tables
- `training_rates`: the daily rate (in DA) that a signed-in user applies to one training theme.
  - `user_id` (uuid, defaults to the signed-in user)
  - `training_id` (uuid, the theme being priced)
  - `daily_rate` (integer, DA per day, zero or more)
  - `updated_at` (timestamp)
  - One row per user and theme.

2. Security
- RLS enabled on `training_rates`.
- Signed-in users can read, create, update and delete only their own rates.
- A rate can only be set on a theme the user is allowed to see (built-in catalog or their own themes).
- Anonymous access is revoked, matching the other training tables.
- Built-in catalog themes are shared, so each user keeps their own rates instead of changing the shared catalog.

3. Important notes
- Themes without a row here use the default daily rate of the app.
- Hourly price is derived from the daily rate in the app (daily rate / hours per day), so only the daily rate is stored.
*/

CREATE TABLE IF NOT EXISTS training_rates (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  training_id uuid NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
  daily_rate integer NOT NULL CHECK (daily_rate >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, training_id)
);

ALTER TABLE training_rates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON training_rates FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON training_rates TO authenticated;

DROP POLICY IF EXISTS "select_own_training_rates" ON training_rates;
CREATE POLICY "select_own_training_rates" ON training_rates FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_training_rates" ON training_rates;
CREATE POLICY "insert_own_training_rates" ON training_rates FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "update_own_training_rates" ON training_rates;
CREATE POLICY "update_own_training_rates" ON training_rates FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM trainings t
      WHERE t.id = training_id AND (t.user_id IS NULL OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "delete_own_training_rates" ON training_rates;
CREATE POLICY "delete_own_training_rates" ON training_rates FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
