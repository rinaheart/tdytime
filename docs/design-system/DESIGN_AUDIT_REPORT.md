# TdyTime Design System vNext — Integrity Audit & Implementation Report

Tài liệu này ghi nhận kết quả triển khai hoàn chỉnh **TdyTime Design System vNext — Minimal Academic Utility** qua 5 Phase kiểm soát chất lượng, cùng cơ chế kiểm chứng tự động ở cả cấp độ mã nguồn, bảng màu Tailwind CSS v4.3.5 (286 sắc độ OKLCH ⟶ sRGB), CSS biên dịch thực tế (PostCSS) và kiểm thử trực quan trên trình duyệt thực (`playwright-cli`).

---

## 1. Tổng hợp Kết quả Chuẩn hóa Design System vNext (Phases 0–5)

| Phase | Phạm vi Triển khai | Quyết định Kỹ thuật & Trạng thái Hoàn thành |
| :--- | :--- | :--- |
| **Phase 0** | **Audit & Baseline** | Quét toàn bộ codebase, lập bản đồ phụ thuộc của 7 accent themes, màu ca học `SESSION_COLORS`, màu loại học phần `COURSE_TYPE_COLORS` và thiết lập baseline kiểm thử xanh 100%. |
| **Phase 1** | **Tokens SSOT, Gỡ bỏ 7 Themes & Build Gate** | Thiết lập bảng màu duy nhất **Sapphire Ink `#113377`** (`--brand-50..950`) và bộ token Light/Dark (`:root` & `.dark`) trong `src/styles/tokens.css`, `src/styles/global.css` và `src/core/config/constants.ts`. Xóa `theme.registry.ts` và `ThemePicker.tsx`; bảo toàn 100% tương thích ngược cho `localStorage['accent-theme']` và file JSON backup cũ. Đồng bộ `public/favicon.svg`, `public/manifest.webmanifest` và `index.html` (`#113377`). Nâng cấp `scripts/check-design-system.mjs` kiểm định 9 tài liệu chuẩn và chuẩn tương phản WCAG 2.2 AA / SC 1.4.11. |
| **Phase 2** | **Core Components & App Shell** | Refactor toàn bộ `src/ui/primitives/*` (`Badge`, `Button`, `Card`, `ConfirmModal`, `Skeleton`, `Toast`), `src/ui/composites/*` (`EmptyState`, `FilterBar`, `TypeBadge`) và `src/app/layout/AppLayout.tsx` sang bề mặt phẳng (`bg-background`, `bg-surface`, `border-border`, `--tdy-shadow-card: none`) và token `text-brand` an toàn trên Dark Mode (`#7A9CE0`). |
| **Phase 3** | **Core Schedule Experience** | Refactor `SessionCard.tsx`, `WeekTableLayout.tsx`, `WeekCardLayout.tsx`, `TodayView.tsx`, `TodayHeader.tsx`, `SessionList.tsx`, `NextTeachingSection.tsx`, `WeeklyView.tsx`, `WeekNavigation.tsx`, `SemesterView.tsx`, `WeekAccordion.tsx`. Xóa hoàn toàn `SESSION_COLORS` và `SESSION_ACCENT_COLORS`; bỏ nút tròn gradient `S`/`C`/`T` và nâng micro-label lên `>= 11px`; ẩn nhãn `LT` mặc định và dùng nhãn mảnh không khung `· TH`; hỗ trợ `line-clamp-2` + `title` tooltip cho màn hình `360px`. |
| **Phase 4** | **Analytics & Examination** | Refactor `StatisticsView.tsx` (bỏ gradient ở banner Lịch coi thi), `StatsHeader.tsx` (số KPI tĩnh dùng `text-text-primary`), `ProgressCard.tsx` (`1px border-border` + `bg-brand-chart`), `GroupProgressCard.tsx` (bảo toàn sắp xếp 4 cột + chữ trạng thái phẳng + `· TH`), `TeachingStructureCard.tsx`, `HeatmapChart.tsx`, `WeeklyTrendChart.tsx`, `DailyBarChart.tsx`, `ExamView.tsx`. Xóa `COURSE_TYPE_COLORS` khỏi `constants.ts`. |
| **Phase 5** | **Settings, Import, Diff, Zero-Legacy Cleanup & Visual QA** | Refactor `SettingsView.tsx` (bổ sung công tắc **Giao diện Sáng / Tối** 2 trạng thái), toàn bộ thẻ trong `src/views/settings/*` (bỏ màu ca học trong `PeriodStandardsCard.tsx`), `WelcomeView.tsx`, `MobileQuickImportCard.tsx`, `ScheduleDiffModal.tsx`, `PWAUpdateHandler.tsx`, `router.tsx`, `main.tsx`. Gỡ bỏ hoàn toàn cầu nối `--color-accent-*` trong `src/styles/global.css`, bật guardrail cấm 100% class `accent-*` trong `scripts/check-design-system.mjs`, đồng bộ 9 tài liệu chuẩn và thực hiện Browser Visual QA ở Desktop (`1280px+`) & Mobile (`360px`) Light/Dark Mode. |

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
| **1. Design System Build Gate & PostCSS** | `npm run check:design-system` (`scripts/check-design-system.mjs`) | Kiểm tra 9 tài liệu chuẩn; đối chiếu 1:1 `BRAND_PALETTE` (`#113377`) & `NEUTRAL_PALETTE` với `tokens.css`; kiểm tra tương phản WCAG 2.2 AA (`>= 4.5:1`) & SC 1.4.11 (`>= 3.0:1`); kiểm tra 26 họ màu Tailwind v4.3.5 (286 sắc độ OKLCH ⟶ sRGB); đối chiếu 2 chiều `27/27` `SEMANTIC_COLOR_EXCEPTIONS`; chặn hoàn toàn class `accent-*`; biên dịch CSS qua PostCSS + `@tailwindcss/postcss`. |
| **2. Kiểm tra Đồng bộ Đa ngôn ngữ** | `node scripts/check-i18n-parity.mjs` | Đảm bảo đối xứng 100% số lượng và cấu trúc khóa dịch giữa `src/i18n/locales/vi.json` và `src/i18n/locales/en.json` (`595/595` keys). |
| **3. Kiểm thử Đơn vị & Tích hợp (Vitest)** | `npm test` | Kiểm thử 41 tệp test (`229` bài test) bao phủ Design System vNext, tương thích ngược `ui.store` & `BackupRestoreCard`, parser lịch giảng/coi thi, thống kê, diff lịch và hiệu năng. |
| **4. Kiểm tra Trực quan Trình duyệt (`playwright-cli`)** | Headless Chromium (`1280px+` & `360px`, Light & Dark Mode) | Kiểm tra trực quan toàn bộ màn hình (`Welcome`, `Today`, `Weekly`, `Semester`, `Statistics`, `Exam`, `Settings`), đảm bảo không tràn ngang trên mobile `360px` và độ tương phản đạt chuẩn ở cả Light/Dark Mode. |

