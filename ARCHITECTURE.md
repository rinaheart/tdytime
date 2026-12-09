# Architecture Overview — TdyTime

TdyTime được thiết kế với triết lý **"Performance as a Feature"**. Kiến trúc tập trung vào trải nghiệm người dùng tức thì, khả năng hoạt động ngoại tuyến mạnh mẽ và tối ưu hóa tài nguyên phần cứng.

---

## 📂 Project Structure

```
tdytime/
├── index.html                          # Entry HTML, critical CSS inline, async font loading
├── package.json                        # Dependencies & scripts (CalVer)
├── vite.config.ts                      # Vite 8 build config, manualChunks, build-hash SW stamping
├── tsconfig.json                       # TypeScript 6 strict config
├── postcss.config.js                   # PostCSS (Tailwind v4 + Autoprefixer)
├── vercel.json                         # Vercel deploy, immutable cache headers, security headers
├── wrangler.jsonc                      # Cloudflare Workers static assets deploy config
├── vite-env.d.ts                       # Vite client type reference
├── ARCHITECTURE.md                     # This file
├── CHANGELOG.md                        # Version history (Keep a Changelog)
├── DESIGN.md                           # Design System root entry point
├── README.md                           # Project overview
│
├── archive/
│   └── future-features/                # Archived future modules (notes, pdf/csv export, devtools, thresholds)
│
├── docs/
│   ├── SPEC.md                         # Product & technical specification
│   ├── pwa-lifecycle.md                # Zero-dependency PWA lifecycle & caching architecture
│   ├── design-system/                  # Canonical Design System SSOT (7 core documents)
│   ├── reports/
│   │   └── AUDIT_REPORT.md             # System audit report & P0/P1/P2 release gates
│   └── changelogs/                     # Historical phase technical notes
│
├── public/
│   ├── sw.js                           # Zero-Dependency Service Worker (CacheFirst + Share Target + N-1 retention)
│   ├── version.json                    # Runtime CalVer version manifest for update checks
│   ├── manifest.webmanifest            # PWA manifest (share_target, file_handlers, icons)
│   ├── _headers                        # Cloudflare Workers security & cache headers
│   ├── favicon.svg                     # App icon (SVG)
│   ├── pwa-192x192.png                 # PWA icon 192px (+ maskable variants)
│   ├── pwa-512x512.png                 # PWA icon 512px (+ maskable variants)
│   └── robots.txt                      # Crawler rules
│
├── scripts/
│   ├── check-design-system.mjs         # Verify Design System integrity & 3-tier WCAG AA contrast
│   └── check-i18n-parity.mjs           # Verify 100% vi.json / en.json key parity
│
├── tests/
│   ├── mocks/                          # HTML fixtures for Unit Tests
│   └── release-validation/             # P0 data integrity, multi-tab SW update & PWA audit suites
│
└── src/
    ├── main.tsx                         # React entry point, early PWA install capture, i18n init, router mount
    ├── types.d.ts                       # Global compile-time constants (__APP_VERSION__, etc.)
    │
    ├── app/                             # ── App Shell Layer ──
    │   ├── App.tsx                      # Root component, RouterProvider & global Toast wrapper
    │   ├── router.tsx                   # Hash-based routing, lazyWithRetry loading, guards
    │   ├── Monitoring.tsx               # Deferred analytics / performance hooks
    │   ├── PWAUpdateHandler.tsx         # SW update lifecycle & user-controlled skip-waiting toast
    │   └── layout/
    │       └── AppLayout.tsx            # Main layout: sidebar nav, bottom tab bar, Outlet
    │
    ├── core/                            # ── Domain Logic Layer ──
    │   ├── constants.ts                 # Barrel re-export of core/config/constants.ts
    │   ├── config/
    │   │   └── constants.ts             # Single source for STORAGE_KEYS (incl. endingSoonThreshold), periods, links
    │   ├── backup/
    │   │   └── backup.service.ts        # Atomic JSON Backup/Restore (schedule, history, exams, UI prefs & endingSoonThreshold)
    │   ├── pwa/
    │   │   ├── pwa.controller.ts        # Typed PWA controller & usePWAStore (install, update, clearCache)
    │   │   └── shareTarget.service.ts   # UMS Bookmarklet (postMessage/hash/clipboard), Share Target & launchQueue
    │   ├── hooks/
    │   │   ├── useAnalytics.ts          # Lightweight offline-first interaction & CWV analytics
    │   │   ├── useScheduleFilter.ts     # Reusable filter hook (search, class, room, teacher)
    │   │   └── useCalculatedTime.ts     # Centralized live & mock-aware time calculation hook
    │   ├── schedule/
    │   │   ├── index.ts                 # Public API barrel (re-exports schedule modules)
    │   │   ├── schedule.types.ts        # Domain types: CourseSession, WeekSchedule, Metrics, ScheduleDiff
    │   │   ├── parser.ts                # HTML parser: UMS DOM/HTML (incl. Bootstrap Popover fallback) → ScheduleData
    │   │   ├── analyzer.ts              # Metrics calculator: ScheduleData → Metrics
    │   │   ├── schedule.diff.ts         # Deterministic 3-step Schedule Diff engine
    │   │   ├── schedule.index.ts        # Flat index builder: week/day tree → sorted FlatSession[]
    │   │   ├── schedule.utils.ts        # Date parsing, session filtering, formatting helpers
    │   │   └── history.service.ts       # IndexedDB-backed schedule history CRUD with strict APIs
    │   ├── exam/
    │   │   ├── exam.types.ts            # Exam-specific types (ExamSession, ExamData)
    │   │   ├── exam.parser.ts           # TSV/Text parser for exam schedules
    │   │   └── exam.utils.ts            # Exam status and time helpers
    │   ├── stores/
    │   │   ├── index.ts                 # Store barrel export
    │   │   ├── createAtomicStore.ts     # Atomic selector enforcement helper
    │   │   ├── schedule.store.ts        # Zustand: schedule data, metrics, overrides, abbreviations, diff review
    │   │   ├── exam.store.ts            # Zustand: exam data management
    │   │   ├── analytics.store.ts       # Zustand: local offline-first usage analytics
    │   │   └── ui.store.ts              # Zustand: theme, dark mode, language, view mode, endingSoonThreshold (0|1|2|3)
    │   ├── themes/
    │   │   └── theme.registry.ts        # 7 accent themes definition, WCAG AA tokens, validators
    │   └── utils/
    │       ├── idb.ts                   # Singleton IndexedDB wrapper with strict transaction checks
    │       ├── lazyWithRetry.ts         # Dynamic import retry & chunk recovery helper
    │       ├── logger.ts                # Structured boundary logger with sanitization
    │       └── scheduler.ts             # Cooperative main-thread yielding (scheduler.yield / setTimeout)
    │
    ├── i18n/                            # ── Internationalization ──
    │   ├── config.ts                    # i18next config (vi/en, localStorage persistence)
    │   └── locales/
    │       ├── vi.json                  # Vietnamese translations (100% parity with en.json)
    │       └── en.json                  # English translations
    │
    ├── styles/                          # ── Design Tokens & Global CSS ──
    │   ├── tokens.css                   # CSS custom properties: 7 accent themes, semantic radii, shadows
    │   └── global.css                   # Tailwind v4 @import, @theme inline wiring, base resets, utilities
    │
    ├── ui/                              # ── Reusable UI Components ──
    │   ├── index.ts                     # UI barrel (primitives + composites)
    │   ├── LazyRender.tsx               # Viewport-deferred rendering helper
    │   ├── ui.types.ts                  # UI-only types (ChangeLogEntry)
    │   ├── primitives/
    │   │   ├── index.ts                 # Primitives barrel
    │   │   ├── Button.tsx               # Button component with 4 variants (WCAG AA action tokens)
    │   │   ├── Card.tsx                 # Structured flat surface card container
    │   │   ├── Badge.tsx                # Badge with 4 functional variant categories & dot control
    │   │   ├── ConfirmModal.tsx         # Generic confirmation dialog (Delete/Reset)
    │   │   ├── Skeleton.tsx             # Loading skeleton + SessionCardSkeleton
    │   │   └── Toast.tsx                # Global toast notification component
    │   └── composites/
    │       ├── index.ts                 # Composites barrel
    │       ├── FilterBar.tsx            # Search + filter dropdowns (class/room/teacher)
    │       ├── EmptyState.tsx           # Empty data illustration + message
    │       ├── ScheduleDiffModal.tsx    # Bottom Sheet / Dialog preview for Schedule Diff changes
    │       ├── TypeBadge.tsx            # LT/TH course type badge
    │       └── ThemePicker.tsx          # Theme selection grid with preview swatches
    │
    ├── utils/                           # ── Shared Utilities ──
    │   ├── mockGenerator.ts             # Generate realistic demo ScheduleData
    │   └── timezone.ts                  # Time range formatting with Intl.DateTimeFormat
    │
    └── views/                           # ── Page Views ──
        ├── welcome/
        │   ├── WelcomeView.tsx          # Landing page: upload, paste, history list, demo mode
        │   └── MobileQuickImportCard.tsx # UMS Bookmarklet, Apple Shortcuts & Share Target guide
        ├── today/
        │   ├── TodayView.tsx            # Today's sessions overview + Ending-Soon compact banner
        │   ├── TodayHeader.tsx          # Date display header
        │   ├── NextTeachingSection.tsx  # "Next class" countdown card with ending-soon indicator
        │   ├── SessionList.tsx          # Session list renderer with per-session remaining count
        │   ├── useTodayData.ts          # Hook: filter today's sessions from flat index
        │   └── today.types.ts           # Today view-specific types
        ├── exam/
        │   └── ExamView.tsx             # Exam supervision dashboard and status tracking
        ├── weekly/
        │   ├── WeeklyView.tsx           # Weekly schedule with table/card toggle
        │   ├── WeekNavigation.tsx       # Week prev/next navigator with date range
        │   └── useWeeklyData.ts         # Hook: weekly data from store + current week detection
        ├── semester/
        │   ├── SemesterView.tsx         # Full semester accordion view
        │   ├── WeekAccordion.tsx        # Collapsible week panel with day columns
        │   └── useSemesterData.ts       # Hook: semester-level data aggregation
        ├── statistics/
        │   ├── StatisticsView.tsx       # Dashboard with tabs (Overview / Progress / Charts)
        │   ├── stats.utils.ts           # Progress & session tracking (doneSessions, remainingSessions, lastSessionDateStr, remainingFromThisSession)
        │   ├── cards/
        │   │   ├── index.ts             # Cards barrel
        │   │   ├── StatsHeader.tsx      # Summary header (total hours/sessions/weeks)
        │   │   ├── InsightCard.tsx      # Single metric insight card
        │   │   ├── ProgressCard.tsx     # Overall semester completion progress card
        │   │   ├── GroupProgressCard.tsx # Per-class progress table/cards (4 sorts, sessions & ending-soon tracking)
        │   │   ├── TopSubjectsCard.tsx  # Top subjects by period count
        │   │   ├── TeachingStructureCard.tsx # LT/TH breakdown card
        │   │   └── CoTeachersTable.tsx  # Co-teacher details table
        │   └── charts/
        │       ├── index.ts             # Charts barrel
        │       ├── DailyBarChart.tsx    # Hours per day of week (bar chart)
        │       ├── WeeklyTrendChart.tsx # Weekly hours trend (line chart)
        │       └── HeatmapChart.tsx     # Week × Day heatmap grid
        ├── settings/
        │   ├── SettingsView.tsx         # 3-tab Segmented Bento Hub (Data & PWA / Courses / Info)
        │   ├── EndingSoonThresholdCard.tsx # Configurable alert threshold (Off | 1 | 2 | 3 sessions)
        │   ├── AbbreviationsCard.tsx    # Course name abbreviation editor
        │   ├── CourseTypeCard.tsx       # LT/TH override editor per course
        │   ├── BackupRestoreCard.tsx    # Full JSON Backup & atomic Restore with rollback
        │   ├── PeriodStandardsCard.tsx  # Period time reference table (modal)
        │   ├── DangerZoneCard.tsx       # Reset data / clear cache
        │   └── AboutCard.tsx            # Version info, changelog modal
        └── shared/
            ├── SessionCard.tsx          # Universal session card (inline TH marker + EndingSoonBadge)
            ├── EndingSoonBadge.tsx      # Compact badge ("Buổi cuối" / "Còn X buổi")
            ├── WeekTableLayout.tsx      # Table-mode week layout (rows = periods)
            └── WeekCardLayout.tsx       # Card-mode week layout (columns = shifts)
```

