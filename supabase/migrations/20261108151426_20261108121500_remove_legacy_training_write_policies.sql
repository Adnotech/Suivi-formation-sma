/*
# Remove legacy training write policies

1. Purpose
- Remove the previous owner-based write policies that still allowed regular users to create, edit, or delete training rows.

2. Modified tables
- `trainings`
  - Remove the legacy `insert_own_trainings`, `update_own_trainings`, and `delete_own_trainings` policies.
  - Leave the administrator-only policies in place.

3. Security
- All catalogue writes now require the caller's `profiles.role` to be `admin`.
- Catalogue reads remain available according to the existing authenticated read policy.

4. Important notes
- No rows or columns are deleted.
- User-specific rates and overrides are not changed.
*/

DROP POLICY IF EXISTS "insert_own_trainings" ON public.trainings;
DROP POLICY IF EXISTS "update_own_trainings" ON public.trainings;
DROP POLICY IF EXISTS "delete_own_trainings" ON public.trainings;
