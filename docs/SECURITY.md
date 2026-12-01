# Security & Privacy

This document describes the security controls currently implemented in VELORA Commercial Preview (`v0.1.0`), the secret-protection policy for this private repository, and the security controls required before handling real-world customer financial data in production.

## 1. Implemented Security Controls (`v0.1.0`)

### Strict Server-Side Input Validation
- All mutating API routes validate request payloads with **Zod** schemas (`src/lib/validation.ts`) before reaching service logic.
- Monetary inputs must pass integer safe-range checks (`assertSafeRupiah`, `assertPositiveRupiah`) and SQLite `CHECK` constraints (`amount > 0`, `from_account_id <> to_account_id`, `quantity > 0`).
- Workspace identifiers are restricted to an explicit enum (`personal`, `business`, `showcase-personal`, `showcase-business`).

### Parameterized Queries & Relational Integrity
- All database access flows through **Drizzle ORM** parameterized builders (`src/services/finance-service.ts`), eliminating raw string-interpolated SQL queries.
- SQLite enforces `PRAGMA foreign_keys = ON` on every connection (`src/db/client.ts`).
- Cross-workspace entity references (such as recording a transaction on an account or category from another workspace) are explicitly blocked inside atomic database transactions.

### Workspace & Data Permission Boundaries
- Personal (`personal`), Business (`business`), and Showcase (`showcase-personal`, `showcase-business`) datasets are strictly partitioned by `workspace_id`.
- Rule-based Financial Intelligence enforces user-controlled permission toggles stored in `user_preferences.ai_permissions_json`. Business ledger inspection is denied (`permissionBlocked: true`) unless explicitly enabled by the user.

### Zero Live Banking or External AI Exposure
- VELORA operates as a local manual ledger. No bank credentials, OAuth tokens, open-banking secrets, or third-party AI API keys are collected, stored, or transmitted.
- All default accounts, merchants, invoices, and client records in `src/db/seed-data.ts` are explicitly fictional showcase records.

### CSV Export Hardening
- CSV generation (`exportTransactionsCsv` in `src/services/finance-service.ts`) properly quotes and escapes fields containing commas, quotes, or newlines.

## 2. Repository Hygiene & Secret Protection

This repository is strictly **PRIVATE** and owned by NGOPREK DIGITAL. The `.gitignore` policy blocks sensitive and local runtime artifacts from version control:

- Local SQLite databases and WAL/SHM sidecars: `data/*.db`, `data/*.db-wal`, `data/*.db-shm`, `*.sqlite`, `*.sqlite3`
- Environment files: `.env`, `.env.local`, `.env.*.local` (only sanitized `.env.example` is tracked)
- Source design master binaries: `*.figcraft`
- Build caches and logs: `.next/`, `node_modules/`, `*.log`, `coverage/`

Never commit API keys, database backups containing real financial records, private certificates, or customer data to Git history.

## 3. Known Limitations Before Commercial Production

VELORA `v0.1.0` is a **Commercial Preview** designed for local operation, demonstrations, and internal evaluation. It is **not yet ready to host sensitive production financial data on the public internet** without completing the following hardening milestones:

1. **Authentication & Session Management**: Add multi-user authentication (password hashing, MFA/passkeys, signed HTTP-only sessions) and row-level authorization binding every query to an authenticated user ID.
2. **Transport & HTTP Security Headers**: Enforce TLS/HTTPS behind a reverse proxy, Content Security Policy (CSP), CSRF protection on state-changing routes, and rate limiting.
3. **Database Encryption & Backups**: Migrate multi-tenant deployments to managed PostgreSQL with encryption at rest, encrypted backups, and immutable audit logs.
4. **CSV Formula Injection Hardening**: Prefix exported cells starting with `=`, `+`, `-`, or `@` before distributing spreadsheets to untrusted desktop clients.
5. **Security Testing & Dependency Audits**: Run automated dependency vulnerability scans (`npm audit` / Dependabot) and penetration testing prior to commercial SaaS launch.

## 4. Reporting Security Issues

Because this repository is private, report security findings directly to the NGOPREK DIGITAL engineering maintainers via private internal channels. Do not disclose vulnerabilities or private repository artifacts publicly.
