---
name: 'TdyTime — Cobalt Contrast'
description: 'High-contrast Royal Cobalt palette on crisp flat light surfaces with Be Vietnam Pro Vietnamese legibility, Montserrat headings, JetBrains Mono tabular figures, and 100% Lucide icons.'
title: 'TdyTime — Cobalt Contrast'
version: 2.0.0
colors:
  primary: '#0A3EC9'
  on-primary: '#FFFFFF'
  primary-hover: '#0832A8'
  primary-subtle: '#EFF6FF'
  primary-border: '#BFDBFE'
  accent: '#1D4ED8'
  secondary: '#334155'
  background: '#F8FAFC'
  surface: '#FFFFFF'
  surface-subtle: '#F1F5F9'
  text-primary: '#0F172A'
  text-secondary: '#334155'
  text-muted: '#64748B'
  border: '#CBD5E1'
  border-subtle: '#F1F5F9'
  warning: '#B45309'
  warning-bg: '#FFFBEB'
  warning-border: '#FDE68A'
  error: '#B91C1C'
  error-bg: '#FEF2F2'
  error-border: '#FECACA'
  success: '#047857'
  success-bg: '#F0FDF4'
  success-border: '#BBF7D0'
typography:
  display-lg:
    fontFamily: 'Montserrat'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.25
  headline-md:
    fontFamily: 'Montserrat'
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.3
  title-lg:
    fontFamily: 'Montserrat'
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
  body-md:
    fontFamily: 'Be Vietnam Pro'
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.45
  body-sm:
    fontFamily: 'Be Vietnam Pro'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: 'Be Vietnam Pro'
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
  nav-xs:
    fontFamily: 'Be Vietnam Pro'
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.25
  mono-sm:
    fontFamily: 'JetBrains Mono'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  badge: 6px
  control: 8px
  container: 10px
  full: 9999px
spacing:
  unit: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
elevation:
  cards: 'none'
  headers: 'none'
  nav: 'none'
motion:
  fast:
    duration: 150ms
    timingFunction: ease-out
  standard:
    duration: 250ms
    timingFunction: ease-in-out
---

# Design System: TdyTime — Cobalt Contrast (vNext 2.0)

## 1. Visual Theme & Philosophy
**Minimal Academic Utility — Cobalt Contrast**: A crisp, flat, high-contrast academic scheduling PWA optimized for 360px–390px mobile viewports in bright lecture halls and outdoor campus lighting. Information hierarchy prioritizes instant scannability (`Time → Course → Room → Class`). Surfaces are strictly flat (`box-shadow: none`, zero gradients) and separated by high-legibility `1px #CBD5E1` borders.

## 2. Color Palette & WCAG 2.1 Contrast (Light Mode Default)

| Role | Token | Hex | Contrast on `#FFFFFF` | Usage |
| :--- | :--- | :--- | :---: | :--- |
| Primary Brand | `colors.primary` | `#0A3EC9` | **8.25:1 (AAA)** | Primary buttons, active nav indicators, Live left border (`3px`), current week/today badges |
| On-Primary | `colors.on-primary` | `#FFFFFF` | — | Text and icons on `#0A3EC9` surfaces |
| Primary Hover | `colors.primary-hover` | `#0832A8` | **10.17:1 (AAA)** | Hover/pressed states for primary interactive controls |
| Primary Subtle | `colors.primary-subtle` | `#EFF6FF` | — | Soft tint for active badges, icon boxes, exam header pill (`border: #BFDBFE`) |
| Accent / Chart | `colors.accent` | `#1D4ED8` | **6.70:1 (AA+)** | Monochromatic progress bars, charts, focus accents |
| Canvas Background | `colors.background` | `#F8FAFC` | — | Main viewport background (`bg-background` / `bg-surface-dim`) |
| Card Surface | `colors.surface` | `#FFFFFF` | — | Cards, top header, bottom navigation bar |
| Subtle Surface | `colors.surface-subtle` | `#F1F5F9` | — | Completed session cards, segmented tab track, inactive day headers |
| Primary Text | `colors.text-primary` | `#0F172A` | **17.85:1 (AAA)** | Page titles, course names, time ranges, room numbers |
| Secondary Text | `colors.text-secondary` | `#334155` | **10.35:1 (AAA)** | Class codes, subtitles, inactive toolbar labels |
| Muted Text | `colors.text-muted` | `#64748B` | **4.76:1 (AA)** | Timestamps, metadata dots (`·`), inactive nav labels, completed sessions |
| Hairline Border | `colors.border` | `#CBD5E1` | **1.48:1** | 1px card borders, header/nav dividers, internal card separators |
| Warning / Practice | `colors.warning` | `#B45309` | **5.02:1 (AA)** | Unboxed inline `· TH` marker; ending-soon banner (`bg: #FFFBEB`, `border: #FDE68A`). Theory (`LT`) is hidden |
| Error / Live | `colors.error` | `#B91C1C` | **6.47:1 (AA+)** | Destructive actions, Live status dot, conflict alerts (`bg: #FEF2F2` 5.91:1, `border: #FECACA`) |
| Success | `colors.success` | `#047857` | **5.48:1 (AA)** | PWA installed status, positive confirmation (`bg: #F0FDF4`, `border: #BBF7D0`, badge text `#047857`) |

