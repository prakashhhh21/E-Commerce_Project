/*
# Lock down helper function execution

1. Security changes
- Trigger helper functions (`handle_new_user`, `promote_first_admin`,
  `set_updated_at`) are only meant to run from their triggers, never from the
  web API. Revoke EXECUTE from PUBLIC, anon and authenticated so they can no
  longer be called through the REST endpoint.
- `is_admin()` is used internally by policies; revoke direct EXECUTE from
  anon and authenticated so it is not a callable API surface either.
- Business functions stay callable only where the app needs them:
  `place_order` and `update_order_status` remain executable by authenticated
  users only (already revoked from PUBLIC/anon in the schema migration; the
  authenticated warnings for those two are expected — the app calls them).

2. Notes
- Revoking EXECUTE on trigger functions does not affect trigger firing;
  triggers run with the owner's privileges regardless of EXECUTE grants.
- No data changes; safe to re-run.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.promote_first_admin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