---

## 4. Checklist Tuân thủ Bắt buộc (Compliance Checklist)

- [x] **1. Thương hiệu duy nhất Sapphire Ink (`#113377`)**: Đồng bộ trên `tokens.css`, `constants.ts`, `favicon.svg`, `manifest.webmanifest` và `index.html`.
- [x] **2. Hai chế độ Sáng / Tối & An toàn Dark Mode**: Mặc định Light Mode; trên Dark Mode chỉ dùng `text-brand` (`#7A9CE0`), không dùng `#113377` trực tiếp cho chữ/icon trên nền tối.
- [x] **3. Không còn `accent-*` hay 7 Themes**: Đã xóa `ThemePicker`, `theme.registry.ts`, `[data-accent]`, `--color-accent-*` và bật guardrail chặn `accent-*` trên toàn bộ `src/`.
- [x] **4. Bề mặt Phẳng & Tinh tế Học thuật**: Thẻ phẳng `1px border-border` (`--tdy-shadow-card: none`); không màu ca học S/C/T; ẩn `LT` mặc định, dùng `· TH` mảnh không khung; hỗ trợ `line-clamp-2` + `title` cho màn hình `360px`.
- [x] **5. Bảo toàn 100% Nghiệp vụ & Tương thích Ngược**: Giữ nguyên Native IndexedDB (`idb.ts`), parser, công thức thống kê, `computeScheduleDiff`, Bookmarklet, PWA offline và khôi phục an toàn các bản backup cũ.
