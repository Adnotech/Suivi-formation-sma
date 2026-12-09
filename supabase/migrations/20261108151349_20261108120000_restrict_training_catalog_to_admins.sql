/*
# Restrict training catalogue management to administrators

1. Purpose
- Add an explicit administrator role to user profiles.
- Ensure only administrators can create, edit, or delete catalogue themes.
- Keep catalogue reading available to signed-in users.

2. Modified tables
- `profiles`
  - Add `role`, containing either `user` or `admin`.
  - Default new profiles to `user`.
  - The existing `adnotech@gmail.com` profile becomes the initial administrator.
- `trainings`
  - Keep authenticated catalogue reads.
  - Restrict inserts, updates, and deletes to administrators.

3. Security
- Role checks are enforced by Row Level Security in PostgreSQL.
- A browser-side button check is not used as the security boundary.
- Existing users cannot change their own role because the profiles table has no client update grant.

4. Important notes
- Catalogue rows remain readable by authenticated users.
- Custom, user-owned training rows remain visible to their owner; administrators can read all training rows.
- Training overrides and personal rates remain separate user preferences and are not changed by this migration.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'admin'));

UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) = 'adnotech@gmail.com';

GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.trainings TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.trainings FROM authenticated;
GRANT INSERT, UPDATE, DELETE ON public.trainings TO authenticated;

DROP POLICY IF EXISTS "select_catalog_trainings" ON public.trainings;
CREATE POLICY "select_catalog_trainings"
ON public.trainings FOR SELECT
TO authenticated
USING (
  user_id IS NULL
  OR user_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

DROP POLICY IF EXISTS "insert_admin_trainings" ON public.trainings;
CREATE POLICY "insert_admin_trainings"
ON public.trainings FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

DROP POLICY IF EXISTS "update_admin_trainings" ON public.trainings;
CREATE POLICY "update_admin_trainings"
ON public.trainings FOR UPDATE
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

DROP POLICY IF EXISTS "delete_admin_trainings" ON public.trainings;
CREATE POLICY "delete_admin_trainings"
ON public.trainings FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);
