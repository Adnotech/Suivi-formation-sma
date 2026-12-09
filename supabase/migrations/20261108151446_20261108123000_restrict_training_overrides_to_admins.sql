/*
# Restrict catalogue overrides to administrators

1. Purpose
- Prevent regular users from changing catalogue names, durations, or teaching content through the personal override table.

2. Modified table
- `training_overrides`
  - Keep reading each user's existing override.
  - Restrict inserts, updates, and deletes to administrator profiles.

3. Security
- The administrator check is enforced by Row Level Security using the authenticated profile role.
- This closes the direct database route around the catalogue screen.

4. Important notes
- No existing override rows are deleted.
- Personal training rates remain unchanged.
*/

DROP POLICY IF EXISTS "insert_own_training_overrides" ON public.training_overrides;
DROP POLICY IF EXISTS "update_own_training_overrides" ON public.training_overrides;
DROP POLICY IF EXISTS "delete_own_training_overrides" ON public.training_overrides;

CREATE POLICY "insert_admin_training_overrides"
ON public.training_overrides FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

CREATE POLICY "update_admin_training_overrides"
ON public.training_overrides FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

CREATE POLICY "delete_admin_training_overrides"
ON public.training_overrides FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);
