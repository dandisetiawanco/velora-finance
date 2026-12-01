# Database Schema & Integrity Constraints

VELORA uses SQLite (`better-sqlite3`) with Drizzle ORM (`src/db/schema.ts` and `src/db/client.ts`). The database runs in Write-Ahead Logging mode (`PRAGMA journal_mode = WAL`) with foreign key enforcement enabled (`PRAGMA foreign_keys = ON`).

Local database files (`data/*.db`, `data/*.db-wal`, `data/*.db-shm`) are excluded from Git via `.gitignore` and initialized cleanly via `npm run db:init` and `npm run db:seed`.

## Entity Overview (15 Tables)

| Table | Purpose | Key Integrity Constraints |
| :--- | :--- | :--- |
| `users` | Demo user profile | `email UNIQUE` |
| `workspaces` | Logical isolation boundaries (`personal`, `business`, `showcase-*`) | `type CHECK IN ('personal','business')`, `FK user_id` |
| `accounts` | Manual bank, wallet, savings, cash, business, and card ledgers | `type CHECK`, `opening_balance` & `balance` integer IDR, `FK workspace_id` |
| `categories` | Income and expense taxonomy per workspace | `type CHECK IN ('income','expense')`, `FK workspace_id` |
| `transactions` | Income and expense ledger entries | `amount > 0`, `type CHECK`, `status CHECK`, `FK account_id RESTRICT`, `FK category_id RESTRICT`, indexed on `(workspace_id, date DESC)` |
| `transfers` | Internal account-to-account moves | `amount > 0`, `CHECK(from_account_id <> to_account_id)`, separate from `transactions` |
| `budgets` | Monthly category spending caps (`YYYY-MM`) | `amount > 0`, `UNIQUE(workspace_id, category_id, period)` |
| `savings_goals` | Savings targets and completion status | `target_amount > 0`, `current_amount >= 0`, `status CHECK` |
| `savings_contributions` | Goal deposits and withdrawals | `amount > 0`, `type CHECK IN ('contribution','withdrawal')`, separate from expenses |
| `clients` | Fictional studio client directory | `FK workspace_id`, `status CHECK` |
| `invoices` | Studio invoices with exact monetary fields | `FK client_id RESTRICT`, `status CHECK`, integer `subtotal/discount/tax/total` |
| `invoice_items` | Line items for each invoice | `quantity > 0`, `unit_price >= 0`, `amount >= 0`, `ON DELETE CASCADE` |
| `recurring_bills` | Manual bill reminders (no auto-debit) | `amount > 0`, `status CHECK` |
| `debts` | Installment debt balances and APR in basis points (`apr_bps`) | `original_principal > 0`, `remaining_principal >= 0` |
| `user_preferences` | Theme, collapsed rail, active workspace, AI permissions JSON | `theme CHECK IN ('light','dark','system')` |

## Atomic Mutation Policy

Every operation spanning multiple records runs inside `sqlite.transaction(...)`:
- Creating, updating, duplicating, or deleting a transaction atomically adjusts `accounts.balance`.
- Executing a transfer atomically debits `from_account_id`, credits `to_account_id`, and writes `transfers`.
- Recording a savings goal contribution or withdrawal atomically updates `savings_goals.current_amount`, flips completion status when `current_amount >= target_amount`, and optionally updates the linked account balance.
- Creating an invoice atomically writes `invoices` and all `invoice_items`.
