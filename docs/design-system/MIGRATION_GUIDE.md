# TdyTime Design System vNext — Migration Guide

> **Version:** vNext — Minimal Academic Utility
> **Brand Identity:** TdyTime Sapphire Ink (`#113377`)
> **Modes:** Light Mode (Explicit Default) & Dark Mode (`.dark`)

---

## 1. Summary of Breaking & Non-Breaking Changes

Design System vNext consolidates TdyTime around a single academic identity (**Sapphire Ink `#113377`**) with flat neutral surfaces and 2 appearance modes (Light and Dark), replacing the legacy 7-accent-theme selector.

### Removed Architecture (Phase 1)
- Deleted `src/core/themes/theme.registry.ts` (`THEME_IDS`, `THEMES`, `THEME_PALETTES`, `THEME_MIGRATION`, `getTheme`, `isValidTheme`).
- Deleted `src/ui/composites/ThemePicker.tsx` and removed it from `AppLayout.tsx` and `WelcomeView.tsx`.
- Removed all 7 `[data-accent="theme..."]` blocks from `src/styles/tokens.css`.
- Removed `accentTheme`, `setAccentTheme`, and `restoreAccentTheme` from `src/core/stores/ui.store.ts`.
- Removed `settings.themes.*` translation keys from `src/i18n/locales/vi.json` and `src/i18n/locales/en.json`.

### Guaranteed Backward Compatibility
- **Legacy `localStorage['accent-theme']`:** Automatically ignored and silently cleaned up on bootstrap and `resetAll()` (via `STORAGE_KEYS.legacyAccentTheme`). No crashes, no lost schedules, abbreviations, overrides, or `endingSoonThreshold`.
- **Legacy JSON Backups:** Existing backup files containing `preferences.accentTheme` (any string or `null`) remain 100% valid in `backupService.validateBackupContent()` and restore cleanly while ignoring `accentTheme`. Newly exported backups omit `accentTheme`.
- **Core Business Logic Untouched:** Schedule parser, Native IndexedDB (`src/core/utils/idb.ts`), statistics engine, `computeScheduleDiff`, UMS import/bookmarklet, and PWA offline caching remain 100% intact.

---

## 2. Token Mapping (Legacy v2 → vNext)

| Legacy Token / Utility | vNext Replacement | Notes |
| --- | --- | --- |
| `--accent-50` .. `--accent-950` | `--brand-50` .. `--brand-950` | Locked to Sapphire Ink `#113377` scale |
| `--accent-action-bg` / `bg-accent-action` | `--brand-action-bg` / `bg-brand-action` | `#113377` (Light) / `#2B529E` (Dark) |
| `--accent-action-hover` / `hover:bg-accent-action-hover` | `--brand-action-hover` / `hover:bg-brand-action-hover` | `#0B2457` (Light) / `#113377` (Dark) |
| `--accent-on-action` / `text-accent-on-action` | `--brand-on-action` / `text-brand-on-action` | `#FFFFFF` (`12.40:1` Light / `7.50:1` Dark) |
| `--accent-focus` / `focus-visible:ring-accent-focus` | `--focus` / `focus-visible:ring-focus` | `#113377` (Light) / `#7A9CE0` (Dark) |
| `bg-slate-50 dark:bg-slate-950` | `bg-background` | `#F8FAFC` (Light) / `#0B1220` (Dark) |
| `bg-white dark:bg-slate-900` | `bg-surface` | `#FFFFFF` (Light) / `#111C2E` (Dark) |
| `bg-slate-100 dark:bg-slate-800` | `bg-surface-subtle` | `#F1F5F9` (Light) / `#162235` (Dark) |
| `border-slate-200 dark:border-slate-800` | `border-border` | `#E2E8F0` (Light) / `#29364A` (Dark) |
| `text-slate-900 dark:text-white` | `text-text-primary` | `#0F172A` (Light) / `#F8FAFC` (Dark) |
| `text-slate-600 dark:text-slate-300` | `text-text-secondary` | `#475569` (Light) / `#CBD5E1` (Dark) |
| `text-slate-500 dark:text-slate-400` | `text-text-muted` | `#64748B` (Light) / `#94A3B8` (Dark) |
| `rounded-card` (`16px`) + `shadow-card` | `rounded-container` (`10px`) + `border border-border` | Flat-first; `--tdy-shadow-card: none` |
| `text-accent-600` (Dark Mode hazard) | `text-brand` | Automatically switches `#113377` → `#7A9CE0` in Dark Mode |

### Temporary Migration Bridge (Phases 1–4)
During the phased rollout, `src/styles/global.css` bridges `--color-accent-50..950`, `--color-accent-action`, `--color-accent-action-hover`, `--color-accent-on-action`, and `--color-accent-focus` to the vNext `--brand-*` and `--focus` tokens so unrefactored views immediately inherit `#113377` Sapphire Ink without visual breakage. This bridge is scheduled for removal in Phase 5 after all views are refactored.

---

## 3. Phased Rollout Checklist

- **Phase 1 (Completed):** Design tokens SSOT (`tokens.css`, `global.css`, `constants.ts`), brand assets (`favicon.svg`, `manifest.webmanifest`, `index.html`), 7-theme removal with backward compatibility, refactored `scripts/check-design-system.mjs`, and updated unit/integration tests.
- **Phase 2 (Planned):** Core UI primitives (`src/ui/primitives/*`), composites (`src/ui/composites/*`), and `AppLayout.tsx` (Header, Desktop Sidebar, Mobile BottomNav).
- **Phase 3 (Planned):** Core Schedule Views (`TodayView`, `SessionList`, `SessionCard`, `NextTeachingSection`, `WeeklyView`, `WeekTableLayout`, `WeekCardLayout`, `SemesterView`, `WeekAccordion`, Empty States) — retiring shift colors and simplifying `LT`/`TH` metadata.
- **Phase 4 (Planned):** Analytics (`StatisticsView`, `StatsHeader`, `ProgressCard`, `GroupProgressCard`, monochrome `brand-500` charts) and Examination (`ExamView`).
- **Phase 5 (Planned):** `SettingsView`, `WelcomeView`, `MobileQuickImportCard`, `ScheduleDiffModal`, `BackupRestoreCard`, bridge removal, documentation finalization, and Desktop (`1280px+`) + Mobile (`360px`) Light/Dark visual QA.
