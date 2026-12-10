# TdyTime Design System vNext
## Minimal Academic Utility — UI/UX Refactoring Specification

**Project:** TdyTime  
**Repository:** `rinaheart/tdytime`  
**Domain:** `time.tdy.io.vn`  
**Design System:** vNext  
**Design direction:** Minimalist · Information-first · Mobile-first  
**Brand:** TdyTime Sapphire Ink `#113377` (`#137`)  
**Appearance:** Light / Dark  
**Status:** Approved canonical specification  
**Scope:** Entire application UI/UX (phased execution with review gates)

---

# PART I — DESIGN PHILOSOPHY

## 1. Product Identity

TdyTime is a personal academic scheduling and teaching workload management application.

It is not a generic dashboard, a school ERP, or a decorative calendar application.

Its primary purpose is to help lecturers:

1. Understand today's teaching schedule immediately.
2. Review weekly and semester schedules.
3. Monitor teaching progress.
4. Identify courses approaching completion.
5. Analyze teaching workload and distribution.
6. Manage examination schedules.
7. Import, compare, and preserve timetable data.

### 1.1. New Design DNA

**Minimal Academic Utility**

The design system follows seven principles:

- Information-first: Content takes priority over decoration.
- Minimalist: Remove unnecessary colors, shadows, gradients, borders, and visual effects.
- Compact but readable: Optimize information density without sacrificing legibility.
- Consistent: One design language across all screens.
- Task-driven: Desktop and mobile may use different layouts when user tasks require it.
- Accessible: Meet WCAG 2.2 AA wherever applicable.
- Functional: Every visual element must serve a clear purpose.

### 1.2. Design Philosophy

Use the following hierarchy:

1. Information.
2. Structure.
3. Typography.
4. Spacing.
5. Color.
6. Decoration.

Do not reverse this hierarchy.

A screen must remain understandable even if all decorative colors and shadows are removed.

### 1.3. Explicit Anti-Patterns

The following are prohibited unless a documented functional requirement justifies them:

- Multiple accent themes.
- Random course-specific colors.
- Rainbow dashboards.
- Gradient backgrounds.
- Glassmorphism.
- Excessive shadows.
- Decorative borders (e.g., thick 2px colored borders around ordinary content cards).
- Excessive rounded cards.
- Large decorative icons.
- Excessive uppercase labels.
- Excessive badges.
- Unnecessary animations.
- Repeated information across multiple cards.
- Bento Grid used merely for decoration.
- Tiny text used to squeeze too much content into one screen.

---

# PART II — BRAND & COLOR SYSTEM

## 2. Brand Identity

The application has exactly one brand color family.

**Primary brand color: `#113377` (Shorthand: `#137` — Sapphire Ink)**

This color is the permanent visual identity of TdyTime.

Do not introduce additional user-selectable accent colors.

### 2.1. Color Architecture

Use three layers:

1. Brand colors.
2. Neutral colors.
3. Semantic status colors.

Brand colors must not be confused with status colors.

### 2.2. Brand Tokens

Canonical primitive tokens (RGB channels stored in `src/styles/tokens.css` for Tailwind v4 opacity support):

| Token | Hex | RGB | Purpose |
|---|---|---|---|
| brand-50 | `#F0F4FA` | `240 244 250` | Very subtle blue surface |
| brand-100 | `#DCE5F5` | `220 229 245` | Selected background |
| brand-200 | `#BCCEEB` | `188 206 235` | Subtle emphasis / light border |
| brand-300 | `#99B6E5` | `153 182 229` | Supporting accent |
| brand-400 | `#7A9CE0` | `122 156 224` | Dark-mode primary emphasis & focus ring (`~6.9:1` on `#111C2E`) |
| brand-500 | `#2B529E` | `43 82 158` | Progress bars, primary chart series, supporting blue |
| brand-600 | `#113377` | `17 51 119` | Main brand identity & primary action in Light mode (`12.4:1` vs `#FFFFFF`) |
| brand-700 | `#0B2457` | `11 36 87` | Primary action hover / stronger emphasis |
| brand-800 | `#081B42` | `8 27 66` | Deep emphasis |
| brand-900 | `#05122E` | `5 18 46` | Deepest brand surface |
| brand-950 | `#030A1C` | `3 10 28` | Extreme dark ink |

