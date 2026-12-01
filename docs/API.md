# API Reference

VELORA exposes 19 Next.js Route Handlers under `src/app/api/`. All write endpoints validate request bodies using Zod schemas (`src/lib/validation.ts`) and return structured JSON errors (`400` validation/domain errors, `404` missing entity, `500` unexpected server errors).

## Workspace Parameter

Endpoints accept `workspaceId` restricted to: `personal`, `business`, `showcase-personal`, or `showcase-business`. Any cross-workspace entity reference (such as using a business account inside a personal transaction) is rejected with `404` / `400`.

## Implemented Endpoints

| Route | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/dashboard` | `GET` | Reconciled KPIs, opening/closing balance, monthly series (`months=6\|12`), category breakdown, budgets, goals, bills, and business metrics. |
| `/api/transactions` | `GET`, `POST` | Filtered/sorted/paginated ledger query; atomic transaction creation updating `accounts.balance`. |
| `/api/transactions/[id]` | `PATCH`, `DELETE`, `POST` | Atomic transaction update (reversing prior balance effect), atomic deletion, and transaction duplication (`POST`). |
| `/api/transactions/export` | `GET` | Streams RFC-4180 escaped CSV (`text/csv`) for active workspace and filters. |
| `/api/accounts` | `GET`, `POST` | Lists active accounts, internal transfers, and net liquidity; creates a new manual account. |
| `/api/accounts/[id]` | `PATCH` | Updates account metadata or archives an account. |
| `/api/transfers` | `GET`, `POST` | Lists transfers; executes atomic transfer between two distinct accounts (never recorded as income/expense). |
| `/api/budgets` | `GET`, `POST` | Lists monthly category budgets with live spent/remaining/utilization states; creates or upserts a budget cap (`>= Rp 10.000`). |
| `/api/budgets/[id]` | `PATCH`, `DELETE` | Updates budget cap/threshold/rollover or deletes a budget. |
| `/api/goals` | `GET`, `POST` | Lists savings goals with totals and monthly pace; creates a new goal. |
| `/api/goals/[id]` | `PATCH`, `POST` | Updates goal target/status (`PATCH`); records atomic contribution or withdrawal (`POST`) without creating an expense transaction. |
| `/api/invoices` | `GET`, `POST` | Lists studio invoices (with line items) and clients; creates an invoice computing exact integer subtotal, discount, PPN VAT, and grand total. |
| `/api/invoices/[id]` | `PATCH` | Transitions invoice status (`draft`, `pending`, `paid`, `overdue`). |
| `/api/intelligence` | `POST` | Runs `RuleBasedIntelligenceProvider` against live SQLite ledger data while enforcing user-controlled workspace permissions. |
| `/api/bills` | `GET`, `PATCH` | Lists manual recurring bills and toggles paid/upcoming/reminder status. |
| `/api/debts` | `GET`, `POST` | Lists tracked debt obligations and records manual installment payments. |
| `/api/search` | `GET` | Global `Cmd+K` search across transactions, budgets, savings goals, and invoices. |
| `/api/preferences` | `GET`, `PATCH` | Reads and persists user theme (`light\|dark\|system`), sidebar collapse state, currency label, and intelligence permissions. |
| `/api/showcase/reset` | `POST` | Resets `showcase-personal` and `showcase-business` workspaces safely without affecting `personal` or `business`. |

## Monetary Validation Rules

- All monetary inputs must be safe integers (`z.number().int()`).
- Transaction, transfer, goal contribution, bill, and debt payment amounts must be strictly positive (`> 0`).
- Budget caps enforce a minimum of `Rp 10.000`.
- Transfer requests reject identical source and destination accounts and reject overdrafts exceeding the source account balance.
