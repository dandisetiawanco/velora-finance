# Changelog

All notable releases for **VELORA Financial Intelligence** are documented in this file.

## [v0.1.0] - Commercial Preview

**Release Status:** Private Commercial Preview (Initial Private Master Release)
**Engineered by:** NGOPREK DIGITAL

### Implemented Modules & Capabilities
- **Pixel-Accurate VELORA Interface**: Built directly from the master FigCraft design with original faceted V brand identity, semantic CSS design tokens (`Meta Blue #0866FF`, `Vivid Orange #FF7139`, `Fresh Lime #BDF478`, `Sun Yellow #FFD447`, `Deep Space #080E1C`), tactile offset-shadow buttons, Inter typography, Light/Dark theme persistence, and responsive layouts down to `390px` mobile.
- **Dual Workspace Architecture**: Strict workspace isolation between **Personal Finance** and **Business Studio (Ngoprek Digital Studio)**, plus isolated **Showcase Mode** workspaces (`showcase-personal`, `showcase-business`) with one-click reset.
- **Exact Integer IDR Financial Engine**: Safe integer Rupiah arithmetic (`src/lib/money.ts`) and atomic SQLite transactions (`src/services/finance-service.ts`) backed by Drizzle ORM 0.41.0 and `better-sqlite3` 11.10.0 in WAL mode.
- **Personal Finance Suite**:
  - Personal Overview dashboard with KPI cards, 6-month Cash Flow chart, Spending Breakdown donut, Financial Health Gauge, Highlight Insight card, and Recent Transactions table.
  - Full Transaction Ledger with TanStack Table, multi-facet filtering, sorting, pagination, create/edit/duplicate/delete modals, and live CSV export.
  - Accounts & Wallets manual ledger management with atomic inter-account transfers that preserve net cash flow integrity.
  - Cash Flow period bridge (`Opening Balance + Income - Expenses = Closing Balance`).
  - Monthly Budgets with live spending reconciliation and threshold status detection (`normal`, `near_limit`, `fixed`, `exceeded`).
  - Savings Goals with progress tracking and atomic contributions/withdrawals excluded from operating expenses.
  - Recurring Bills & Subscriptions tracker and Debt Management installment tracker.
- **Business Studio Suite**:
  - Dedicated dark-header Business Mode sidebar and Ngoprek Digital Studio Overview (`Revenue`, `Operating Expenses`, `Net Operating Profit`, `AR/AP`, Client Revenue Contribution, and Invoice table).
  - Live A4 Invoice Editor & Preview with line-item math, discount percentage, 11% PPN calculation, status updates (`draft`, `pending`, `paid`, `overdue`), and print/save PDF styling.
  - Clients Directory with billed totals, open receivables, and revenue share breakdown.
  - Financial Reports Center with 6 live management statement views, CSV export, and print-ready executive summaries.
- **Deterministic Rule-Based Intelligence & Forecasting**:
  - Local `RuleBasedIntelligenceProvider` querying live SQLite data with explicit user-controlled data permission toggles and transparent preview disclaimers.
  - Interactive Forecasting projections driven by current income, expense, and savings pace metrics.
- **Quality & Verification**:
  - 37 compiled routes (18 UI pages + 19 Zod-validated API route handlers).
  - Automated Vitest financial integrity suite (`tests/finance-integrity.test.ts`: 7/7 passing).
  - Strict TypeScript check (`tsc --noEmit`: 0 errors).
  - WCAG AA contrast verification across core light and dark brand pairings.
  - Comprehensive private commercial documentation pack (`docs/`), proprietary `LICENSE`, `THIRD_PARTY_LICENSES.md`, animated/static SVG hero banners, architecture diagrams, and real desktop/dark/mobile showcase captures.

### Known Limitations in `v0.1.0`
- **Single-User Local Preview**: No multi-user authentication, role-based access control, or public cloud hardening yet; do not store real sensitive customer financial data on public hosts.
- **Manual Ledgers Only**: No live bank or e-wallet API integration; the `Import CSV Statement (Preview)` button on `/accounts` is a preview stub.
- **Rule-Based Intelligence Only**: Velora Intelligence uses deterministic local SQLite rules; no external LLM or live generative AI provider is connected.
- **Currency Formatting Scope**: Active arithmetic and display are calibrated for Indonesian Rupiah (`IDR`); multi-currency FX conversion is planned for future releases.
- **Overview Table Scroll on 1440px**: On the Personal Overview (`/`) card at `1440x900`, the embedded Recent Transactions table wrapper scrolls horizontally by ~29px for the trailing `Status` badge; the full `/transactions` page renders all columns unclipped.
