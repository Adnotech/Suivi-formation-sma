/*
# Allow training creation while blocking deletion

1. Purpose
- Update the catalogue permissions to match the requested workflow.
- Allow signed-in users to create and modify their own training entries or personal catalogue content.
- Prevent all signed-in users, including administrators, from deleting training themes.

2. Modified tables
- `trainings`
  - Restore authenticated insert access for rows owned by the current user.
  - Restore authenticated update access for rows owned by the current user.
  - Remove authenticated delete access.
- `training_overrides`
  - Restore authenticated insert and update access for the current user's catalogue overrides.
  - Remove authenticated delete access.

3. Security
- Ownership is checked with `auth.uid()` in every write policy.
- No delete grant or delete policy remains for authenticated users on these catalogue tables.
- Training session permissions are unchanged, so users can continue recording reports for themes.

4. Important notes
- Existing rows are preserved.
- No data is deleted by this migration.
*/

REVOKE DELETE ON public.trainings FROM authenticated;
GRANT INSERT, UPDATE ON public.trainings TO authenticated;

DROP POLICY IF EXISTS "insert_admin_trainings" ON public.trainings;
DROP POLICY IF EXISTS "update_admin_trainings" ON public.trainings;
DROP POLICY IF EXISTS "delete_admin_trainings" ON public.trainings;

CREATE POLICY "insert_own_trainings"
ON public.trainings FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "update_own_trainings"
ON public.trainings FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

REVOKE DELETE ON public.training_overrides FROM authenticated;
GRANT INSERT, UPDATE ON public.training_overrides TO authenticated;

DROP POLICY IF EXISTS "insert_admin_training_overrides" ON public.training_overrides;
DROP POLICY IF EXISTS "update_admin_training_overrides" ON public.training_overrides;
DROP POLICY IF EXISTS "delete_admin_training_overrides" ON public.training_overrides;

CREATE POLICY "insert_own_training_overrides"
ON public.training_overrides FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1
    FROM public.trainings
    WHERE trainings.id = training_overrides.training_id
      AND trainings.user_id IS NULL
  )
);

CREATE POLICY "update_own_training_overrides"
ON public.training_overrides FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1
    FROM public.trainings
    WHERE trainings.id = training_overrides.training_id
      AND trainings.user_id IS NULL
  )
);