**Brand Asset Synchronization:**
- Update `public/favicon.svg` primary stroke from `#0358d5` to `#113377` (keeping the `#ba1a1a` accent mark for visual continuity).
- Synchronize PWA icons (`public/pwa-*.png`, `public/apple-touch-icon.png`) and `public/manifest.webmanifest` `theme_color` with the `#113377` brand identity when assets are regenerated.
- **Role separation:** Because `#113377` is a deep ink tone, use `brand-600` (`#113377`) for primary buttons, active tabs, and active icons in Light mode; use `brand-500` (`#2B529E`) for progress bars and data visualizations so they remain clearly distinguishable from black ink; use `brand-400` (`#7A9CE0`) for Dark mode interactive emphasis and focus rings. Never use `#113377` directly for text or icons on Dark mode surfaces.

Do not introduce another accent hue.

### 2.3. Neutral Tokens — Light Mode

Use subtle surface contrast (`background` vs. `surface`) so flat cards remain clearly separated without relying on heavy borders or drop shadows.

| Token | Value | Purpose |
|---|---|---|
| background | `#F8FAFC` | Application canvas background |
| surface | `#FFFFFF` | Primary card & container surface |
| surface-subtle | `#F1F5F9` | Subtle secondary surface / segmented control track |
| surface-muted | `#E2E8F0` | Muted track / pressed neutral surface |
| border | `#E2E8F0` | Default hairline separator (`1px`) |
| border-strong | `#CBD5E1` | Interactive / emphasized neutral border |
| text-primary | `#0F172A` | Primary headings, body, static KPIs |
| text-secondary | `#475569` | Secondary labels, section headers |
| text-muted | `#64748B` | Metadata, timestamps, hints |
| text-disabled | `#94A3B8` | Disabled controls |

### 2.4. Neutral Tokens — Dark Mode

| Token | Value | Purpose |
|---|---|---|
| background | `#0B1220` | Application canvas background (avoid pure `#000000`) |
| surface | `#111C2E` | Primary card & container surface |
| surface-subtle | `#162235` | Subtle secondary surface / segmented control track |
| surface-muted | `#1E293B` | Muted track / pressed neutral surface |
| border | `#29364A` | Default hairline separator (`1px`) |
| border-strong | `#475569` | Interactive / emphasized neutral border |
| text-primary | `#F8FAFC` | Primary headings, body, static KPIs |
| text-secondary | `#CBD5E1` | Secondary labels, section headers |
| text-muted | `#94A3B8` | Metadata, timestamps, hints |
| text-disabled | `#64748B` | Disabled controls |

Avoid pure black backgrounds. Use subtle neutral surface differentiation across elevation layers.

### 2.5. Semantic Colors

Semantic colors remain available only for genuine states, tuned to harmonize with `#113377`:

| Role | Light Text/Icon | Light Subtle Bg / Border | Dark Text/Icon | Dark Subtle Bg / Border |
|---|---|---|---|---|
| Success | `#15803D` | `#F0FDF4` / `#BBF7D0` | `#4ADE80` | `rgba(34,197,94,0.12)` / `rgba(34,197,94,0.28)` |
| Warning | `#B45309` | `#FFFBEB` / `#FDE68A` | `#FBBF24` | `rgba(245,158,11,0.12)` / `rgba(245,158,11,0.28)` |
| Danger | `#B91C1C` | `#FEF2F2` / `#FECACA` | `#F87171` | `rgba(239,68,68,0.12)` / `rgba(239,68,68,0.28)` |
| Information | `#1D4ED8` | `#EFF6FF` / `#BFDBFE` | `#7A9CE0` | `rgba(122,156,224,0.14)` / `rgba(122,156,224,0.28)` |

Rules:

- Warning indicates an actual warning (e.g., courses with `2..threshold` remaining sessions).
- Danger indicates an error, destructive action, or final session (`Buổi cuối`).
- Success indicates a completed or successful operation (e.g., `Live` / `100%`).
- Information indicates neutral contextual information.
- Never use semantic colors as decoration.
- Never use color as the sole indicator of status.

