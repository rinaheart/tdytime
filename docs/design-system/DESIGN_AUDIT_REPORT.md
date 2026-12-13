# TdyTime Design System vNext — Integrity Audit & Implementation Report

Tài liệu này ghi nhận kết quả triển khai hoàn chỉnh **TdyTime Design System vNext — Cobalt Contrast v2.0.0 · Minimal Academic Utility** qua các giai đoạn chuẩn hóa có kiểm soát chất lượng, cùng cơ chế kiểm chứng tự động ở cả cấp độ root `DESIGN.md` SSOT, mã nguồn, bảng màu Tailwind CSS v4.3.5 (286 sắc độ OKLCH ⟶ sRGB), CSS biên dịch thực tế (PostCSS) và kiểm thử trực quan trên trình duyệt thực (`playwright-cli`).

---

## 1. Tổng hợp Kết quả Chuẩn hóa Design System vNext & Cobalt Contrast v2.0.0

| Phase | Phạm vi Triển khai | Quyết định Kỹ thuật & Trạng thái Hoàn thành |
| :--- | :--- | :--- |
| **Phase 0** | **Audit & Baseline** | Quét toàn bộ codebase, lập bản đồ phụ thuộc của 7 accent themes, màu ca học `SESSION_COLORS`, màu loại học phần `COURSE_TYPE_COLORS` và thiết lập baseline kiểm thử xanh 100%. |
| **Phase 1** | **Tokens SSOT, Gỡ bỏ 7 Themes & Build Gate** | Thiết lập hệ thống token Light/Dark (`:root` & `.dark`) trong `src/styles/tokens.css`, `src/styles/global.css` và `src/core/config/constants.ts`. Xóa `theme.registry.ts` và `ThemePicker.tsx`; bảo toàn 100% tương thích ngược cho `localStorage['accent-theme']` và file JSON backup cũ. |
| **Phase 2** | **Core Components & App Shell** | Refactor toàn bộ `src/ui/primitives/*` (`Badge`, `Button`, `Card`, `ConfirmModal`, `Skeleton`, `Toast`), `src/ui/composites/*` (`EmptyState`, `FilterBar`, `TypeBadge`) và `src/app/layout/AppLayout.tsx` sang bề mặt phẳng (`bg-background`, `bg-surface`, `border-border`, `--tdy-shadow-card: none`) và token `text-brand` an toàn trên Dark Mode. |
| **Phase 3** | **Core Schedule Experience** | Refactor `SessionCard.tsx`, `WeekTableLayout.tsx`, `WeekCardLayout.tsx`, `TodayView.tsx`, `TodayHeader.tsx`, `SessionList.tsx`, `NextTeachingSection.tsx`, `WeeklyView.tsx`, `WeekNavigation.tsx`, `SemesterView.tsx`, `WeekAccordion.tsx`. Xóa hoàn toàn `SESSION_COLORS` và `SESSION_ACCENT_COLORS`; bỏ nút tròn gradient `S`/`C`/`T`; ẩn nhãn `LT` mặc định và dùng nhãn mảnh không khung `· TH`; hỗ trợ `line-clamp-2` + `title` tooltip cho màn hình `360px`. |
| **Phase 4** | **Analytics & Examination** | Refactor `StatisticsView.tsx` (bỏ gradient ở banner Lịch coi thi), `StatsHeader.tsx` (số KPI tĩnh dùng `text-text-primary`), `ProgressCard.tsx` (`1px border-border` + `bg-brand-chart`), `GroupProgressCard.tsx` (bảo toàn sắp xếp 4 cột + chữ trạng thái phẳng + `· TH`), `TeachingStructureCard.tsx`, `HeatmapChart.tsx`, `WeeklyTrendChart.tsx`, `DailyBarChart.tsx`, `ExamView.tsx`. Xóa `COURSE_TYPE_COLORS` khỏi `constants.ts`. |
| **Phase 5** | **Settings, Import, Diff & Zero-Legacy Cleanup** | Refactor `SettingsView.tsx` (bổ sung công tắc **Giao diện Sáng / Tối** 2 trạng thái), toàn bộ thẻ trong `src/views/settings/*` (bỏ màu ca học trong `PeriodStandardsCard.tsx`), `WelcomeView.tsx`, `MobileQuickImportCard.tsx`, `ScheduleDiffModal.tsx`, `PWAUpdateHandler.tsx`, `router.tsx`, `main.tsx`. Gỡ bỏ hoàn toàn cầu nối `--color-accent-*` trong `src/styles/global.css` và bật guardrail cấm 100% class `accent-*`. |
| **v2.0.0** | **Cobalt Contrast SSOT Unification (`#0A3EC9`)** | Thống nhất root [`DESIGN.md`](../../DESIGN.md) (`Cobalt Contrast v2.0.0`) làm Single Source of Truth duy nhất: nâng cấp bảng màu thương hiệu sang **Royal Cobalt `#0A3EC9`** (`--brand-50..950`, Dark `#60A5FA` / `#1D4ED8`), viền Light `#CBD5E1`, chữ phụ `#334155`, trạng thái `#047857` / `#DC2626`; bổ sung `JetBrains Mono` (`--tdy-font-mono` / `@theme inline --font-mono`) tải non-render-blocking song song với `Be Vietnam Pro` và `Montserrat`; nâng 3 vị trí `text-[10px]` (`Badge.tsx`, `TypeBadge.tsx`, `AppLayout.tsx`) lên sàn `11px`; mở rộng `scripts/check-design-system.mjs` đối chiếu 1:1 với root `DESIGN.md`; đồng bộ 9 tài liệu chuẩn và thực hiện Mobile `360px` Light/Dark Visual QA. |