## 3. Typography Rules
- **Headings & KPI Figures**: `Montserrat` (600/700) with `font-variant-numeric: tabular-nums`.
- **Vietnamese UI & Body**: `Be Vietnam Pro` (400/500/600) — mandatory for crisp Vietnamese diacritics at `11px–15px` (course titles, class groups, bottom nav labels). Do **not** substitute `Plus Jakarta Sans` or `Public Sans`.
- **Monospace / Codes / Timestamps**: `JetBrains Mono` (500/600) with `tabular-nums` for exam time columns, version badges (`v2026.12.11`), and JSON/code snippets.

| Level | Font Family | Size | Weight | Line Height | Usage |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Page Title | Montserrat | 20px–22px | 700 | 1.25 | `Thứ Hai, 14/12/2026`, `TUẦN 14`, `HỌC KỲ 1` |
| Course Title | Be Vietnam Pro | 15px | 600 | 1.35 | 2-line clamp (`line-clamp-2`) inside session cards |
| Time Range | Montserrat / JetBrains Mono | 13px–14px | 700 | 1.2 | `08:50 - 11:20`, `07:30` (`tabular-nums`) |
| Body / Class Meta | Be Vietnam Pro | 12px–14px | 400–500 | 1.45 | `Phòng B204 · CĐ.XN24B · TH` |
| Bottom Nav Label | Be Vietnam Pro | 11px | 500–600 | 1.25 | 5 equal-width mobile tabs |

## 4. Iconography (Strict Lucide Standard)
- Use **only** `lucide-react` (or inline SVG matching Lucide 24×24 viewBox, `stroke="currentColor"`, `stroke-width: 1.75–2.25`, `fill="none"`). Never use `Material Symbols`.
- **Mobile BottomNav (5 exact tabs)**:
  1. `Hôm nay` → `Zap`
  2. `Tuần` → `CalendarDays`
  3. `Học kỳ` → `LayoutGrid`
  4. `Thống kê` → `BarChart3`
  5. `Cài đặt` → `Settings`
- Active tab indicator: `2px` horizontal top bar (`top-0 left-3 right-3 h-0.5 rounded-full bg-[#0A3EC9]`) + `#0A3EC9` icon and semibold label. On sub-routes (`/exam`), no bottom tab is highlighted.

## 5. Geometry, Elevation & Layout
- **Strict Flat Surfaces**: `box-shadow: none` on all cards, headers, and bottom navigation bars. Zero gradients.
- **Border Radius**: `10px` (`rounded-container`) for cards/panels, `8px` (`rounded-control`) for buttons/inputs (minimum `44px` touch height on mobile), `6px` (`rounded-badge`) for inline pills, `9999px` for avatars and week number circles.
- **Spacing**: `8px` base grid (`12px` mobile page padding, `16px` card padding, `64px` fixed bottom nav height with `pb-20` content clearance).

## 6. Do's and Don'ts
- **Do**: Keep `1px solid #CBD5E1` borders on flat `#FFFFFF` cards over `#F8FAFC` canvas.
- **Do**: Keep `LT` (Theory) hidden and render `· TH` (Practice) as unboxed bold uppercase `#B45309`.
- **Don't**: Add drop shadows (`shadow-sm/md/lg/xl`), gradients, legacy S/C/T shift colors, `#94A3B8` low-contrast muted text, or `Plus Jakarta Sans` / `Public Sans` fonts.