### 2.6. Domain Color Coding Restraint

Remove the cyan/orange/indigo color distinction for teaching shifts:

- Morning → textual label `Sáng`.
- Afternoon → textual label `Chiều`.
- Evening → textual label `Tối`.

**LT / TH Academic Classification:**
- Hide `LT` (Lý thuyết) by default in session cards and compact progress lists to eliminate repetitive visual noise.
- Retain a restrained, unboxed inline textual indicator for **`TH`** (Thực hành) — e.g., `· TH` using muted amber text (`#B45309` Light / `#FBBF24` Dark, no pill border or background box) so lecturers can immediately distinguish clinical/lab practice shifts that follow different period schedules without adding badge clutter.
- Never remove the underlying `LT` / `TH` classification or user override capability.

### 2.7. Contrast Requirements

- Normal text: minimum `4.5:1` (WCAG 2.2 SC 1.4.3).
- Large text: minimum `3:1`.
- Important graphical controls & focus indicators: minimum `3:1` against adjacent colors (WCAG 2.2 SC 1.4.11).
- Validate every primary button color/background combination in both Light and Dark modes.
- Validate chart labels, bars, and grid lines.

All contrast ratios must be verified programmatically via `scripts/check-design-system.mjs` and inspected visually in browser testing.

---

# PART III — TYPOGRAPHY

## 3. Font System

Use:

- `Be Vietnam Pro`: primary application font.
- `Montserrat`: heading and numerical font (`tabular-nums`), subject to readability testing.

Do not introduce additional typefaces.

### 3.1. Typography Scale

| Role | Size | Weight |
|---|---:|---:|
| Page title | 22–24px | 700 |
| Section title | 17–19px | 600 |
| Subsection title | 15–16px | 600 |
| Body | 14–16px | 400 |
| Supporting text | 13–14px | 400 |
| Metadata | 12–13px | 400–500 |
| Micro-label | 11–12px | 500–600 |
| KPI | 24–32px | 600–700 |

Do not use 9–10px text for important information.

### 3.2. Rules

- Use sentence case; avoid unnecessary uppercase.
- Use tabular numbers (`.font-num`, `font-variant-numeric: tabular-nums`) for time, counts, and statistics.
- Maintain consistent line-height and preserve readable Vietnamese diacritics.
- **Long course names:** Allow up to **2 lines (`line-clamp-2`)** on primary session cards (`TodayView`, `WeeklyView`) and prioritize user-configured `abbreviations` with full-name `title` tooltip; avoid single-line clipping that hides course identity on narrow `360px` screens.
- Avoid excessive bold text.

---

# PART IV — SPACING, RADIUS & ELEVATION

## 4. Spacing System

Use a 4px base spacing scale.

| Token | Value |
|---|---:|
| space-1 | 4px |
| space-2 | 8px |
| space-3 | 12px |
| space-4 | 16px |
| space-5 | 20px |
| space-6 | 24px |
| space-8 | 32px |
| space-10 | 40px |
| space-12 | 48px |

Do not introduce arbitrary spacing values without a clear reason.

## 5. Radius System

Reduce the current radius system to three functional categories:

| Token | Value |
|---|---:|
| radius-control | 8px |
| radius-container | 10px |
| radius-dialog | 12px |

Badges may use a compact radius of `6px`. Avoid excessive pill-shaped elements.

## 6. Elevation

Use flat surfaces as the default, relying on `#F8FAFC` / `#FFFFFF` surface contrast (Light) and `#0B1220` / `#111C2E` surface contrast (Dark) plus hairline `1px` borders:

- Default card: no shadow.
- Interactive container: subtle border change (`border` → `border-strong`).
- Dialog: one moderate shadow (`--tdy-shadow-modal`).
- Dropdown: subtle shadow.
- Sticky navigation: `1px` border separator rather than prominent shadow.

---

# PART V — DESIGN TOKENS IMPLEMENTATION

## 7. Single Source of Truth

Canonical implementation:

- `src/styles/tokens.css`
- `src/styles/global.css`

All UI components must consume semantic tokens. Avoid hard-coded colors in individual components.

### 7.1. Token Architecture

Use three layers:

