# Financial Engine

VELORA computes all monetary totals, ledger balances, cash flow bridges, budget utilizations, savings goal progress, and business invoices on the server using exact integer arithmetic in Indonesian Rupiah (IDR).

> **Scope Notice:** VELORA is a management and personal/studio financial tracking engine. It is **not** an audited statutory double-entry accounting system, tax filing platform, or regulated financial advisor.

## 1. Exact Integer Monetary Representation

All monetary columns in SQLite (`accounts.opening_balance`, `accounts.balance`, `transactions.amount`, `transfers.amount`, `budgets.amount`, `savings_goals.target_amount`, `savings_goals.current_amount`, `invoices.subtotal`, `invoices.discount_amount`, `invoices.tax_amount`, `invoices.total_amount`, `invoice_items.unit_price`, `invoice_items.amount`) are stored as SQLite `INTEGER` values representing whole Indonesian Rupiah units (`Rp 1`).

Core arithmetic utilities live in `src/lib/money.ts`:

- `assertSafeRupiah(amount, label)` rejects `NaN`, non-finite numbers, floating-point decimals, and values outside `Number.MAX_SAFE_INTEGER`.
- `assertPositiveRupiah(amount, label)` enforces strictly positive whole Rupiah amounts (`amount > 0`) for transactions, transfers, budgets, goal targets, contributions, and debt payments.
- `sumRupiah(amounts)` accumulates integer slices with safe-integer validation at every addition.
- `formatIDR(amount, options)` formats exact integers using Indonesian thousand separators (`48650000` -> `Rp 48.650.000`) and optional signed/compact forms.

No IEEE-754 floating-point math is used for stored balances, transaction sums, or invoice totals. Percentages (savings rate, budget utilization, revenue share, and tax/discount rounding) compute exact integer ratios rounded cleanly to one decimal place (or nearest Rupiah for invoice tax/discount rows).

## 2. Atomic Ledger Mutations

All state-changing financial operations execute inside `better-sqlite3` `sqlite.transaction(...)` blocks in `src/services/finance-service.ts` with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`.

### Transactions (`createTransaction`, `updateTransaction`, `deleteTransaction`)
- **Create**: Validates active non-archived account and category within the requested `workspaceId`, inserts the transaction row, and updates `accounts.balance` by `+amount` (`income`) or `-amount` (`expense`) in one atomic transaction.
- **Update**: Reverses the previous balance delta on the original account, applies the new delta on the target account (supporting account reassignment, amount edits, and `income`/`expense` type switches), and updates the transaction row atomically.
- **Delete**: Reverses the original delta on the associated account and deletes the transaction row atomically.

### Internal Transfers (`createTransfer`)
- Enforces `fromAccountId !== toAccountId`, checks both accounts belong to the active workspace and are not archived, and verifies `fromAcc.balance >= amount`.
- Records the transfer in `transfers`, deducts `amount` from `fromAccountId`, and credits `amount` to `toAccountId` atomically.
- **Zero Cash Flow Distortion**: Transfers never create rows in `transactions`, so total income, total expenses, net cash flow, and budget spending remain unchanged while total workspace liquidity stays invariant.

### Savings Goal Allocations (`recordSavingsContribution`)
- Records contributions and withdrawals in `savings_contributions` and updates `savings_goals.current_amount` (transitioning `status` to `completed` when `current_amount >= target_amount`).
- When linked to an account (`accountId`), atomically deducts (contribution) or restores (withdrawal) the account balance after verifying sufficient funds.
- **Non-Expense Accounting Rule**: Goal contributions are reserve allocations, not operating expenses, and are never inserted into `transactions`.

## 3. Cash Flow Bridge & Balance Reconciliation

`getDashboardSummary(workspaceId, period, rangeMonths)` computes a reconciled period bridge:

1. **Total Tracked Liquidity (`totalBalance`)**: Sum of `accounts.balance` for all non-archived accounts where `includeInTotal = true`.
2. **Period Income & Expenses**: Sum of `transactions` matching `workspaceId` and `YYYY-MM` period bounds.
3. **Net Cash Flow**: `totalIncome - totalExpenses`.
4. **Savings Rate**: `totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) * 1000) / totalIncome) / 10 : 0`.
5. **Opening & Closing Bridge**: Starting from `totalBalance`, subtracts any net transaction delta occurring strictly after `period-31` to compute exact `closingBalance`, then derives `openingBalance = closingBalance - netCashFlow`.
6. **Multi-Month Series**: Walks backward across `rangeMonths` (default 6 months) to compute exact monthly `income`, `expenses`, `net`, and `closingBalance` points for interactive charts.

## 4. Monthly Budget Engine

`getBudgetsWithSpending(workspaceId, period)` pairs each category budget in `budgets` with actual period expenses from `transactions`:

- `spent`: Sum of `expense` transactions for `(workspaceId, categoryId, period)`.
- `remaining`: `budget.amount - spent` (negative when exceeded).
- `utilizationPercent`: `Math.round((spent * 1000) / budget.amount) / 10`.
- **Budget Status Classification**:
  - `exceeded`: `utilizationPercent > 100`
  - `fixed`: `utilizationPercent === 100 && alertThreshold >= 95`
  - `near_limit`: `utilizationPercent >= alertThreshold` (default 85%)
  - `normal`: Below threshold

## 5. Business Invoice Calculation Engine

`calculateInvoiceTotals(items, discountPercent, taxPercent)` in `src/lib/money.ts` computes deterministic A4 invoice figures:

1. For each line item: `lineAmount = quantity * unitPrice` (positive integer quantity, non-negative integer unit price).
2. `subtotal = sumRupiah(lineAmounts)`
3. `discountAmount = Math.round((subtotal * discountPercent) / 100)` (integer percent 0-100)
4. `taxableBase = subtotal - discountAmount`
5. `taxAmount = Math.round((taxableBase * taxPercent) / 100)` (default PPN 11%, integer percent 0-100)
6. `totalAmount = taxableBase + taxAmount`

Invoices are persisted with their `invoice_items` inside a single SQLite transaction (`createInvoice`). Business Studio receivables (`openArTotal`, `overdueTotal`, `paidInvoicesTotal`) and client revenue share percentages exclude `draft` invoices.

## 6. Deterministic Rule-Based Financial Intelligence

`RuleBasedIntelligenceProvider` (`src/services/intelligence-service.ts`, implementing `IntelligenceProvider` in `src/services/ai-provider.ts`) runs locally against live SQLite ledger calculations:

- **No External AI Calls**: Zero network calls, zero third-party LLM API keys, and zero fabricated telemetry.
- **Explicit Permission Gate**: Inspecting Business Studio metrics requires `permissions.businessWorkspace === true`; otherwise the provider returns a `permissionBlocked: true` notice.
- **Supported Query Scopes**: Spending breakdown and budget diagnosis, month-over-month net savings comparison, savings goal funding pace, recurring bill totals, and Ngoprek Digital Studio revenue/AR/client contribution analysis.

## 7. Automated Verification

Core calculation invariants are verified in `tests/finance-integrity.test.ts` using isolated in-memory SQLite databases (`createInMemoryDb()`):

- Reconciled seeded Personal and Business opening/closing balance bridges.
- Transaction create, edit (including cross-account moves), and delete balance restoration.
- Transfer liquidity invariance and non-expense treatment.
- Budget spending recalculation and threshold state transitions.
- Savings goal contributions remaining excluded from expenses.
- Exact invoice discount + 11% PPN line-item math.
- Strict workspace isolation between `personal`, `business`, `showcase-personal`, and `showcase-business`.
