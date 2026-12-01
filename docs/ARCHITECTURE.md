# System Architecture

VELORA Financial Intelligence (`v0.1.0` Commercial Preview) is architected as a modular, single-process full-stack TypeScript application running on Next.js 15 App Router and embedded SQLite. This architecture keeps local RAM overhead minimal while maintaining clean service boundaries for future multi-tenant PostgreSQL or dedicated API service migration.

![VELORA System Architecture](../assets/diagrams/system-architecture.svg)

## Architectural Layers

| Layer | Location | Responsibility |
| :--- | :--- | :--- |
| **Presentation & Routing** | `src/app/**/page.tsx`, `src/components/` | React 19 UI views, responsive App Shell, tactile buttons, native `<dialog>` modals/drawers, Recharts visualizations, TanStack Table ledgers, Showcase Mode. |
| **Client State & Theme** | `src/features/VeloraContext.tsx` | Active workspace selection, period filter, Light/Dark/System theme sync, sidebar state persistence, live data refresh counter (`dataVersion`), toast queue. |
| **API & Input Validation** | `src/app/api/**/route.ts`, `src/lib/validation.ts`, `src/lib/api-helpers.ts` | 19 Next.js Route Handlers validating all incoming payloads with Zod schemas, scoping queries to `workspaceId`, and mapping domain errors to consistent HTTP status codes. |
| **Financial Domain Engine** | `src/services/finance-service.ts`, `src/lib/money.ts` | Exact integer IDR monetary calculations, atomic multi-table SQLite mutations, cash flow bridge reconciliation, budget utilization, savings goal allocations, invoice totals, and CSV export. |
| **Intelligence Service** | `src/services/ai-provider.ts`, `src/services/intelligence-service.ts` | Provider-independent `IntelligenceProvider` contract currently backed by `RuleBasedIntelligenceProvider` with user-controlled workspace permission checks. |
| **Persistence** | `src/db/schema.ts`, `src/db/client.ts`, `src/db/seed-data.ts` | Drizzle ORM schema across 15 relational SQLite tables via `better-sqlite3` in WAL mode with strict `PRAGMA foreign_keys = ON`. |

## Transaction Processing Pipeline

![VELORA Transaction Processing Flow](../assets/diagrams/transaction-flow.svg)

```mermaid
flowchart LR
  A["User Action (Modal / Drawer)"] --> B["Next.js Route Handler"]
  B --> C["Zod Schema Validation"]
  C --> D["Finance Service (Workspace & Integrity Check)"]
  D --> E["SQLite Atomic Transaction"]
  E --> F["Recalculate Balances, Cash Flow & Budgets"]
  F --> G["Bump UI State & Animate Counters/Charts"]
```

## Workspace Isolation Model

VELORA separates records strictly by `workspace_id` at the database and service layers:

- `personal`: Personal Finance workspace (5 active manual accounts + 1 fictional card statement tracker).
- `business`: Ngoprek Digital Studio agency workspace (separate accounts, categories, clients, invoices, P&L).
- `showcase-personal` & `showcase-business`: Dedicated isolated showcase workspaces used exclusively by `/showcase` and `/showcase/vertical`, resettable without altering main demo records.

## Future Commercial Migration Readiness

Because all SQL reads/writes are encapsulated inside `src/services/finance-service.ts` and all AI insights sit behind `IntelligenceProvider`, migrating to PostgreSQL, FastAPI/dedicated services, or an external LLM provider does not require rewriting React UI components.
