/*
# Session responsible person and calendar-day end dates

1. Modified tables
- `training_sessions`
  - New column `responsable` (text, not null, empty by default): the pedagogical manager entered for each session. Existing sessions start empty so they can be completed by the user.
  - Existing `end_date` values are recalculated so that the end date counts every calendar day, weekends included: end = start + (days - 1).

2. Security
- No policy or grant changes. The existing owner-scoped policies already cover the new column.

3. Notes
- The first day counts as day 1, so a 3-day session starting on a Monday ends on the Wednesday.
*/

ALTER TABLE training_sessions ADD COLUMN IF NOT EXISTS responsable text NOT NULL DEFAULT '';

UPDATE training_sessions AS s
SET end_date = s.start_date + (t.days - 1)
FROM trainings AS t
WHERE t.id = s.training_id
  AND s.end_date <> s.start_date + (t.days - 1);
