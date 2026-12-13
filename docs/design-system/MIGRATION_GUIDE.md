# TdyTime Design System vNext — Migration Guide (Cobalt Contrast v2.0.0)

> **Version:** vNext 2.0.0 — Cobalt Contrast · Minimal Academic Utility
> **Brand Identity:** TdyTime Royal Cobalt (`#0A3EC9`)
> **Single Source of Truth:** Root [`DESIGN.md`](../../DESIGN.md) + `src/styles/tokens.css`
> **Modes:** Light Mode (Explicit Default) & Dark Mode (`.dark`)

---

## 1. Summary of Breaking & Non-Breaking Changes

Design System vNext consolidates TdyTime around a single high-contrast academic identity (**Royal Cobalt `#0A3EC9`**, Cobalt Contrast v2.0.0) with crisp flat neutral surfaces (`1px #CBD5E1` Light / `#29364A` Dark) and 2 appearance modes (Light and Dark), replacing the legacy 7-accent-theme selector and retiring decorative shift/modality color systems and the interim Sapphire Ink (`#113377`) palette.

### Retired Architecture
- Deleted `src/core/themes/theme.registry.ts` (`THEME_IDS`, `THEMES`, `THEME_PALETTES`, `THEME_MIGRATION`, `getTheme`, `isValidTheme`).
- Deleted `src/ui/composites/ThemePicker.tsx` and unified appearance switching into the persistent Header Sun/Moon toggle (`AppLayout.tsx` and `WelcomeView.tsx`) without duplicating Language, Dark Mode, or Upload Schedule controls inside `SettingsView.tsx`.
- Removed all 7 `[data-accent="theme..."]` blocks and legacy shift gradient variables (`--semantic-morning/afternoon/evening-from/to`) from `src/styles/tokens.css`.
- Removed `SESSION_COLORS`, `SESSION_ACCENT_COLORS`, and `COURSE_TYPE_COLORS` from `src/core/config/constants.ts`.
- Removed `accentTheme`, `setAccentTheme`, and `restoreAccentTheme` from `src/core/stores/ui.store.ts`.
- Removed `settings.themes.*` translation keys from `src/i18n/locales/vi.json` and `src/i18n/locales/en.json`.
- Removed the temporary `--color-accent-*` migration bridge from `src/styles/global.css` after refactoring 100% of views and components in `src/`.
- Retired the interim `#113377` Sapphire Ink palette and archived `DESIGN-OLD.md`, unifying on root `DESIGN.md` (`#0A3EC9` Royal Cobalt, v2.0.0).

### Guaranteed Backward Compatibility
- **Legacy `localStorage['accent-theme']`:** Automatically ignored and silently cleaned up on bootstrap and `resetAll()` (via `STORAGE_KEYS.legacyAccentTheme`). No crashes, no lost schedules, abbreviations, overrides, or `endingSoonThreshold`.
- **Legacy JSON Backups:** Existing backup files containing `preferences.accentTheme` (any string or `null`) remain 100% valid in `backupService.validateBackupContent()` and restore cleanly while ignoring `accentTheme`. Newly exported backups omit `accentTheme`.
- **Core Business Logic Untouched:** Schedule parser, Native IndexedDB (`src/core/utils/idb.ts`), statistics engine, `computeScheduleDiff`, UMS import/bookmarklet, and PWA offline caching remain 100% intact.

---

## 2. Token Mapping (Legacy v2 & vNext v1 → Cobalt Contrast v2.0.0)

| Legacy Token / Utility | Cobalt Contrast v2.0.0 Replacement | Notes |
| --- | --- | --- |
| `--accent-50` .. `--accent-950` / `#113377` | `--brand-50` .. `--brand-950` (`#0A3EC9`) | Locked to Royal Cobalt `#0A3EC9` scale (`DESIGN.md` SSOT) |
| `--accent-action-bg` / `bg-accent-action` | `--brand-action-bg` / `bg-brand-action` | `#0A3EC9` (Light) / `#1D4ED8` (Dark) |
| `--accent-action-hover` / `hover:bg-accent-action-hover` | `--brand-action-hover` / `hover:bg-brand-action-hover` | `#0832A8` (Light) / `#0A3EC9` (Dark) |
| `--accent-on-action` / `text-accent-on-action` | `--brand-on-action` / `text-brand-on-action` | `#FFFFFF` (`8.25:1` Light / `6.70:1` Dark) |
| `--accent-focus` / `focus-visible:ring-accent-focus` | `--focus` / `focus-visible:ring-focus` | `#0A3EC9` (Light) / `#60A5FA` (Dark) |
| `bg-slate-50 dark:bg-slate-950` | `bg-background` | `#F8FAFC` (Light) / `#0B1220` (Dark) |
| `bg-white dark:bg-slate-900` | `bg-surface` | `#FFFFFF` (Light) / `#111C2E` (Dark) |
| `bg-slate-100 dark:bg-slate-800` | `bg-surface-subtle` | `#F1F5F9` (Light) / `#162235` (Dark) |
| `border-slate-200 dark:border-slate-800` / `#E2E8F0` | `border-border` | `#CBD5E1` (Light) / `#29364A` (Dark) |
| `text-slate-900 dark:text-white` | `text-text-primary` | `#0F172A` (Light) / `#F8FAFC` (Dark) |
| `text-slate-600 dark:text-slate-300` / `#475569` | `text-text-secondary` | `#334155` (`10.35:1` Light) / `#CBD5E1` (Dark) |
| `text-slate-500 dark:text-slate-400` | `text-text-muted` | `#64748B` (Light) / `#94A3B8` (Dark) |
| `#15803D` / `#B91C1C` (Light status) | `--status-success` (`#047857`) / `--status-danger` (`#DC2626`) | Synced 1:1 with root `DESIGN.md` |
| `rounded-card` + `shadow-card` | `rounded-container` (`10px`) + `border border-border` | Flat-first; `--tdy-shadow-card: none` |
| `text-accent-600` (Dark Mode hazard) | `text-brand` | Automatically switches `#0A3EC9` → `#60A5FA` in Dark Mode |
| `text-[10px]` micro-labels | `text-[11px]` (`>= 11px` floor) | Enforced across `Badge`, `TypeBadge`, `AppLayout` |
| Monospace fallback | `--tdy-font-mono` / `font-mono` (`JetBrains Mono`) | Non-render-blocking load alongside `Be Vietnam Pro` & `Montserrat` |
| Shift badges (`morning`/`afternoon`/`evening`) | Neutral text labels (`Sáng`, `Chiều`, `Tối`) | Zero decorative shift color coding |
| Framed `LT` / `TH` badges | Hidden `LT` default; inline unframed `· TH` | Academic restraint in `TypeBadge` |

---

## 3. Completed Rollout Status

- **Phase 1–5 (Completed):** Full migration from 7-accent-theme legacy architecture to Design System vNext flat tokens, components, schedule views, monochrome analytics, exam view, settings/onboarding/diff modals, and zero-`accent-*` guardrails.
- **Cobalt Contrast v2.0.0 Unification (Completed):** Unified root `DESIGN.md` (`#0A3EC9` Royal Cobalt) with `tokens.css`, `constants.ts`, brand assets (`favicon.svg`, `manifest.webmanifest`, `WelcomeView.tsx`, `index.html`), added `JetBrains Mono` (`--tdy-font-mono` / `@theme inline --font-mono`), raised remaining `text-[10px]` micro-labels to `11px`, upgraded `scripts/check-design-system.mjs` to enforce 1:1 root `DESIGN.md` parity, synchronized all 9 canonical docs, and verified on `360px` mobile Light/Dark viewports.
