# Development & Showcase Guide

## Available npm Scripts

All commands below match `package.json` exactly:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `npm run dev` | Starts Next.js development server on `http://localhost:3000` |
| `build` | `npm run build` | Compiles production bundle (`next build`, `cpus: 2` concurrency limit) |
| `start` | `npm run start` | Runs lightweight production server on `http://localhost:3000` |
| `typecheck` | `npm run typecheck` | Runs `tsc --noEmit` under TypeScript strict mode |
| `test` | `npm test` | Runs Vitest financial integrity suite (`tests/finance-integrity.test.ts`) |
| `test:watch` | `npm run test:watch` | Runs Vitest in interactive watch mode |
| `db:init` | `npm run db:init` | Initializes SQLite schema in `data/velora.db` |
| `db:seed` | `npm run db:seed` | Seeds fictional Personal, Business, and Showcase datasets |
| `db:reset-demo` | `npm run db:reset-demo` | Resets `personal` and `business` demo workspaces to baseline |
| `db:reset-showcase` | `npm run db:reset-showcase` | Resets only `showcase-personal` and `showcase-business` workspaces |

## Directory Organization

```text
velora-finance/
  src/
    app/            # App Router pages & 19 API Route Handlers
    components/     # Modular UI primitives, charts, shell, and domain views
    db/             # Drizzle schema, SQLite client, and idempotent seeders
    features/       # Global VeloraContext (workspace, theme, modals, toasts)
    lib/            # Exact integer IDR utilities, Zod schemas, API helpers
    services/       # Finance calculation engine & rule-based intelligence
    styles/         # Semantic design tokens (tokens.css) & component styles
    types/          # Shared TypeScript interfaces
  public/branding/  # Runtime SVG/PNG app icon and favicon assets
  assets/           # Private repo branding, screenshots, diagrams, showcase media
  scripts/          # CLI database initialization, seed, and reset scripts
  docs/             # Technical and commercial documentation
  tests/            # Vitest financial calculation & integrity tests
```

## Using Showcase Mode for TikTok & Reels Recording

1. Start the lightweight production build (`npm run start`) to ensure smooth frame rates on 8 GB machines.
2. Open `http://localhost:3000/showcase` for landscape `16:9` screen recording:
   - Showcase Mode automatically switches to the isolated `showcase-personal` and `showcase-business` SQLite workspaces so your main demo records are never modified.
   - Click **Start Showcase (45s)** to run the 9-stage interactive choreography (Brand Reveal -> Flagship Overview -> Live Expense Entry -> Cash Flow Bridge -> Budgets & Goals -> Business Studio -> Velora Intelligence -> Deep Space Dark Mode -> Final Reveal).
   - Use **Pause**, **Resume**, **Restart**, **Fullscreen**, or **Exit** at any point.
3. Open `http://localhost:3000/showcase/vertical` for vertical `9:16` (`1080x1920` reference) recording:
   - Interactive real components sit inside the social-safe center area away from typical TikTok/Reels overlays.
   - Switch between **Overview**, **Budgets**, **Goals**, toggle **Light / Dark**, and trigger the live **+ Add Transaction** orange button directly inside the vertical frame.
4. Reset the showcase ledger anytime with **Restart**, via Settings, or by running `npm run db:reset-showcase`.
