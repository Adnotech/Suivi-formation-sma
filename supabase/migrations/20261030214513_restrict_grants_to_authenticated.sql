/*
# Restrict table grants to signed-in users

1. Modified tables
- `profiles`, `trainings`, `training_sessions`

2. Security changes
- Revoke all table privileges from the `anon` role. The app requires sign-in, and no anonymous policy exists, so anonymous access was already empty; the grant is removed for least privilege.
- `profiles` is only ever read by the app (the row is created by the sign-up trigger), so `authenticated` keeps SELECT only.
- `trainings` and `training_sessions` keep SELECT, INSERT, UPDATE and DELETE for `authenticated`, which the owner-scoped policies still control row by row.
*/

REVOKE ALL ON profiles, trainings, training_sessions FROM anon;

REVOKE INSERT, UPDATE, DELETE ON profiles FROM authenticated;