1. **Primitive tokens:** Raw color values (`--brand-50..950`, neutral scale), spacing, typography, radius, elevation.
2. **Semantic tokens:** Background, surface, primary/secondary/muted text, border, brand action, focus, semantic status.
3. **Component tokens:** Button, input, navigation, badge, dialog, table, chart (only where semantic tokens alone are insufficient).

### 7.2. CSS Contract

Use semantic variables aligned with Tailwind CSS v4 `@theme inline`:

- `--color-background`
- `--color-surface`
- `--color-surface-subtle`
- `--color-surface-muted`
- `--color-text-primary`
- `--color-text-secondary`
- `--color-text-muted`
- `--color-border`
- `--color-border-strong`
- `--color-brand`
- `--color-brand-hover`
- `--color-brand-subtle`
- `--color-focus`
- `--color-success`
- `--color-warning`
- `--color-danger`
- `--color-info`

Do not create duplicate aliases that are never used.

### 7.3. Theme Switching

Only two appearance states:

- Light (explicit default).
- Dark.

Use the existing `.dark` class strategy, preserve `localStorage` persistence, and preserve the explicit Light default (including after `resetAll()`). Do not introduce a third appearance mode in this refactoring.

---

# PART VI — COMPONENT SYSTEM

## 8. Component Design Principles

All reusable UI components must follow the same design contract.

### 8.1. Button

- Variants: `Primary`, `Secondary`, `Ghost`, `Danger`.
- Sizes: `Small`, `Medium`, `Large`.
- Requirements: Clear hierarchy, minimum `44px` touch target for important mobile controls, consistent icon spacing, visible focus ring, loading and disabled states, no decorative gradients or shadows.

### 8.2. Card / Container

- Flat background (`surface`), `1px` hairline border (`border`), consistent padding, `radius-container` (`10px`), no decorative shadow, no thick `2px` colored borders around ordinary content cards.
- Use cards only to group related information; do not wrap every individual metric in an independent card.

### 8.3. Badge

- Categories: `Neutral`, `Success`, `Warning`, `Danger`, `Information`.
- Use selectively for actionable/live states (`Live`, `Buổi cuối`, `Còn X buổi`).
- Keep `TH` as an unboxed inline textual marker (`· TH`) and hide `LT` by default.
- In dense lists (`GroupProgressCard`), prefer plain colored semantic text over boxed badges.

### 8.4. Input & Select

Consistent height (`min-h-[44px]` on mobile), clear label, neutral border, brand focus ring, visible error message, proper disabled state.

### 8.5. Tabs & Sort Controls

Use minimal underline tabs or a flat neutral segmented control (`surface-subtle` track + `surface` active item with brand text). Keep secondary sort bars visually lighter than primary navigation tabs.

### 8.6. Table

Clear column hierarchy, subtle horizontal separators, no excessive zebra striping, consistent `.font-num` right/tabular alignment, explicit responsive mobile presentation where critical data never disappears.

### 8.7. Dialog

Clear title, short explanation, primary and cancel actions, proper focus trapping, `Escape` key support, and preserved destructive-action confirmation safeguards.

### 8.8. Skeleton

Neutral surface, subtle animation, no unnecessary shimmer, respects `prefers-reduced-motion`.

### 8.9. Empty State

Short title, clear explanation, one relevant action. Avoid oversized decorative illustrations.

---

# PART VII — APPLICATION SHELL & NAVIGATION

## 9. Application Shell

Preserve the existing five main navigation destinations:

1. Hôm nay (`/today`)
2. Tuần (`/week`)
3. Học kỳ (`/semester`)
4. Thống kê (`/stats`)
5. Cài đặt (`/settings`)

Preserve the existing Examination view (`/exam`) and its current entry point.

### 9.1. Desktop

Collapsible desktop sidebar, restrained active state (brand color only for active destination and primary actions), compact header with lecturer/semester context, accessible import and Light/Dark controls.

### 9.2. Mobile

Bottom navigation (5 flat tabs), safe-area support (`pb-safe`), no horizontal scrolling in primary navigation, `>= 44px` touch targets, content padded cleanly above bottom navigation.

### 9.3. Header

