# Commercial Licensing & Distribution

VELORA is a proprietary commercial software product owned and engineered by **NGOPREK DIGITAL**.

## 1. Intellectual Property Ownership

- **Owner**: NGOPREK DIGITAL (maintained under `dandisetiawanco/velora-finance`).
- **Protected Assets**: Application source code, server-side financial calculation engine, database schema, semantic design tokens, custom interactive components, original VELORA logo and brand assets, documentation, and showcase media.
- **License Model**: Proprietary, All Rights Reserved (see root `LICENSE`). VELORA is **not** released under MIT, Apache-2.0, GPL, BSD, or any open-source license.
- **Private Master Repository**: This GitHub repository is the private commercial master codebase. It must remain strictly private, with no public mirrors, public forks, GitHub Pages deployments, or unapproved external file hosting.

## 2. Commercial Product Positioning (`v0.1.0` Commercial Preview)

VELORA is built as a unified personal and business financial intelligence platform tailored for:

- Individuals tracking multi-account Indonesian Rupiah cash flow, monthly budgets, bills, debt obligations, and savings goals.
- Freelancers, consultants, and independent creators separating personal finances from studio client work.
- Creative studios and small agencies managing operating expenses, client directories, receivables, and print-ready A4 invoices with discount and PPN calculations.

### Current Release Boundary
- `v0.1.0` is an internal **Commercial Preview** intended for product showcases, portfolio presentations, stakeholder review, and ongoing commercial product engineering.
- Multi-user authentication, billing/subscription enforcement, live bank sync, and audited statutory accounting are planned for future commercial releases (see `docs/ROADMAP.md`).

## 3. Separation of Private Master vs Future Customer Distribution

When NGOPREK DIGITAL prepares VELORA for commercial distribution (SaaS hosting or licensed self-hosted packages), customer deliverables must be packaged separately from this master repository:

- **Private Master Repository (`dandisetiawanco/velora-finance`)**: Contains internal engineering history, showcase assets, planning documentation, and unreleased commercial source code. Never grant direct public or unlicensed access.
- **Future Customer Distribution Artifact**: Built cleanly from tagged releases with internal showcase/marketing files excluded, accompanied by owner-approved commercial license terms, EULA, and third-party license notices.

## 4. Third-Party Open-Source Dependency Compliance

VELORA builds on vetted open-source libraries (such as Next.js, React, Drizzle ORM, Better SQLite3, Recharts, TanStack Table, Motion, Zod, and Lucide React).

- Complete direct and transitive dependency inventory is tracked in `THIRD_PARTY_LICENSES.md`.
- **Legal Review Items Flagged for Owner Sign-Off Before Commercial Shipping**:
  - Preserve copyright and `NOTICE` texts for `Apache-2.0` dependencies (including `drizzle-orm` and `typescript`) and attribution for `CC-BY-4.0` (`caniuse-lite`) and `SIL OFL 1.1` (`Inter` font).
  - Review optional transitive `@img/sharp-*` (`LGPL-3.0-or-later`) packages installed via Next.js optional dependencies. While unused at runtime under `images: { unoptimized: true }` in `next.config.ts`, confirm whether to exclude or dynamically link them prior to distributing self-hosted binaries.

## 5. Pending Owner Decisions

The following commercial items are explicitly left for NGOPREK DIGITAL ownership review and are not assumed or fabricated in this release:

- Final commercial pricing tiers (SaaS subscription vs self-hosted studio license).
- Formal End-User License Agreement (EULA), Terms of Service, and Privacy Policy reviewed by legal counsel.
- Trademark registration and formal corporate entity notices when applicable.

## 6. Commercial Inquiries

- **Company**: NGOPREK DIGITAL (`https://www.ngoprekdigital.site/`)
- **Maintainer**: Dandi Setiawan (`https://www.dandisetiawan.id/`)
- **GitHub**: `https://github.com/dandisetiawanco`
- **Instagram**: `https://www.instagram.com/ngoprekdigital/`
