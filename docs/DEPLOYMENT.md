# Deployment Guide

This guide documents how to run VELORA (`v0.1.0` Commercial Preview) in a controlled self-hosted Node.js environment using the currently implemented Next.js + SQLite stack, and outlines the future architecture blueprint for multi-tenant cloud deployments.

> **Current Release Notice:** VELORA `v0.1.0` has not been deployed to any public cloud host, Vercel project, or GitHub Pages site. All deployments of this preview should remain private or local until production authentication and database hardening are completed (see `docs/SECURITY.md`).

## 1. Runtime Prerequisites

- **Node.js**: 20.x or 22.x LTS (verified on Node.js 22 with native `better-sqlite3` binary compilation support)
- **npm**: 10+
- **Persistent Disk**: Required for SQLite (`data/velora.db`, WAL, and SHM files). Ephemeral serverless filesystems cannot persist SQLite safely.

## 2. Environment Configuration

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Supported runtime variables verified in the current codebase:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VELORA_DB_PATH` | `./data/velora.db` | Absolute or workspace-relative path to the SQLite database file |
| `NODE_ENV` | `production` | Standard Next.js runtime mode |
| `PORT` | `3000` | HTTP port used by `next start` |

## 3. Single-Node Self-Hosted Build & Launch

```bash
# 1. Install dependencies cleanly from the lockfile
npm ci

# 2. Verify TypeScript types and financial integrity tests
npm run typecheck
npm test

# 3. Initialize and seed the local SQLite database
npm run db:init
npm run db:seed

# 4. Build the production Next.js bundle
npm run build

# 5. Start the production server
npm run start
```

The production server listens on `http://localhost:3000` by default (`next start --port 3000`).

### Reverse Proxy & Process Management (Recommended for Private Staging)
- Place VELORA behind a private reverse proxy (such as Nginx or Caddy) with TLS enabled and access restricted via VPN or HTTP basic/SSO authentication.
- Run `npm run start` under a process supervisor (`systemd` or `pm2`) as a single worker instance, because SQLite WAL performs best with a single writer process on local SSD storage.
- Schedule regular consistent SQLite backups using `sqlite3 data/velora.db ".backup '/path/to/backup.db'"` rather than copying the file mid-write.

## 4. Database Reset Utilities

The repository includes CLI helpers in `scripts/` for demo and staging maintenance:

- `npm run db:init`: Creates the SQLite schema with foreign keys and WAL mode enabled.
- `npm run db:seed`: Seeds initial fictional Personal, Business Studio, and Showcase datasets if missing.
- `npm run db:reset-demo`: Resets the standard `personal` and `business` workspaces back to baseline seed figures.
- `npm run db:reset-showcase`: Resets `showcase-personal` and `showcase-business` workspaces back to deterministic presentation figures.

## 5. Future Multi-Tenant Cloud Blueprint (Planned)

The following capabilities are **planned** and **not yet implemented** in `v0.1.0`:

- **PostgreSQL Migration**: Replace SQLite (`better-sqlite3`) with PostgreSQL via Drizzle ORM's `drizzle-orm/pg-core` dialect and versioned SQL migrations.
- **Authentication & Multi-Tenancy**: Introduce user authentication, organization workspaces, and RBAC before exposing public endpoints.
- **Optional Dedicated Backend Services**: Split heavy batch reporting, bank aggregation webhooks, or external AI connectors into dedicated backend services (for example FastAPI or Node worker queues) only when workload requirements justify the operational overhead.
