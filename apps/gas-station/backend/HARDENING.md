# Gas Station · authenticated original (staging)

Source ownership: `manu-alvarez/MSBrossAI`, `apps/gas-station`, backend last-changed commit `5f101ef23a8848b67fe6afccc623abea068dcc63`. Public demo deliberately unaffected. This is not a production deployment.

## Proposed access policy
- Existing authenticated employees retain operational shared inventory (read/create/update) and their own checklist, incidents, shifts, PIN and shift preferences. Supervisor/admin can remove shared products/batches, update global settings and list accounts; supervisor may register only employees. Admin may assign roles and export/import operational data. No credential hashes or account roles in web backup. User-scoped records remain isolated; admin can manage authorized bulk backup.
- Auth uses HS256 with an operator-supplied strong secret (32+ bytes), eight-hour expiring token, current database role and PIN-change revocation. Failed attempts limited per account and client for ten minutes. Single worker with serialized database operations; ingress must enforce HTTPS/rate/body limits. Do not expose directly on internet.
- Backup import supports exact whitelisted tables/columns, rejects account changes and unknown settings, transaction rollback, no `INSERT OR REPLACE` cascade. Incompatible historical backup needs a separate reviewed offline migration; no auto-conversion.
- Six previous DB call typos fixed; checklist Iniciar creates an entry locally. Existing schema/data unchanged (no destructive migration).

## Before real rollout (owner decision required)
1. Choose which existing operator becomes admin and confirm supervisor/employee permissions. Do NOT infer from name. Make a private consistent SQLite backup (including WAL coherence) and service/env backup; do not export to GitHub or browser. Preserve original runtime and old public demo.
2. In maintenance window stop original single worker, configure strong `NEWTON_JWT_SECRET` securely, use `provision_admin.py --db <existing-db> --name <authorized-account> --confirm-maintenance AUTHORIZED` locally. Its hidden prompt asks for a fresh 6–12-digit PIN; never log it. Rotate all legacy/default PINs individually through authorized account management before any real ingress; existing 4-digit accounts can log in solely to change PIN. No default seed credentials.
3. Run this API on loopback with one worker; restore stable original ingress behind TLS/auth, enforce request body limits and per-client rate controls before public operations. Confirm allowed origin, auth-denied requests and role isolation in staging. Do not point the public static demo at live DB. Use actual frontend as a distinct authenticated route with the original API base or an explicit private reverse proxy. Re-login needed after secret/session changes.
4. Verify using synthetic staging only, then an explicitly authorized real operator smoke without modifying real records. If deployment fails, restore previous exact service/config/frontend and consistent DB backup only if no intervening live writes. Never bypass guards because health is green.

## Tests
In a clean synthetic environment use `python -m unittest -v test_hardening`. It creates its own temporary DB/programmatically generated test users and fake data; no real records or credentials are opened. Frontend built with exact lockfile (`npm ci --offline --ignore-scripts` and Vite); existing strict TypeScript baseline may have unrelated errors; do not claim clean typecheck without inspecting output.