---

## 2. Danh mục 27 Ngoại lệ Màu Ngữ nghĩa Cố định (`SEMANTIC_COLOR_EXCEPTIONS`)

Toàn bộ `27/27` ngoại lệ màu cố định dùng cho hành động cảnh báo/phá hủy và thông báo nổi được kiểm chứng đối xứng 2 chiều (two-way manifest parity) trong `scripts/check-design-system.mjs`:

1. **`src/app/PWAUpdateHandler.tsx` (5 mục)**: `bg-slate-800` (×2), `bg-amber-700`, `bg-red-600`, `bg-green-700` đi kèm `text-white` trên các thông báo trạng thái PWA.
2. **`src/ui/composites/FilterBar.tsx` (1 mục)**: `focus-visible:ring-red-500` trên nút xóa nhanh bộ lọc.
3. **`src/ui/primitives/ConfirmModal.tsx` (3 mục)**: `bg-red-600`, `hover:bg-red-700` đi kèm `text-white` và `focus-visible:ring-red-500` cho nút xác nhận hành động phá hủy.
4. **`src/ui/primitives/Toast.tsx` (2 mục)**: `bg-slate-900` và `dark:bg-slate-800` đi kèm `text-white` cho bề mặt thông báo nổi.
5. **`src/views/exam/ExamView.tsx` (3 mục)**: `bg-red-600`, `hover:bg-red-700` đi kèm `text-white` và `focus-visible:ring-red-500` cho nút xác nhận xóa ca thi 2 bước.
6. **`src/views/semester/SemesterView.tsx` (1 mục)**: `bg-slate-800` đi kèm `text-white` cho thông báo nổi khi chọn tuần.
7. **`src/views/settings/BackupRestoreCard.tsx` (3 mục)**: `bg-amber-700`, `hover:bg-amber-800` đi kèm `text-white` (`5.02:1`) và `focus-visible:ring-amber-700` (`>= 3.56:1`) cho nút xác nhận khôi phục ghi đè dữ liệu.
8. **`src/views/settings/CourseTypeCard.tsx` (1 mục)**: `bg-slate-600` đi kèm `text-white` cho nút chọn phân loại Thực hành (`TH`).
9. **`src/views/settings/DangerZoneCard.tsx` (3 mục)**: `bg-red-600`, `hover:bg-red-700` đi kèm `text-white` và `focus-visible:ring-red-500` cho nút đặt lại toàn bộ dữ liệu.
10. **`src/views/settings/SettingsView.tsx` (2 mục)**: `bg-red-600`, `hover:bg-red-700` đi kèm `text-white` khi nút xóa bộ nhớ đệm PWA đang ở bước xác nhận thứ 2.
11. **`src/views/welcome/WelcomeView.tsx` (3 mục)**: `bg-red-600`, `hover:bg-red-700` đi kèm `text-white` và `focus-visible:ring-red-500` cho nút xác nhận xóa mục lịch sử 2 bước.

---

