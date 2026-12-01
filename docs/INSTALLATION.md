# Installation & Local Setup

This guide covers setting up VELORA Financial Intelligence (`velora-finance`) on a local developer workstation from the private master repository.

## Prerequisites

- **Node.js**: `v22.x` recommended (verified on Node.js `v22.23.5`).
- **Package Manager**: `npm` (bundled with Node.js) or `pnpm`.
- **Operating System**: macOS (Intel or Apple Silicon), Linux, or Windows with Node native addon support for `better-sqlite3`.
- **No external services required**: Do not install or run Docker, PostgreSQL, Redis, or local AI model runtimes for `v0.1.0`.

## Step-by-Step Setup

1. **Clone the private repository** (requires authorized GitHub access to `dandisetiawanco/velora-finance`):
   ```bash
   git clone https://github.com/dandisetiawanco/velora-finance.git
   cd velora-finance
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment (optional)**:
   VELORA runs out of the box with defaults (`VELORA_DB_PATH=./data/velora.db`). To customize locally:
   ```bash
   cp .env.example .env.local
   ```
   Never commit `.env` or `.env.local`.

4. **Initialize a fresh SQLite database**:
   ```bash
   npm run db:init
   ```
   Creates `data/velora.db` with all 15 relational tables, foreign keys, CHECK constraints, and indexes.

5. **Seed the fictional sample and showcase datasets**:
   ```bash
   npm run db:seed
   ```
   Seeds idempotently across `personal`, `business`, `showcase-personal`, and `showcase-business`.

6. **Run the application**:
   - **Development mode**:
     ```bash
     npm run dev
     ```
   - **Production mode (lowest RAM usage, recommended on 8 GB laptops)**:
     ```bash
     npm run build
     npm run start
     ```

7. **Open in browser**:
   - Flagship Overview: `http://localhost:3000`
   - Welcome & Demo Entry: `http://localhost:3000/welcome`
   - Promotional Showcase Mode: `http://localhost:3000/showcase`
   - 9:16 Vertical Presentation: `http://localhost:3000/showcase/vertical`

## Verification Commands

```bash
npm run typecheck   # Strict TypeScript validation (tsc --noEmit)
npm test            # Vitest financial calculation & integrity suite
```
