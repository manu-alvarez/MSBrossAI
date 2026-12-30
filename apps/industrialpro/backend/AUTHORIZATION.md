# IndustrialPro backend authorization candidate

The public simulator stays unchanged; **do not expose the real operations API to anonymous visitors**. This branch is an isolated source change and does not migrate, open, copy or alter the production database.

- Existing account login and operator workflow remain available. Register requires an authenticated current administrator and creates operator accounts only; export and import require administrator role. Signed sessions re-check the live account and role before any protected endpoint, so a deleted or downgraded account cannot retain old privileges.
- Production signing must use an externally configured, unique high-entropy `IndustrialPro_JWT_SECRET`; the former source fallback is not accepted. Rotate the historical default if it was ever used; existing sessions will need to sign in again after rotation. Never put signing keys in GitHub or browser code.
- New passwords use salted PBKDF2-HMAC-SHA256 (600,000 iterations). Existing valid SHA-256 passwords still authenticate and are conditionally upgraded on successful login. No password reset or record migration is done on startup.
- If no administrator exists, an authorized owner may explicitly use `provision_admin.py --database <existing database file> --name <new administrator name>` locally after taking an authorized backup. It prompts privately for the password, creates only the first administrator, refuses existing-account changes and never initializes a new database. This procedure was tested only with a disposable synthetic database and has NOT been executed against production.
- Operator updates accept only the existing editable fields; input cannot select arbitrary SQL column names. Import is administrator-only and validates identifiers before insert. Legacy import is not a faithful backup restore tool: foreign keys/IDs and the historical checklist export key require a separate migration/restore design before using it as a disaster recovery workflow.

## Prerequisites before any production change
1. Confirm that the real data remains owner/team-only, existing Caddy/Tailscale boundary retains authentication and no raw API is publicly routed. The public simulator needs no business records.
2. Owner-approved backup and rollback, verify existing administrator availability without exporting account details, provision an administrator if necessary, configure signing key securely, preserve authorized operator accounts.
3. Add login rate limiting and explicit front-door authentication; verify access policy and shared operator scope with owner. The current schema is a shared-workspace model, not multi-tenant isolation. Add a dedicated staff login/admin workflow if exposing a new authorized host; never make the real API anonymous.
4. Verify with a synthetic database and no real operations; only then perform an authorized deployment and check read-only health. No live hardware, data, or session test is part of this branch.

`python -m unittest -v test_authz` executes ASGI tests without network on temporary SQLite databases, using only fixture keys/identities/records.
