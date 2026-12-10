# TdyTime Design System vNext — Screen Specifications

> **Version:** vNext — Minimal Academic Utility
> **Status:** Canonical baseline established in Phase 1; component-level details will be synchronized after Phase 5 Visual QA.

---

## 1. App Shell (`AppLayout`)
- **Canvas & Surfaces:** App canvas `bg-background` (`#F8FAFC` Light / `#0B1220` Dark); Header, Sidebar, and Mobile Bottom Navigation on `bg-surface` (`#FFFFFF` Light / `#111C2E` Dark) separated by `1px solid var(--border)` hairlines without drop shadows.
- **Header:** Brand lockup, concise view context, Dark Mode toggle, and Language toggle (`VI`/`EN`). No theme picker.
- **Desktop Sidebar (`>= 1024px`):** Fixed width `240px` (or collapsed rail), flat active state using `bg-brand-subtle` + `text-brand` + subtle left accent bar.
- **Mobile Bottom Navigation (`< 768px`):** Fixed bottom bar with 44×44px minimum touch targets, `pb-safe` inset support, active item highlighted via `text-brand` (`#113377` Light / `#7A9CE0` Dark).

---

## 2. Today View (`/today`) — Phase 3 Target
- **Focus:** Immediate daily teaching schedule clarity.
- **SessionList & SessionCard:** Flat `1px` bordered `bg-surface` cards (`rounded-container`, `10px`), no morning/afternoon/evening background color coding, no decorative gradients.
- **NextTeachingSection:** Highlighted with a crisp `3px` left accent indicator (`var(--brand)`) instead of thick 2px full-box borders.
- **Academic Restraint:** Hide default `LT` badge; display Practice sessions inline as subtle unframed metadata (`· TH`). Long course names support `line-clamp-2`, abbreviations, and `title` tooltip for clean `360px` mobile legibility.

---

## 3. Weekly View (`/week`) — Phase 3 Target
- **WeekTableLayout (Desktop):** Dense neutral grid with `1px` borders, `tabular-nums` period times, quiet header rows, and clear current-day emphasis via `bg-brand-subtle` / `border-brand`.
- **WeekCardLayout (Mobile):** Single-column stacked day groups with scannable session rows, `360px`-safe wrapping, and zero horizontal overflow.

---

## 4. Semester Overview (`/semester`) — Phase 3 Target
- **WeekAccordion:** Flat bordered accordion containers, current week indicated with subtle Sapphire Ink marker, smooth collapse/expand respecting `prefers-reduced-motion`.

---

## 5. Statistics & Analytics (`/statistics`) — Phase 4 Target
- **StatsHeader:** Static KPI numerals rendered in neutral ink (`text-text-primary`, `Montserrat` + `tabular-nums`) rather than saturated brand colors.
- **ProgressCard:** `1px` bordered surface card with monochrome progress bar (`bg-brand-chart` — `#2B529E` Light / `#7A9CE0` Dark).
- **GroupProgressCard:** Preserves 4-column sortable academic table with plain text styling and clean numeric alignment.
- **Charts:** Monochrome Sapphire Ink data series (`--brand-chart`) with muted neutral gridlines.

---

## 6. Examination Schedule (`/exam`) — Phase 4 Target
- **ExamView:** Chronological exam supervision list/table with restrained status cues (upcoming / today / completed), tabular dates/durations, and safe 2-step delete confirmation.

---

## 7. Settings, Onboarding & Diff — Phase 5 Target
- **SettingsView:** Grouped flat sections (Appearance Light/Dark, Language, Course Type overrides, Abbreviations, Ending-Soon Threshold, Backup/Restore, PWA Cache, Danger Zone) — no Accent Theme section.
- **WelcomeView & MobileQuickImportCard:** Clean onboarding flow with single Sapphire Ink primary CTA (`bg-brand-action`), clear UMS import & Bookmarklet instructions, and recent timetable history list.
- **ScheduleDiffModal:** High-clarity added/removed/changed session diff using restrained semantic status surfaces (`--status-success-bg`, `--status-warning-bg`, `--status-danger-bg`).
- **BackupRestoreCard:** Full JSON backup export and atomic restore preview with backward-compatible handling of legacy backup files.
