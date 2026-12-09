/*
# Admin catalogue writes apply to all users; admin-only deletion

1. Purpose
- When an administrator creates or modifies a training, the change is visible to every user.
- Only administrators can delete training themes.
- Regular users keep the ability to create their own custom trainings and personal overrides on catalogue themes.

2. Modified tables
- `trainings`
  - INSERT: admin can insert any row (including shared catalogue rows with user_id NULL); regular users can insert rows they own.
  - UPDATE: admin can update any row; regular users can update their own rows.
  - DELETE: admin only.
- `training_overrides`
  - No change: regular users keep personal overrides on catalogue themes.

3. Security
- Admin detection uses profiles.role checked in RLS policies.
- Regular users cannot delete trainings: no delete grant for non-admin paths.
- Catalogue reads remain available to all authenticated users.

4. Important notes
- No existing rows are deleted.
- Admin-created trainings use user_id NULL so they appear as shared catalogue entries for every user.
*/

REVOKE DELETE ON public.trainings FROM authenticated;
GRANT INSERT, UPDATE, DELETE ON public.trainings TO authenticated;

DROP POLICY IF EXISTS "insert_own_trainings" ON public.trainings;
DROP POLICY IF EXISTS "update_own_trainings" ON public.trainings;

CREATE POLICY "insert_trainings"
ON public.trainings FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  )
);

CREATE POLICY "update_trainings"
ON public.trainings FOR UPDATE
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  )
)
WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  )
);

CREATE POLICY "delete_admin_trainings"
ON public.trainings FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  )
);