- Left: Application identity + lecturer/schedule context.
- Right: Language toggle, Light/Dark toggle, Import/Upload action.
- **No `ThemePicker` / color palette selector.**

---

# PART VIII — SCREEN-BY-SCREEN UI/UX SPECIFICATION

## 10. Today — Hôm nay (P0)

Primary question: *"What do I teach today, and what is coming next?"*

- **Information hierarchy:** Date & greeting → Today's session summary (neutral section header + brand icon) → Active sessions (`LIVE` gets restrained brand emphasis; `PENDING` neutral) → Completed sessions (subdued but readable) → Compact Ending Soon banner (1-row clickable button between `SessionList` and `NextTeachingSection`) → Next teaching preview (flat card with `1px` border + subtle `3px` left brand indicator instead of `2px` full border).
- **Ending Soon:** Retain configurable threshold (`Tắt | 1 | 2 | 3`, default `3`), `remainingFromThisSession` per-card calculation (`Buổi cuối` / `Còn X buổi`), and 1-tap navigation to `/stats` with `GroupProgressCard` expanded and sorted by `Buổi`.
- **Empty states:** Differentiate No schedule today, Before semester, After semester, All sessions completed, and Schedule not imported.

## 11. Weekly — Tuần (P0)

Primary question: *"What is my teaching workload across the current week?"*

- **Desktop:** Retain 7-day grid (`WeekTableLayout`), textual `Sáng` / `Chiều` / `Tối` grouping, current day emphasized with brand blue, neutral session containers, no per-course rainbow coloring.
- **Mobile:** Vertical day-oriented list (`WeekCardLayout`) by default, no unintended horizontal scroll, compact week navigation (`Prev / Current / Next`).

## 12. Semester — Học kỳ (P1)

Primary question: *"What is the overall schedule and progress throughout the semester?"*

- Clean expandable weekly timeline (`WeekAccordion`), compact filter controls with clear active indicators and 1-tap clear-filter action.

## 13. Statistics — Thống kê (P1)

Primary question: *"How much have I taught, and how is my workload distributed?"*

- Retain the 3-tab lazy-mounted architecture (`Tổng quan`, `Xu hướng`, `Lớp & Phòng`) and all existing calculation formulas.
- **Static KPIs** (`Tiết`, `Buổi`, `Tuần`): Render in `text-primary` ink rather than brand blue so static numbers stay crisp and distinct from interactive controls.
- **`ProgressCard`:** Flat `1px` neutral border (remove thick `2px` colored border), clean `h-1.5` `brand-500` bars.
- **`GroupProgressCard`:** Preserve 4-column sort (`Học phần | Lớp | Tiết | Buổi`, default `Buổi` prioritizing `1 → 2 → 3` remaining sessions first and completed classes last), chevron sort icons, plain semantic text for `Buổi cuối · DD/MM` / `Còn X buổi · DD/MM`, and clean mobile header without floating dot on line wrap.
- **Charts (`Trends`):** Single-hue `brand-500` primary series, neutral grid lines, clear units, no decorative gradients, readable in both Light and Dark modes.
- **Data Integrity:** Never alter calculation formulas or conflate sessions, periods, and hours.

## 14. Examination — Lịch thi (P1)

Preserve existing exam data model and functionality in a clean, date-oriented list with clear empty/unavailable states.

## 15. Settings — Cài đặt (P0)

Remove the entire accent-theme selection interface. Retain Light/Dark toggle, Language, Ending Soon threshold (`Tắt | 1 | 2 | 3`), Course abbreviations, Course type overrides (`LT`/`TH`), Backup/Restore, Data management, PWA management, and Application info. Reorganize into clean settings sections/rows without decorative Bento nesting.

---

# PART IX — IMPORT, DIFF & DATA WORKFLOWS

## 16. UMS Import Experience

Preserve HTML import, Bookmarklet workflow, Share Target, File upload, validation, and schedule replacement safeguards. Present clear, plain-language errors.

## 17. Schedule Diff

Preserve `computeScheduleDiff` and all comparison rules. Distinguish added, removed, and modified sessions using semantic indicators plus textual labels (never color alone).

## 18. Backup & Restore

Preserve full JSON backup compatibility (including safely ignoring legacy `accentTheme` fields in older backup files without failing restore). Never silently overwrite data.

