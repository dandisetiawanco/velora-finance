# Product Roadmap

This roadmap tracks the planned evolution of VELORA from **Commercial Preview (`v0.1.0`)** toward full multi-user commercial availability.

> **Status Clarity:** Every item listed below is **Planned** and **not yet implemented** in `v0.1.0`. For currently implemented capabilities, refer to `README.md` and `docs/CHANGELOG.md`.

## Phase 1: Commercial Core & Production Readiness (Planned)

1. **Multi-User Authentication & Workspace RBAC** *(Planned)*
   - Secure account registration, passkey/MFA sign-in, encrypted sessions, and strict user-to-workspace authorization.
2. **PostgreSQL Database Backend** *(Planned)*
   - Production PostgreSQL schema migration using Drizzle ORM, connection pooling, automated migrations, and encrypted backups.
3. **Production Security Hardening** *(Planned)*
   - Content Security Policy (CSP), CSRF protection, API rate limiting, immutable financial audit trails, and CSV formula-injection neutralization.
4. **Commercial SaaS Architecture & Licensing** *(Planned)*
   - Tenant provisioning, subscription billing entitlements, workspace seat controls, and commercial license packaging.

## Phase 2: Workflow Automation & Financial Depth (Planned)

5. **Real CSV & Bank Statement Import** *(Planned)*
   - Full upload, column mapping, duplicate detection, and rule-based auto-categorization (upgrading the current preview CSV import button).
6. **Multi-Currency Ledger Support** *(Planned)*
   - Native USD, SGD, EUR, and IDR accounts with historical FX snapshots and consolidated base-currency reporting.
7. **Recurring Transaction Automation** *(Planned)*
   - Scheduled background jobs that automatically generate recurring income, expense, and bill ledger entries with approval queues.
8. **Tax & PPN Reporting Tools** *(Planned)*
   - Period summaries for Indonesian PPN output/input tracking, PPh withholding estimates, and accountant-ready export packs.
9. **Business Studio Collaboration** *(Planned)*
   - Team member roles (Owner, Finance Manager, Viewer), invoice approval workflows, and shareable client invoice payment links.
10. **Native PDF & Scheduled Email Reports** *(Planned)*
    - Server-rendered PDF invoices and scheduled monthly executive financial digests (expanding current print-to-PDF support).

## Phase 3: Intelligence & Ecosystem Expansion (Planned)

11. **Optional External AI Provider Integration** *(Planned)*
    - Plug-in LLM adapters implementing the existing `IntelligenceProvider` contract (`src/services/ai-provider.ts`) with strict user opt-in permissions, prompt redaction, and cost guardrails.
12. **Advanced Scenario & Runway Forecasting** *(Planned)*
    - Interactive cash runway stress tests, revenue seasonality curves, and debt payoff payoff-order comparisons.
13. **Bank & E-Wallet Open-API Aggregation** *(Planned)*
    - Optional read-only statement sync via licensed Indonesian open-banking aggregators with explicit user consent.
14. **Optional FastAPI Microservice Boundary** *(Planned)*
    - Dedicated Python analytics or ML forecasting service if future commercial workloads require decoupled compute beyond Next.js Route Handlers.
15. **Mobile Companion Experience** *(Planned)*
    - Installable PWA offline quick-entry and native iOS/Android companion apps synced with the cloud workspace.
