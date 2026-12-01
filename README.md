<div align="center">
  <a href="assets/github/velora-hero-static.svg">
    <img src="assets/github/velora-hero-animated.svg" alt="VELORA Financial Intelligence: Your money, in focus. Commercial Preview v0.1.0 engineered by NGOPREK DIGITAL" width="100%" />
  </a>

  <p>
    <sub>
      Prefer a reduced-motion view? Open the <a href="assets/github/velora-hero-static.svg">static SVG hero banner</a>.
    </sub>
  </p>

  <p>
    <a href="#product-showcase">Showcase</a>
    &nbsp;&middot;&nbsp;
    <a href="#core-features">Core Features</a>
    &nbsp;&middot;&nbsp;
    <a href="#financial-calculation-engine">Financial Engine</a>
    &nbsp;&middot;&nbsp;
    <a href="#system-architecture">Architecture</a>
    &nbsp;&middot;&nbsp;
    <a href="#getting-started">Getting Started</a>
    &nbsp;&middot;&nbsp;
    <a href="#documentation">Documentation</a>
    &nbsp;&middot;&nbsp;
    <a href="#commercial-status">Commercial Status</a>
  </p>
</div>

---

## Product Introduction

**VELORA** is a proprietary financial intelligence and management platform engineered by **NGOPREK DIGITAL** for individuals, freelancers, entrepreneurs, creative agencies, and growing studios.

> **Your money, in focus.** Make every rupiah count.

Built directly from the completed **VELORA** master visual design system into a full-stack Next.js and SQLite application, VELORA brings reconciled multi-account ledgers, monthly cash flow bridges, category budgets, savings goals, recurring bills, debt tracking, business studio operations, print-ready A4 invoicing, and deterministic rule-based financial insights into one unified workspace.