---

# PART X — RESPONSIVE DESIGN

## 19. Responsive Philosophy

- **Target Viewports:** `320px`, `360px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`.
- **Mobile:** Zero unintended horizontal overflow, readable `line-clamp-2` course names, no overlapping navigation, `>= 44px` touch targets, viewport-safe modals, safe-area support.
- **Desktop:** Balanced line widths, readable tables and 7-day weekly grid, clear content hierarchy.
- Keep a single consistent default density (do not add a user-selectable density setting).

---

# PART XI — ACCESSIBILITY & INTERACTION

## 20. Accessibility

Target WCAG 2.2 AA: keyboard navigation, visible focus rings (`--color-focus`), proper heading hierarchy, semantic buttons/links, ARIA attributes (`aria-sort`, `aria-expanded`, `aria-current`), verified contrast, `prefers-reduced-motion`, and accessible chart summaries.

## 21. Interaction States & Motion Budget

Define Default, Hover, Focus, Active, Disabled, Loading, and Error states. Motion budget: `120–180ms` micro-interactions, `180–250ms` dialogs/dropdowns, minimal page transitions, no infinite decorative animations.

## 22. Feedback

Concise, actionable toasts and preserved 2-step / modal confirmations for destructive actions.

---

# PART XII — TECHNICAL IMPLEMENTATION CONTRACT

## 23. Preserve Existing Architecture

Retain:

- React 19, TypeScript 6, Vite 8, Tailwind CSS v4.
- Zustand (atomic selectors via `createAtomicStore`).
- **Native IndexedDB wrapper (`src/core/utils/idb.ts`)** — do not introduce Dexie or alter the `TdyTimeDB` schema.
- Existing routing (`createHashRouter`), i18n (`vi.json` / `en.json` parity), PWA Service Worker (`public/sw.js`), Offline-first functionality, schedule parsing, diffing, and statistics calculations.

Do not introduce a new UI component library or rewrite business logic.

## 24. Theme Removal & Automated Gate Update

Audit and remove all 7-accent-theme dependencies across the entire repository, including:

- `src/core/config/constants.ts`
- `src/core/themes/theme.registry.ts` (and `designSystem.test.ts`)
- `src/core/stores/ui.store.ts`
- `src/core/backup/backup.service.ts` (ignore legacy `accentTheme` on restore safely)
- `src/styles/tokens.css` & `src/styles/global.css`
- `src/ui/composites/ThemePicker.tsx`
- `src/app/layout/AppLayout.tsx`
- Settings components, translation files (`vi.json`, `en.json`), tests, and documentation
- **`scripts/check-design-system.mjs` (MANDATORY):** Refactor the automated Design System & WCAG 2.2 build gate to audit the new single-brand `#113377` palette + Light/Dark semantic tokens + updated canonical doc list, replacing the legacy 7-theme `[data-accent]` parity checks.

Search the entire repository for: `THEME_PALETTES`, `THEME_IDS`, `THEMES`, `AccentTheme`, `ThemeDefinition`, `accentTheme`, `setAccentTheme`, `restoreAccentTheme`, `data-accent`, `accent-theme`, `--accent-`, `theme.registry`, `ThemePicker`.

### 24.1. State Migration

- Remove `accentTheme` state and actions from `useUIStore`.
- Retain `darkMode` and `endingSoonThreshold` persistence.
- Silently clean up or ignore legacy `accent-theme` keys in `localStorage` and legacy JSON backups without resetting schedule data, IndexedDB, abbreviations, overrides, or `endingSoonThreshold`.

### 24.2. CSS & Tailwind CSS v4 Migration

- Remove `[data-accent="theme..."]` selectors.
- Register new semantic tokens cleanly in `@theme inline` (`src/styles/global.css`) without unused duplicate aliases.
- Inspect every affected component instead of blind global string replacement.

---

# PART XIII — DOCUMENTATION STRUCTURE

## 25. Canonical Design System

```text
DESIGN.md

docs/
  design-system/
    README.md
    DESIGN_DNA.md
    DESIGN_TOKENS.md
    COMPONENT_GUIDELINES.md
    LAYOUT_AND_RESPONSIVE.md
    INTERACTION_AND_ACCESSIBILITY.md
    SCREEN_SPECIFICATIONS.md
    DESIGN_AUDIT_REPORT.md
    MIGRATION_GUIDE.md
```