## 3. Phân tầng Cơ chế Kiểm chứng Tự động

| Tầng Kiểm chứng | Công cụ Thực thi | Phạm vi Kiểm chứng Thực tế |
| :--- | :--- | :--- |
| **1. Design System Build Gate & PostCSS** | `npm run check:design-system` (`scripts/check-design-system.mjs`) | Kiểm tra root `DESIGN.md` frontmatter 1:1 với `tokens.css` & `constants.ts` (`#0A3EC9` Royal Cobalt); kiểm tra 9 tài liệu chuẩn; kiểm tra `JetBrains Mono` & sàn `11px`; kiểm tra tương phản WCAG 2.2 AA (`>= 4.5:1`) & SC 1.4.11 (`>= 3.0:1`); kiểm tra 26 họ màu Tailwind v4.3.5 (286 sắc độ OKLCH ⟶ sRGB); đối chiếu 2 chiều `27/27` `SEMANTIC_COLOR_EXCEPTIONS`; chặn hoàn toàn class `accent-*`; biên dịch CSS qua PostCSS + `@tailwindcss/postcss`. |
| **2. Kiểm tra Đồng bộ Đa ngôn ngữ** | `node scripts/check-i18n-parity.mjs` | Đảm bảo đối xứng 100% số lượng và cấu trúc khóa dịch giữa `src/i18n/locales/vi.json` và `src/i18n/locales/en.json` (`595/595` keys). |
| **3. Kiểm thử Đơn vị & Tích hợp (Vitest)** | `npm test` | Kiểm thử bao phủ Design System Cobalt Contrast v2.0.0, tương thích ngược `ui.store` & `BackupRestoreCard`, parser lịch giảng/coi thi, thống kê, diff lịch và hiệu năng. |
| **4. Kiểm tra Trực quan Trình duyệt (`playwright-cli`)** | Headless Chromium (`360px` Mobile & Desktop, Light & Dark Mode) | Kiểm tra trực quan toàn bộ màn hình (`Welcome`, `Today`, `Weekly`, `Semester`, `Statistics`, `Exam`, `Settings`), đảm bảo không tràn ngang trên mobile `360px` và kiểm tra cuộn ngang cục bộ (`HeatmapChart`, `GroupProgressCard`, `CoTeachersTable`). |

---

## 4. Checklist Tuân thủ Bắt buộc (Compliance Checklist)

- [x] **1. Thương hiệu duy nhất Royal Cobalt (`#0A3EC9`) & Root `DESIGN.md` SSOT**: Đồng bộ 1:1 trên `DESIGN.md`, `tokens.css`, `constants.ts`, `favicon.svg`, `manifest.webmanifest`, `WelcomeView.tsx` và `index.html`.
- [x] **2. Hai chế độ Sáng / Tối & An toàn Dark Mode**: Mặc định Light Mode; trên Dark Mode dùng `text-brand` (`#60A5FA`) và `bg-brand-action` (`#1D4ED8`), không dùng `#0A3EC9` trực tiếp cho chữ/icon trên nền tối.
- [x] **3. Typography `Be Vietnam Pro` + `Montserrat` + `JetBrains Mono` & Sàn `11px`**: Tải `JetBrains Mono` non-render-blocking, đấu nối `@theme inline --font-mono`, không dùng `Plus Jakarta Sans` / `Public Sans`, nâng toàn bộ micro-label lên `>= 11px`.
- [x] **4. Không còn `accent-*` hay 7 Themes**: Đã xóa `ThemePicker`, `theme.registry.ts`, `[data-accent]`, `--color-accent-*` và bật guardrail chặn `accent-*` trên toàn bộ `src/`.
- [x] **5. Bề mặt Phẳng & Tinh tế Học thuật**: Thẻ phẳng `1px border-border` (`#CBD5E1` Light / `#29364A` Dark, `--tdy-shadow-card: none`); không màu ca học S/C/T; ẩn `LT` mặc định, dùng `· TH` mảnh không khung; hỗ trợ `line-clamp-2` + `title` cho màn hình `360px`.
- [x] **6. Bảo toàn 100% Nghiệp vụ & Tương thích Ngược**: Giữ nguyên Native IndexedDB (`idb.ts`), parser, công thức thống kê, `computeScheduleDiff`, Bookmarklet, PWA offline và khôi phục an toàn các bản backup cũ.
