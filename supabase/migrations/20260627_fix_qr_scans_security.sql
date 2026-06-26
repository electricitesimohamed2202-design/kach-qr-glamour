-- 2026-06-27: tighten qr_scans privileges and limit field lengths

-- 1) Revoke SELECT from anon (clarifies intent; SELECT still allowed for authenticated admins via RLS)
REVOKE SELECT ON public.qr_scans FROM anon;

-- 2) Limit sizes of user_agent and referrer to 500 chars (preserve existing data safely)
ALTER TABLE public.qr_scans
  ALTER COLUMN user_agent TYPE character varying(500)
    USING substring(user_agent from 1 for 500),
  ALTER COLUMN referrer TYPE character varying(500)
    USING substring(referrer from 1 for 500);

-- 3) Optional retention / cleanup note:
-- Run deletion periodically to remove old scan records, e.g.:
-- DELETE FROM public.qr_scans WHERE scanned_at < now() - INTERVAL '365 days';