Update `scripts/check-design-system.mjs` to validate this canonical documentation set and ensure every document reflects the actual implementation.

---

# PART XIV — PHASED IMPLEMENTATION ROADMAP (WITH REVIEW GATES)

> **Execution Rule:** Execute **one Phase at a time**. Stop at the end of each Phase, report changed files + test/build output, and wait for approval before starting the next Phase.

## 26. Phase 0 — Repository Audit & Design Baseline
- Audit codebase, component inventory, token usage, 7-theme dependency map (including `scripts/check-design-system.mjs`), responsive risks, and test baseline. No code modifications.

## 27. Phase 1 — Design System Foundation, Theme Removal & Build Gate
- Implement `#113377` brand + Light/Dark neutral + semantic tokens in `tokens.css` & `global.css`.
- Remove 7 accent themes, `ThemePicker`, and legacy `ui.store.ts` theme state (with safe legacy `localStorage` & backup compatibility).
- Update `public/favicon.svg` (and manifest `theme_color`) to `#113377`.
- Refactor `scripts/check-design-system.mjs` and update unit tests so `npm test` and `npm run build` pass cleanly.

## 28. Phase 2 — Core Components & App Shell
- Refactor `src/ui/primitives/*`, `src/ui/composites/*`, `AppLayout.tsx` (Header, Desktop Sidebar, Mobile BottomNav) to consume semantic tokens with flat surfaces (`#F8FAFC` / `#FFFFFF` Light, `#0B1220` / `#111C2E` Dark) and remove `ThemePicker`.

## 29. Phase 3 — Core Schedule Experience
- Refactor `TodayView`, `SessionList`, `SessionCard`, `NextTeachingSection`, `WeeklyView`, `WeekTableLayout`, `WeekCardLayout`, `SemesterView`, `WeekAccordion`, and empty states.

## 30. Phase 4 — Analytics & Examination
- Refactor `StatisticsView`, `StatsHeader`, `ProgressCard`, `GroupProgressCard`, `TeachingStructureCard`, `InsightCard`, `TopSubjectsCard`, `CoTeachersTable`, charts (`HeatmapChart`, `WeeklyTrendChart`, `DailyBarChart`), and `ExamView`.

## 31. Phase 5 — Settings, Import, Diff, Docs & Final Browser Visual QA
- Refactor `SettingsView` and child cards, `WelcomeView`, `MobileQuickImportCard`, `ScheduleDiffModal`, `BackupRestoreCard`.
- Update canonical Design System documentation.
- Run desktop & mobile browser visual testing in Light and Dark modes, fix discovered UI/UX defects, and deliver the final completion report.

---

# PART XV–XVII — QUALITY ASSURANCE, ACCEPTANCE CRITERIA & GUARDRAILS

## 32–36. Verification & Definition of Done
- **Functional Regression:** UMS HTML/Bookmarklet import, parsing, indexing, Today/Weekly/Semester views, Schedule Diff, Ending Soon, Statistics, Examination, Abbreviations, Backup/Restore (including legacy backup files), i18n parity (`node scripts/check-i18n-parity.mjs`), Light/Dark persistence, Offline PWA.
- **Visual Regression:** Desktop & mobile (`360px`, `1280px+`) browser screenshots in Light & Dark modes across Today, Weekly, Semester, Statistics, Settings, and empty/dense/long-title/warning states.
- **Automated Gates:** `node scripts/check-i18n-parity.mjs`, `npm run lint`, `npm test`, `npm run build` must all pass with 0 errors.

## 37–39. Guardrails & Completion Report
- Never rewrite schedule parsing, `TdyTimeDB` IndexedDB schema, statistics formulas, diff algorithms, or add out-of-scope features.
- Never claim visual testing without actually rendering and inspecting the app in a browser.
- Every Phase report and the final report must explicitly separate **Implemented**, **Tested/Verified**, and **Remaining/Deferred**.

**One brand (`#113377`). Two appearance modes. One consistent design language. Information before decoration.**
