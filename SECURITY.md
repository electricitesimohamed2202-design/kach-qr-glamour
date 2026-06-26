# Security & Secrets

This repository previously contained a committed .env file with Supabase keys. The following guidance describes what was changed and recommended next steps.

Immediate actions performed in this branch:
- Replaced the committed .env contents with a placeholder (DO NOT put real secrets in the repository).
- Added .env.example with placeholders (use this to create a local .env and store real secrets in your environment/hosting provider).
- Added .gitignore entries to ignore .env and .env.local going forward.
- Added a SQL migration to harden the qr_scans table (truncate user_agent/referrer and revoke anon SELECT).
- Replaced the public client route (src/routes/c.$slug.tsx) to server-render client data for SEO and sanitized external URLs / vCard filenames.

Recommended immediate next steps (must be done by repo owner):
1) Rotate Supabase keys in the Supabase console (generate new anon/publishable and service_role keys) and update your deployment environments.
2) Apply the new database migration (supabase/migrations/20260627_fix_qr_scans_security.sql) using the Supabase SQL editor or CLI.
3) Do not force push or rewrite branch history — this repository is connected to Lovable; rotating keys is the recommended way to revoke leaked credentials.

If you need help applying the migration or rotating keys, I can provide step-by-step instructions.
