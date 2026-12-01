# Third-Party Dependency License Inventory

This document catalogs the third-party software packages and font assets referenced by `VELORA Financial Intelligence` (`velora-finance`), audited directly against `package.json` and `package-lock.json` on 2026-12-01.

VELORA's proprietary copyright notice (`LICENSE`) applies solely to NGOPREK DIGITAL's original source code, branding, and documentation and does not supersede the licenses of any third-party components listed below.

---

## 1. Direct Runtime & Development Dependencies

| Package | Resolved Version | Scope | License | Commercial Redistribution Notes |
| :--- | :--- | :--- | :--- | :--- |
| `next` | `15.5.29` | Runtime | `MIT` | Retain copyright & MIT notice |
| `react` | `19.3.1` | Runtime | `MIT` | Retain copyright & MIT notice |
| `react-dom` | `19.3.1` | Runtime | `MIT` | Retain copyright & MIT notice |
| `motion` | `12.43.0` | Runtime | `MIT` | Retain copyright & MIT notice |
| `recharts` | `2.15.4` | Runtime | `MIT` | Retain copyright & MIT notice |
| `@tanstack/react-table` | `8.21.3` | Runtime | `MIT` | Retain copyright & MIT notice |
| `react-hook-form` | `7.92.0` | Runtime | `MIT` | Retain copyright & MIT notice |
| `@hookform/resolvers` | `5.9.2` | Runtime | `MIT` | Retain copyright & MIT notice |
| `zod` | `3.25.76` | Runtime | `MIT` | Retain copyright & MIT notice |
| `lucide-react` | `0.487.0` | Runtime | `ISC` | Retain copyright & ISC notice |
| `clsx` | `2.1.1` | Runtime | `MIT` | Retain copyright & MIT notice |
| `better-sqlite3` | `11.10.0` | Runtime | `MIT` (bundles Public Domain SQLite C amalgamation) | Retain MIT copyright notice |
| `drizzle-orm` | `0.41.0` | Runtime | `Apache-2.0` | Preserve Apache-2.0 license, copyright, and NOTICE disclosures |
| `typescript` | `5.9.3` | Dev / Build | `Apache-2.0` | Build-time only; preserve notices if redistributed |
| `vitest` | `3.2.7` | Dev / Test | `MIT` | Dev/test only |
| `tsx` | `4.23.15` | Dev / CLI | `MIT` | Dev/script execution |
| `drizzle-kit` | `0.30.6` | Dev / Migrations | `MIT` | Dev migration tooling |
| `Inter` (via `next/font/google`) | Google Fonts | Runtime Typography | `SIL Open Font License 1.1` | Commercial embedding permitted; do not sell font files standalone |

---

## 2. Lockfile License Distribution (All Resolved Packages)

Audited across all resolved entries in `package-lock.json`:

| License Identifier | Package Count | Category |
| :--- | ---: | :--- |
| `MIT` | 267 | Permissive |
| `Apache-2.0` | 21 | Permissive (Notice / Patent Grant) |
| `ISC` | 21 | Permissive |
| `LGPL-3.0-or-later` | 10 | Weak Copyleft (Optional transitive `@img/sharp-libvips-*`) |
| `BSD-3-Clause` | 5 | Permissive |
| `Apache-2.0 AND LGPL-3.0-or-later` | 3 | Mixed Permissive + Weak Copyleft (`@img/sharp-win32-*`) |
| `Apache-2.0 AND LGPL-3.0-or-later AND MIT` | 1 | Mixed (`@img/sharp-wasm32`) |
| `CC-BY-4.0` | 1 | Attribution (`caniuse-lite`, build-time) |
| `(MIT OR WTFPL)` | 1 | Dual Permissive (`expand-template`, choose `MIT`) |
| `(BSD-2-Clause OR MIT OR Apache-2.0)` | 1 | Multi-license (`rc`, choose `MIT`) |
| `BlueOak-1.0.0` | 1 | Permissive |
| `0BSD` | 1 | Permissive |
| `MIT AND ISC` | 1 | Permissive (`victory-vendor`) |

---

## 3. Items Flagged for Owner Legal Review Before Commercial Distribution

No dependencies have been automatically removed or replaced. Before shipping packaged commercial binaries, self-hosted enterprise bundles, or customer source licenses, the owner should review the following items:

1. **Optional `@img/sharp-libvips-*` / `@img/sharp-win32-*` / `@img/sharp-wasm32` (`LGPL-3.0-or-later`)**:
   - Introduced as optional platform dependencies via Next.js image optimization.
   - VELORA currently sets `images: { unoptimized: true }` in `next.config.ts` and does not invoke Sharp image processing at runtime.
   - **Action for commercial packaging**: If redistributing `node_modules` or compiled self-hosted distributions to customers, either omit optional Sharp packages when unused or satisfy LGPL-3.0 dynamic-linking / source-offer requirements.
2. **Apache-2.0 Attribution (`drizzle-orm`, `typescript`, and 19 transitive packages)**:
   - Commercial redistribution requires bundling the Apache-2.0 license text and any upstream `NOTICE` files inside the customer release package.
3. **`caniuse-lite` (`CC-BY-4.0`)**:
   - Transitive browser-compatibility database used at build time by Next.js / Browserslist. If redistributed in packaged builds, preserve upstream attribution.
4. **Google Font `Inter` (`OFL-1.1`)**:
   - Commercial product bundling is allowed by SIL OFL 1.1; preserve the OFL license notice and do not sell font files standalone.
5. **No GPL / AGPL Dependencies Found**:
   - Zero `GPL-*` or `AGPL-*` packages were detected in `package-lock.json`.