- **Release Status:** Commercial Preview (`v0.1.0`)
- **Repository Access:** Private Commercial Master (`dandisetiawanco/velora-finance`)
- **Ownership:** Proprietary Software, All Rights Reserved (`LICENSE`)
- **Brand Credit:** Engineered by [NGOPREK DIGITAL](https://www.ngoprekdigital.site/)

---

## Product Showcase

Every screenshot below is captured directly from the running VELORA application (`http://localhost:3000`) backed by live SQLite data.

### Platform Overview

![VELORA Feature Overview](assets/showcase/velora-feature-overview.svg)

### Desktop Workspace (Light Mode)

| Personal Overview | Reconciled Transaction Ledger |
| :---: | :---: |
| ![Personal Overview](assets/screenshots/desktop/01-personal-overview.png) | ![Transactions Ledger](assets/screenshots/desktop/02-transactions.png) |
| *KPI cards, 6-month income vs expense chart, spending donut, and rule-based highlight* | *TanStack Table ledger with search, multi-facet filtering, sorting, CRUD, and CSV export* |

| Accounts & Manual Wallets | Cash Flow Period Bridge |
| :---: | :---: |
| ![Accounts and Wallets](assets/screenshots/desktop/03-accounts-wallets.png) | ![Cash Flow Analytics](assets/screenshots/desktop/04-cash-flow.png) |
| *Multi-account liquidity tracking with atomic transfers and manual-ledger transparency* | *Reconciled Opening Balance + Income - Expenses = Closing Balance bridge* |

| Monthly Budgets | Savings Goals |
| :---: | :---: |
| ![Monthly Budgets](assets/screenshots/desktop/05-budgets.png) | ![Savings Goals](assets/screenshots/desktop/06-savings-goals.png) |
| *Live category caps with normal, near-limit, fixed, and exceeded threshold detection* | *Progress tracking with atomic reserve allocations excluded from operating expenses* |

### Business Studio, Invoicing & Intelligence

| Business Studio (Ngoprek Digital Studio) | Live A4 Invoice Editor & Preview |
| :---: | :---: |
| ![Business Studio Overview](assets/screenshots/desktop/07-business-studio.png) | ![A4 Invoice Editor](assets/screenshots/desktop/08-invoice-editor-a4.png) |
| *Dedicated dark-header Business Mode with revenue, operating expenses, net profit, and AR/AP* | *Real-time line items, discount percentage, 11% PPN math, status workflow, and PDF print styling* |

| Financial Reports Center | Velora Intelligence (Rule-Based Preview) |
| :---: | :---: |
| ![Financial Reports Center](assets/screenshots/desktop/09-financial-reports.png) | ![Velora Intelligence](assets/screenshots/desktop/10-velora-intelligence.png) |
| *Six live management statements with CSV export and print-ready executive summaries* | *Deterministic local SQLite insight engine with explicit user-controlled data permissions* |

### Dark Theme & Responsive Mobile Experience

| Dark Mode Overview | Mobile Responsive (`390px` Width) |
| :---: | :---: |
| ![Dark Mode Overview](assets/screenshots/dark/01-dark-overview.png) | <img src="assets/screenshots/mobile/01-mobile-overview.png" alt="Mobile Overview" width="260" /> |
| *Persistent semantic dark theme calibrated on Deep Space `#080E1C` surfaces* | *Zero horizontal overflow (`0px`) with sticky bottom tab bar and touch-sized controls* |

<details>
<summary><strong>View Promotional Showcase Frames (Landscape 16:9 & Vertical 9:16)</strong></summary>

<br />

![VELORA Landscape Showcase 1920x1080](assets/showcase/velora-landscape-1920x1080.png)

<p align="center">
  <img src="assets/showcase/velora-vertical-1080x1920.png" alt="VELORA Vertical Showcase 1080x1920" width="420" />
</p>

</details>

---

## Core Features

VELORA distinguishes clearly between implemented capabilities, simplified local-first workflows, and preview-only stubs.

### Completed in `v0.1.0`
- **Dual Workspace Isolation**: Independent ledgers for **Personal Finance** (`personal`) and **Business Studio** (`business`), plus isolated **Showcase Mode** workspaces (`showcase-personal`, `showcase-business`) with one-click reset.
- **Full Transaction Ledger**: Create, edit, duplicate, delete, search, filter (type, category, account, period), sort, paginate, and export transactions to CSV using TanStack Table and Zod-validated API routes.
- **Accounts, Wallets & Atomic Transfers**: Track cash, bank, digital wallet, savings, business, and credit statement accounts; move money between accounts atomically without distorting income, expenses, or budgets.
- **Cash Flow Analytics**: Interactive 6-month / multi-period Recharts visualizations with exact opening-to-closing balance reconciliation.
- **Monthly Budgets**: Per-category monthly limits with real-time spent/remaining calculation and status alerts (`normal`, `near_limit`, `fixed`, `exceeded`).
- **Savings Goals**: Target milestones with atomic contributions and withdrawals optionally linked to workspace accounts.
- **Business Studio & A4 Invoicing**: Client directory with revenue concentration metrics, invoice status management (`draft`, `pending`, `paid`, `overdue`), line-item discount and 11% PPN calculations, and `@media print` A4 invoice export.
- **Financial Reports Center**: Six live management report views derived directly from SQLite totals, with CSV download and browser print/save-to-PDF support.
- **Bills, Subscriptions & Debt Tracking**: Manual recurring bill status tracking (`upcoming`, `paid`, `reminder`) and installment debt payoff recording.
- **Global Command Search & Theme Persistence**: Cross-entity search (`Cmd+K`) and persisted Light/Dark preferences stored in SQLite.

### Simplified / Local-First in `v0.1.0`
- **Local Manual Ledger**: All accounts operate as manually maintained ledgers with fictional showcase seed data (`src/db/seed-data.ts`). No live open-banking connections or real bank credentials are used.
- **Single-User Local Preview**: Workspace switching and preferences persist locally in SQLite without multi-user authentication or public cloud RBAC yet.
- **IDR-First Arithmetic**: All calculations and formatting operate in exact integer Indonesian Rupiah (`IDR`). Multi-currency FX conversion is planned for future releases.
- **Management Reporting Only**: Business Studio P&L and Financial Reports provide operational management summaries and are **not** audited statutory accounting filings.

### Preview-Only Stubs in `v0.1.0`
- **Import CSV Statement (Preview)**: Shown transparently on `/accounts` as a preview placeholder; automated bank statement ingestion and column mapping are planned.
- **Velora Intelligence (Rule-Based Preview)**: Uses deterministic local SQLite computation only; no external LLM or live generative AI API is connected.

---

## Financial Intelligence

VELORA includes a local, deterministic **Velora Intelligence** module (`src/services/intelligence-service.ts`) implementing a clean `IntelligenceProvider` contract (`src/services/ai-provider.ts`):

- **100% Local SQLite Execution**: Answers natural-language preset and custom queries on spending drivers, month-over-month net savings, savings goal funding pace, recurring bill totals, and Business Studio revenue/receivables directly from live database figures.
- **User-Controlled Data Permissions**: Four explicit permission switches (`personalTransactions`, `monthlyBudgets`, `savingsGoals`, `businessWorkspace`) persist in SQLite. Querying Business Studio data while `businessWorkspace` is disabled returns a clear `permissionBlocked` response rather than leaking cross-workspace data.
- **Transparent Preview Boundary**: Every intelligence response clearly states that it is a deterministic rule-based preview, not live generative AI or regulated financial advice. External AI providers remain an opt-in future roadmap milestone.

---

## Financial Calculation Engine

All financial totals are computed on the server in `src/lib/money.ts` and `src/services/finance-service.ts` with zero floating-point drift:

| Rule | Implementation Guarantee |
| --- | --- |
| **Integer IDR Storage** | All monetary fields are stored as SQLite `INTEGER` whole Rupiah units and validated via `assertSafeRupiah` / `assertPositiveRupiah`. |
| **Atomic Ledger Updates** | Transaction create, edit (including account reassignment and type switches), and delete execute inside `sqlite.transaction(...)` blocks to keep account balances exact. |
| **Transfer Invariance** | Internal transfers deduct from source and credit destination atomically without creating `transactions` rows, preserving total liquidity and cash flow accuracy. |
| **Non-Expense Savings** | Savings goal contributions adjust reserves and optional funding accounts inside atomic transactions and never inflate operating expenses. |
| **Period Balance Bridge** | `openingBalance + totalIncome - totalExpenses = closingBalance`, verified continuously backward from current reconciled account totals. |
| **Invoice Math** | `subtotal -> discountAmount -> taxableBase -> taxAmount (e.g. 11% PPN) -> totalAmount`, validated with integer percentages (`0-100`) and positive integer quantities. |

For formulas and reconciliation details, see [`docs/FINANCIAL_ENGINE.md`](docs/FINANCIAL_ENGINE.md).

---

## Design System

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/velora-lockup-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/velora-lockup-light.svg" />
    <img src="assets/branding/velora-lockup-light.svg" alt="VELORA Brand Lockup" height="44" />
  </picture>
</div>

<br />

VELORA preserves the original FigCraft brand language through semantic CSS design tokens (`src/styles/tokens.css` and `src/styles/velora.css`, backed by `src/styles/velora-tokens.dtcg.json`) rather than generic UI kit defaults:

| Token | Hex | Role |
| --- | --- | --- |
| **Meta Blue** | `#0866FF` | Primary brand identity, active navigation, income series, primary balance card |
| **Vivid Orange** | `#FF7139` | Primary tactile action buttons (`+ Add Transaction`, `+ Create Invoice`), expense series |
| **Fresh Lime** | `#BDF478` | Positive savings rate pills, Business Studio active toggle, highlight insight card |
| **Sun Yellow** | `#FFD447` | Alert badge pill, receivables/payables KPI highlight, near-limit warning accent |
| **Deep Space** | `#080E1C` | Business Mode header, Dark Theme base canvas, tactile button offset shadow ink |

- **Typography**: `Inter` loaded via `next/font/google` with tabular numerals (`font-variant-numeric: tabular-nums`) for aligned Rupiah figures.
- **Tactile Controls**: Signature solid `2px` ink borders with crisp offset shadows on primary action controls and active switches.
- **Accessibility**: 10 core light/dark brand color pairings verified at WCAG AA contrast thresholds (`4.5:1+` normal text, `3:1+` large UI elements).

Full token and component guidance is documented in [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

---

## System Architecture

![VELORA System Architecture](assets/diagrams/system-architecture.svg)

### Atomic Ledger & Transaction Flow

![VELORA Transaction Flow](assets/diagrams/transaction-flow.svg)

### Workspace & Service Boundary

```mermaid
flowchart LR
  UI["Next.js App Router UI\n(18 Pages | Light & Dark | Mobile)"]
  API["Next.js Route Handlers\n(19 Zod-Validated API Endpoints)"]
  SVC["Financial & Intelligence Services\n(finance-service.ts | intelligence-service.ts)"]
  MATH["Exact Integer IDR Math\n(src/lib/money.ts)"]
  DB["SQLite WAL + Drizzle ORM\n(15 Tables | Foreign Keys ON)"]

  UI --> API
  API --> SVC
  SVC --> MATH
  SVC --> DB
```

### Actual Implemented Technology Stack

Exact resolved package versions verified against `package.json` and `package-lock.json`:

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js `15.5.29` (App Router), React `19.3.1`, TypeScript `5.9.3` (strict mode), Semantic CSS design tokens, Motion `12.43.0`, Recharts `2.15.4`, TanStack Table `8.21.3`, React Hook Form `7.92.0`, Lucide React `0.487.0`, Inter typography |
| **Validation** | Zod `3.25.76` with `@hookform/resolvers` `5.9.2` |
| **Backend & Database** | Next.js Route Handlers, SQLite via `better-sqlite3` `11.10.0` (WAL mode), Drizzle ORM `0.41.0`, Drizzle Kit `0.30.6` |
| **Testing & Tooling** | Vitest `3.2.7`, `tsx` `4.23.15`, TypeScript `tsc --noEmit` |

> **Stack Accuracy Note:** FastAPI, PostgreSQL, Redis, external AI APIs, and live bank integrations are **not** implemented in `v0.1.0`. The modular service layer is structured to support future commercial migrations cleanly (see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)).

---

## Verified Performance & Quality Metrics

All figures below were measured directly on the built `v0.1.0` codebase:

| Verification Check | Measured Result |
| --- | --- |
| **Compiled App & API Routes** | `37` routes (`18` UI pages + `19` API Route Handlers) |
| **TypeScript Strict Check** | `0` errors (`npm run typecheck`) |
| **Financial Integrity Test Suite** | `7 / 7` passed (`tests/finance-integrity.test.ts` via Vitest) |
| **Production Build (`npm run build`)** | Clean pass in `~7.3s` |
| **Production Server Process RSS** | `~146.1 MB` `next-server` (`~170 MB` total Node process tree; distinct from host RAM) |
| **Live Browser QA** | `0` console errors across verified flows |
| **Mobile Layout Integrity (`390x844`)** | `0px` horizontal document overflow |
| **Color Contrast Audit** | `10 / 10` core light & dark pairings pass WCAG AA |

*Known minor visual item in `v0.1.0`: On the Personal Overview (`/`) card at `1440x900`, the embedded Recent Transactions table scrolls internally by ~29px for the trailing `Status` badge; the dedicated `/transactions` view displays all columns unclipped.*

---

## Getting Started

### Prerequisites
- Node.js `20.x` or `22.x` LTS
- npm `10+`

### Local Installation & Run

```bash
# 1. Clone the private repository (authorized NGOPREK DIGITAL maintainers only)
git clone https://github.com/dandisetiawanco/velora-finance.git
cd velora-finance

# 2. Configure local environment variables (optional; defaults to ./data/velora.db)
cp .env.example .env.local

# 3. Install dependencies from the lockfile
npm ci

# 4. Initialize the SQLite schema and seed fictional demo/showcase datasets
npm run db:init
npm run db:seed

# 5. Start the local development server on http://localhost:3000
npm run dev
```

### Available npm Scripts (`package.json`)

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run Next.js development server on `http://localhost:3000` |
| `npm run build` | Compile production Next.js build |
| `npm run start` | Start production server on `http://localhost:3000` |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm test` | Run automated Vitest financial integrity suite |
| `npm run test:watch` | Run Vitest in watch mode during development |
| `npm run db:init` | Initialize SQLite tables, indexes, foreign keys, and WAL mode |
| `npm run db:seed` | Populate initial fictional Personal, Business Studio, and Showcase records |
| `npm run db:reset-demo` | Reset `personal` and `business` workspaces to clean baseline seed state |
| `npm run db:reset-showcase` | Reset `showcase-personal` and `showcase-business` workspaces for demos |

---

## Commercial Status

**VELORA** (`v0.1.0` Commercial Preview) is proprietary commercial software owned by **NGOPREK DIGITAL**.

- **Proprietary License**: All source code, calculation services, visual assets, and documentation are protected under [`LICENSE`](LICENSE) (All Rights Reserved). No open-source grant is provided for VELORA itself.
- **Third-Party Compliance**: Open-source runtime and development dependencies are cataloged with license classifications and pre-distribution review notes in [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
- **Security Readiness Notice**: `v0.1.0` is intended for local evaluation, showcase presentations, and internal commercial development. Do not expose this preview to the public internet with sensitive customer financial data until production authentication, PostgreSQL persistence, and security hardening are completed (see [`docs/SECURITY.md`](docs/SECURITY.md)).

---

## Documentation

Complete engineering, operational, and commercial documentation lives in [`docs/`](docs/):

| Document | Description |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System topology, route architecture, workspace isolation, and future backend boundaries |
| [`docs/INSTALLATION.md`](docs/INSTALLATION.md) | Environment setup, SQLite initialization, and seed verification |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local workflow, codebase structure, testing, and quality checks |
| [`docs/API.md`](docs/API.md) | Full reference for all 19 Zod-validated Next.js API Route Handlers |
| [`docs/DATABASE.md`](docs/DATABASE.md) | 15-table SQLite schema, Drizzle definitions, foreign keys, and WAL concurrency |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Original FigCraft visual language, color tokens, typography, motion, and accessibility |
| [`docs/FINANCIAL_ENGINE.md`](docs/FINANCIAL_ENGINE.md) | Exact integer IDR arithmetic, atomic transfers, cash flow bridge, budgets, and invoice math |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Current validation & isolation controls, repo hygiene, and production hardening checklist |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Self-hosted Node.js + SQLite setup and future multi-tenant cloud blueprint |
| [`docs/COMMERCIAL.md`](docs/COMMERCIAL.md) | Proprietary ownership, private master vs customer distribution model, and compliance notes |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Planned commercial phases (clearly separated from `v0.1.0` implemented scope) |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Detailed `v0.1.0` Commercial Preview release notes and known limitations |

---

## Roadmap

Upcoming commercial milestones are **Planned** (not yet implemented in `v0.1.0`). Highlights from [`docs/ROADMAP.md`](docs/ROADMAP.md):

- **Production Core** *(Planned)*: Multi-user authentication & RBAC, PostgreSQL backend via Drizzle, security hardening (CSP/CSRF/rate limiting/audit trails), and SaaS licensing architecture.
- **Workflow Automation** *(Planned)*: Real CSV/bank statement import, multi-currency FX accounts, scheduled recurring transaction engine, Indonesian PPN/PPh tax reports, team roles, and native server-side PDF/email digests.
- **Intelligence & Ecosystem** *(Planned)*: Optional external LLM adapters over `IntelligenceProvider`, interactive runway stress-test forecasting, licensed open-banking connectors, optional FastAPI analytics boundary, and mobile companion experience.

---

## Credits

<div align="center">
  <p><strong>Engineered by NGOPREK DIGITAL</strong><br /><em>Connect. Collaborate. Create.</em></p>
  <p>
    <a href="https://github.com/dandisetiawanco">GitHub (@dandisetiawanco)</a>
    &nbsp;&middot;&nbsp;
    <a href="https://www.dandisetiawan.id/">Dandi Setiawan</a>
    &nbsp;&middot;&nbsp;
    <a href="https://www.ngoprekdigital.site/">NGOPREK DIGITAL</a>
    &nbsp;&middot;&nbsp;
    <a href="https://www.instagram.com/ngoprekdigital/">Instagram (@ngoprekdigital)</a>
  </p>
</div>
