# VELORA Design System

VELORA's visual language is extracted directly from the proprietary FigCraft master (`VELORA-Financial-Intelligence.figcraft`) and encoded as semantic CSS custom properties in `src/styles/tokens.css` and `src/styles/velora.css`.

![VELORA Design System Overview](../assets/showcase/velora-feature-overview.svg)

## Brand Identity

- **Product**: VELORA
- **Category**: Financial Intelligence & Management Platform
- **Headline**: Your money, in focus.
- **Tagline**: Make every rupiah count.
- **Logo Mark**: Original geometric faceted `V` (Meta Blue + Deep Blue + Vivid Orange tip on light surfaces; Electric Blue + Fresh Lime + Vivid Orange tip on dark surfaces) paired with lowercase `velora.` wordmark.

## Verified Semantic Color Tokens & Contrast

| Token | Light Value | Dark Value | Role | Verified WCAG AA Ratio |
| :--- | :--- | :--- | :--- | :--- |
| `--brand-meta-blue` | `#0866FF` | `#3478FF` | Primary brand hero, active indicators, income bars | `4.82:1` (White on `#0866FF`) |
| `--accent-vivid-orange` | `#FF7139` | `#FF7139` | Signature tactile action buttons, expense bars | `6.48:1` (`#101828` on `#FF7139`) |
| `--accent-fresh-lime` | `#BDF478` | `#BDF478` | Insight cards, completed goals, dark net flow | `13.84:1` (`#101828` on `#BDF478`) |
| `--accent-sun-yellow` | `#FFD447` | `#FFD447` | Alerts, notification badge, AR/AP highlight | High-contrast `#101828` ink |
| `--surface-canvas` | `#F4F7FC` | `#080E1C` | Application background (Cloud / Deep Space) | `18.12:1` (`#F5F8FF` on `#080E1C`) |
| `--surface-card` | `#FFFFFF` | `#111B2C` | Primary card containers | `8.20:1` (`#A4B4CC` on `#111B2C`) |
| `--semantic-income-text` | `#0E7A52` | `#4ADE80` | Positive inflows and net savings | `5.35:1` Light / `9.90:1` Dark |
| `--semantic-expense-text` | `#C81E1E` | `#FCA5A5` | Outflows and over-budget alerts | `5.74:1` Light / `9.09:1` Dark |

## Signature Tactile Button System (`TactileButton.tsx`)

- **Geometry**: Vivid Orange `#FF7139` fill, `#101828` bold text, `2px solid` tactile border, crisp hard offset shadow (`3px 3px 0`), `13px` border radius, `44px+` minimum tap target.
- **Hover**: Lifts `-2px` vertically with expanded `4px 5px 0` shadow (`150ms`).
- **Pressed**: Compresses `+2px, +2px` toward `1px 1px 0` shadow for immediate tactile feedback.
- **Loading & Success**: Stable-width spinner (`Saving...`) transitioning to Fresh Lime (`Saved`) with checkmark.
- **Accessibility**: High-contrast `2.5px` Meta Blue `:focus-visible` outline and automatic `prefers-reduced-motion` fallback.

## Typography & Accessibility

- **Font Family**: `Inter` loaded via `next/font/google` with `font-variant-numeric: tabular-nums` enforced across every IDR value, delta badge, chart axis, and table column.
- **Non-Color-Only Status**: Every financial badge pairs a clear symbol prefix with text (`+ Cleared`, `+ Paid`, `! Near Limit`, `x Over`, `* Goal Completed`).
- **Theme Switching**: Native `<meta name="color-scheme">` + inline FOUC prevention script + `data-velora-theme` supporting `Light`, `Dark`, and `System`.
