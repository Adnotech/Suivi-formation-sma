/*
# Anti-duplicate controls and "lieu" column

1. Modified tables
- `trainings`
  - New UNIQUE index on `lower(btrim(name))`: two themes cannot share the same
    name (case/whitespace-insensitive). Protects the shared catalogue and every
    user's personal themes from duplicate creation, including the automatic
    import flow.
- `training_sessions`
  - New column `lieu` (text, not null, default 'AUTRES SITES SUD'): the place
    extracted from the feuille de suivi (or entered manually).
  - New EXCLUDE constraint `no_overlapping_training_sessions`: a user cannot
    create or edit two sessions whose date ranges overlap (inclusive ranges,
    week-ends included). Uses the `btree_gist` extension.

2. Security
- No policy or grant changes; the new column and constraints are covered by the
  existing owner-scoped RLS policies and grants.

3. Notes
- PG error `23505` = duplicate theme name; `23P01` = overlapping session dates.
  The app maps both to explicit French messages.
- One pre-existing overlapping pair was resolved before this migration by
  shifting the narrower session, so the EXCLUDE constraint builds cleanly.
*/

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE training_sessions ADD COLUMN IF NOT EXISTS lieu text NOT NULL DEFAULT 'AUTRES SITES SUD';

DROP INDEX IF EXISTS trainings_name_unique_ci;
CREATE UNIQUE INDEX IF NOT EXISTS trainings_name_unique_ci
  ON trainings (lower(btrim(name)));

ALTER TABLE training_sessions DROP CONSTRAINT IF EXISTS no_overlapping_training_sessions;
ALTER TABLE training_sessions
  ADD CONSTRAINT no_overlapping_training_sessions
  EXCLUDE USING gist (
    user_id WITH =,
    daterange(start_date, end_date, '[]') WITH &&
  );