---

## 🚀 PWA & Service Worker (Offline-First)

TdyTime áp dụng kiến trúc **Zero-Dependency Service Worker** (`public/sw.js` + `src/core/pwa/pwa.controller.ts`), chi tiết tại [`docs/pwa-lifecycle.md`](./docs/pwa-lifecycle.md).

### 1. Chiến lược CacheFirst & Atomic Precache
- **Cơ chế:** TdyTime sử dụng `CacheFirst` cho App Shell (`index.html`, icons, bootstrap chunks) kết hợp kiểm tra toàn vẹn precache khi `install` và giữ lại 1 phiên bản cache liền kề (`N-1`) để ngăn `ChunkLoadError` trên các tab đang mở.
- **Lợi ích:** Mở app gần như tức thì (~100ms) từ lần thứ 2 trở đi và hoạt động hoàn toàn ngoại tuyến.
- **Share Target:** Service Worker tiếp nhận POST từ PWA Web Share Target (`/__share-target-payload`) với giới hạn dung lượng 2MB để nạp lịch UMS trực tiếp trên Android.

### 2. Vòng đời cập nhật (Update Lifecycle)
- **Background Check:** `pwaController` kiểm tra `public/version.json` và trạng thái đăng ký Service Worker mà không dùng biến toàn cục trên `window`.
- **SkipWaiting (User-controlled):** TdyTime **không** tự động reload trang khi có bản mới để tránh gián đoạn phiên làm việc.
- **PWA Update Handler:** Một thông báo (Toast) hiển thị khi có bản mới; chỉ khi người dùng nhấn "Cập nhật", Service Worker mới nhận `SKIP_WAITING` và chuyển sang phiên bản mới.

