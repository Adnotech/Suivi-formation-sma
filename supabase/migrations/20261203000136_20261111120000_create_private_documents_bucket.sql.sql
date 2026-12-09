/*
# Private "documents" storage bucket for user-uploaded files

1. New storage bucket
- `documents` (private bucket): hosts the user's source files (feuilles de suivi
  in PDF or photo format) used by the automatic session import feature.

2. Security (storage.objects policies, scoped to the bucket)
- Every policy is restricted to `authenticated` users only (no anonymous access).
- Each user can ONLY operate on the first-level folder matching their own user id
  (`<uid>/...`), enforced via `(storage.foldername(name))[1] = auth.uid()::text`.
- Four separate policies: SELECT (read/download/signed URLs), INSERT (upload),
  UPDATE (rename/move within own folder), DELETE.
- All existing conflicting policies on this bucket are dropped first so the
  migration is idempotent.

3. Grants
- No table grants needed: the `storage` schema already exposes `objects` and
  `buckets` to `authenticated` through platform defaults.

4. Notes
- Files are private: the frontend reads them via short-lived signed URLs
  (`createSignedUrl`), never via a permanent public URL.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "documents_select_own_folder" ON storage.objects;
DROP POLICY IF EXISTS "documents_insert_own_folder" ON storage.objects;
DROP POLICY IF EXISTS "documents_update_own_folder" ON storage.objects;
DROP POLICY IF EXISTS "documents_delete_own_folder" ON storage.objects;

CREATE POLICY "documents_select_own_folder"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "documents_insert_own_folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "documents_update_own_folder"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "documents_delete_own_folder"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);