---

## 📦 Chiến lược Bundle & Caching

Quy trình Build của TdyTime được tối ưu hóa để tận dụng tối đa HTTP/2 và cơ chế bộ nhớ đệm của trình duyệt.

### 1. Phân mảnh Bundle (Granular Splitting)
Sử dụng `vite.config.ts` với `manualChunks` để chia nhỏ mã nguồn thành các module độc lập:
- **`vendor-react`**: Chứa React Core (React, ReactDOM, Scheduler). File này ít thay đổi, giúp lưu cache lâu dài.
- **`vendor-i18n`**: Cô lập các file ngôn ngữ và thư viện dịch thuật.
- **`vendor-router`**: Chứa logic định tuyến.

### 2. Module Preloading & Chunk Self-Recovery
Vite tự động inject `<link rel="modulepreload">` cho các chunk thiết yếu, kết hợp `lazyWithRetry.ts` và xử lý `vite:preloadError` giúp tự phục hồi khi bản dựng mới được triển khai.

### 3. Immutable Assets & Security Headers (Vercel & Cloudflare)
Cấu hình `vercel.json` và `public/_headers` áp dụng đồng bộ `Cache-Control: immutable` cho `/assets/*` cùng các header bảo mật (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## ⚡ Tối ưu hóa đường dẫn tới hạn (Critical Path)

### 1. Critical CSS Inline
Các CSS nền tảng (Box-sizing, Font-family, Dark-mode shell) được nhúng trực tiếp (inline) vào `index.html`. Điều này giúp khung xương của app hiển thị ngay khi HTML vừa tải xong, trước khi file CSS lớn (`index.css`) được nạp.

### 2. Async Font Loading
Google Fonts được tải thông qua pattern `preload` + `onload`. 
- **Trước:** Trình duyệt dừng render để tải font (Render-blocking).
- **Sau:** App hiển thị bằng font hệ thống trước, sau đó hoán đổi (swap) sang Google Fonts khi quá trình tải hoàn tất, giúp FCP nhanh hơn 30-50%.

### 3. Deferred Monitoring Scripts
Các script nặng như `@vercel/analytics` và `@vercel/speed-insights` được trì hoãn tải thông qua `requestIdleCallback`. Chúng chỉ được thực thi khi trình duyệt ở trạng thái rảnh rỗi, đảm bảo không tranh chấp tài nguyên với luồng render chính của người dùng.

---

## 🛡️ Codebase Architecture Guardrails (Quy ước Kiến trúc Codebase)

Để duy trì **Total Blocking Time (TBT) < 150ms** trên thiết bị di động (4x CPU slowdown) và ngăn chặn hồi quy hiệu năng trong các đợt phát triển tính năng tiếp theo, toàn bộ codebase bắt buộc tuân thủ **3 quy tắc vàng (Architecture Guardrails)** sau:

### 1. Atomic Zustand Selectors (Chỉ dùng Selector nguyên tử cho Zustand)
- **Quy tắc:** Tuyệt đối chỉ truy cập Zustand store thông qua **Atomic Selectors**: `useStore((s) => s.field)` (hoặc bọc trong `useShallow` khi cần lấy nhiều trường liên quan).
- **Cấm:** Không bao giờ gọi `useStore()` trần không đối số (ví dụ: `const { data } = useScheduleStore()`).
- **Lý do:** Gọi `useStore()` trần khiến component đăng ký nhận thông báo từ toàn bộ store, kích hoạt re-render đồng bộ (synchronous re-render cascade) trên toàn cây giao diện mỗi khi bất kỳ trường nào trong store thay đổi.

### 2. No Barrel-File Imports in Entry / Layout / Router Files (Không import qua Barrel File ở các tệp khởi động)
- **Quy tắc:** Tuyệt đối không import qua các file barrel (`src/ui/primitives/index.ts`, `src/ui/composites/index.ts`, `src/core/stores/index.ts`, `src/core/schedule/index.ts`) bên trong các tệp thuộc đường dẫn tới hạn: `src/main.tsx`, `src/app/App.tsx`, `src/app/layout/AppLayout.tsx`, và `src/app/router.tsx`.
- **Thực hành chuẩn:** Luôn import trực tiếp từ tệp module đích (ví dụ: `import { useScheduleStore } from '@/core/stores/schedule.store'`, `import { SessionCardSkeleton } from '@/ui/primitives/Skeleton'`).
- **Lý do:** Import qua barrel file trên đường dẫn khởi tạo khiến trình đóng gói (Rollup/Vite) kéo toàn bộ đồ thị phụ thuộc của mọi module con vào entry chunk, phá vỡ ranh giới code-splitting và làm tăng thời gian `Script Evaluation` lúc khởi động.

### 3. No Top-Level Synchronous API Calls (Không gọi API hệ thống đồng bộ nặng ở Top-Level Module Scope)
- **Quy tắc:** Tuyệt đối không đặt các lệnh gọi API hệ thống đồng bộ nặng hoặc gây Forced Synchronous Reflow (`Intl.DateTimeFormat`, `localStorage`, `window.innerWidth`) ngay ở phạm vi khởi tạo module (top-level module scope).
- **Thực hành chuẩn:**
  - Trì hoãn (lazy-evaluate) các lệnh gọi như `Intl.DateTimeFormat().resolvedOptions().timeZone` hoặc `localStorage.getItem(...)` vào bên trong hàm thực thi khi thực sự cần đến (ví dụ: `getDefaultTimezone()`).
  - Sử dụng `window.matchMedia('(min-width: 1024px)').matches` thay cho `window.innerWidth < 1024` để kiểm tra kích thước màn hình mà không buộc trình duyệt phải tính toán lại bố cục đồng bộ (Forced Reflow) trong lúc đang nạp script/font.


