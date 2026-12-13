# TdyTime Design System vNext — Canonical Index (SSOT)

Chào mừng đến với **Canonical Design System Index** của **TdyTime (`Design System vNext — Cobalt Contrast v2.0.0 · Minimal Academic Utility`)**.
Root [`DESIGN.md`](../../DESIGN.md) cùng 9 tài liệu chuẩn trong `docs/design-system/` tạo thành **Nguồn sự thật duy nhất (Single Source of Truth — SSOT)** cho toàn bộ quy chuẩn thị giác, hệ thống token (**Royal Cobalt `#0A3EC9`** + Light/Dark modes), bộ chữ (`Be Vietnam Pro` + `Montserrat` + `JetBrains Mono`), đặc tả component, bố cục đáp ứng và tiêu chuẩn trợ năng của dự án.

> **Phân tách trách nhiệm tài liệu**:
> - [`DESIGN.md`](../../DESIGN.md): Điểm vào chuẩn gốc (Root SSOT Frontmatter + Quick Spec) được đối chiếu tự động 1:1 với `src/styles/tokens.css`.
> - **`docs/design-system/` (Thư mục này — 9 tài liệu chuẩn)**: Bộ đặc tả chi tiết chính thức cho **Visual Design System vNext (Cobalt Contrast v2.0.0)**.
> - [`ARCHITECTURE.md`](../../ARCHITECTURE.md): Nguồn chuẩn chính thức cho **Kiến trúc kỹ thuật, Native IndexedDB (`idb.ts`), PWA, State Management và Performance Guardrails**.

---

## 🗂️ Cấu trúc 9 Tài liệu Chuẩn (`CANONICAL_DOCS`)

| STT | Tài liệu | Nội dung cốt lõi |
| :---: | :--- | :--- |
| **1** | **[`README.md`](./README.md)** | **Canonical Design System Index**: Cổng điều hướng trung tâm, cấu trúc 9 tài liệu chuẩn và quy trình kiểm chứng tự động. |
| **2** | **[`DESIGN_DNA.md`](./DESIGN_DNA.md)** | **Bản sắc & Nguyên tắc Thiết kế**: Định danh **Cobalt Contrast · Minimal Academic Utility**, thương hiệu duy nhất **Royal Cobalt `#0A3EC9`**, bề mặt phẳng `1px #CBD5E1` và sự tiết chế học thuật. |
| **3** | **[`DESIGN_TOKENS.md`](./DESIGN_TOKENS.md)** | **Hệ thống Design Tokens**: Bảng màu `--brand-50..950` (`#0A3EC9`), Light/Dark Neutral & Semantic Tokens, Status Tokens, Typography (`Be Vietnam Pro` + `Montserrat` + `JetBrains Mono`), Functional Radius (`6px`/`8px`/`10px`/`12px`) và Flat Elevation. |
| **4** | **[`COMPONENT_GUIDELINES.md`](./COMPONENT_GUIDELINES.md)** | **Quy chuẩn Component & DO/DON'T**: Đặc tả khớp 100% với code thực tế cho `Button`, `Card`, `Badge`, `TypeBadge`, `Skeleton`, `ConfirmModal`, `SessionCard`, `FilterBar`, `ScheduleDiffModal` kèm bảng đối chiếu Đúng/Sai. |
| **5** | **[`LAYOUT_AND_RESPONSIVE.md`](./LAYOUT_AND_RESPONSIVE.md)** | **Bố cục & Đáp ứng theo Tác vụ**: Cấu trúc App Shell phẳng (`bg-background` / `bg-surface` / `border-border`), thanh BottomNav 5 tab (`2px` vạch active trên cùng), nguyên tắc thích ứng theo tác vụ (`WeekTableLayout` ↔ `WeekCardLayout`), và chuẩn hiển thị trên màn hình hẹp `360px`. |
| **6** | **[`INTERACTION_AND_ACCESSIBILITY.md`](./INTERACTION_AND_ACCESSIBILITY.md)** | **Tương tác, Chuyển động & Trợ năng**: Trạng thái tương tác phẳng, xác nhận 2 bước an toàn, ngân sách chuyển động, điều hướng bàn phím WAI-ARIA và kiểm chứng độ tương phản WCAG 2.2 AA (`>= 4.5:1`) & SC 1.4.11 (`>= 3.0:1`). |
| **7** | **[`SCREEN_SPECIFICATIONS.md`](./SCREEN_SPECIFICATIONS.md)** | **Đặc tả Chi tiết Từng Màn hình**: Chuẩn giao diện đã hoàn thiện cho `AppLayout`, `TodayView`, `WeeklyView`, `SemesterView`, `StatisticsView`, `ExamView`, `SettingsView`, `WelcomeView` và `ScheduleDiffModal`. |
| **8** | **[`DESIGN_AUDIT_REPORT.md`](./DESIGN_AUDIT_REPORT.md)** | **Báo cáo Kiểm toán & Toàn vẹn Runtime**: Lịch sử chuẩn hóa vNext & chuyển đổi Cobalt Contrast v2.0.0, bảng đối chiếu 2 chiều `27/27` `SEMANTIC_COLOR_EXCEPTIONS`, kiểm chứng PostCSS và Checklist tuân thủ. |
| **9** | **[`MIGRATION_GUIDE.md`](./MIGRATION_GUIDE.md)** | **Hướng dẫn Chuyển đổi vNext & Cobalt Contrast**: Lộ trình gỡ bỏ 7 Accent Themes, nâng cấp `#113377` ⟶ `#0A3EC9` Royal Cobalt, bảng ánh xạ token (`accent-*` ⟶ `brand-*`) và cơ chế bảo toàn tương thích ngược 100%. |

---

## 🛠️ Cơ chế Kiểm soát Tự động (Automated Build Gate)

Design System vNext (Cobalt Contrast v2.0.0) của TdyTime được kiểm định tự động ở mọi lần chạy `npm run build` và trên GitHub Actions CI (`.github/workflows/ci.yml`):

1. **Kiểm tra Toàn vẹn Hệ thống Thiết kế (`npm run check:design-system` / `scripts/check-design-system.mjs`)**:
   - Xác minh sự tồn tại của root `DESIGN.md` và đủ **9 tài liệu chuẩn** trong `docs/design-system/`, đồng thời đảm bảo không còn tệp legacy của hệ 7 themes (`theme.registry.ts`, `ThemePicker.tsx`).
   - Đối chiếu 1:1 giữa YAML frontmatter `colors` trong root `DESIGN.md`, `BRAND_PALETTE` & `NEUTRAL_PALETTE` trong `src/core/config/constants.ts` và `src/styles/tokens.css` (`:root` Light & `.dark` Dark).
   - Kiểm tra đồng bộ mã màu thương hiệu **Royal Cobalt `#0A3EC9`** trên `public/favicon.svg`, `public/manifest.webmanifest` (`theme_color: "#0A3EC9"`, `background_color: "#F8FAFC"`), `src/views/welcome/WelcomeView.tsx` (SVG logo) và `index.html` (`meta[name="theme-color"]` `#FFFFFF` Light / `#111C2E` Dark, loader `#0A3EC9` / `#60A5FA`, và `JetBrains Mono` tải non-render-blocking không thay thế `Be Vietnam Pro`).
   - Kiểm tra sàn cỡ chữ `>= 11px` (không dùng `text-[10px]` hay `text-[8px]`), thẻ nội dung phẳng tuyệt đối (`--tdy-shadow-card: none`) và không còn bất kỳ khối `[data-accent]` hay cầu nối `--color-accent-*` nào.
   - Tính toán trực tiếp tỷ lệ tương phản **WCAG 2.2 AA (`>= 4.5:1`)** cho hành động chính (`--brand-action-bg` vs `--brand-on-action`), văn bản/nhấn thương hiệu (`--brand`, `--text-primary/secondary/muted` trên `--surface` & `--background`) và **WCAG 2.2 SC 1.4.11 (`>= 3.0:1`)** cho vòng tiêu điểm (`--focus`) ở cả Light Mode và Dark Mode.
   - Quét toàn bộ mã nguồn `src/` bằng bảng **26 họ màu Tailwind CSS v4.3.5 (286 sắc độ OKLCH ⟶ sRGB)**, kiểm chứng đối xứng 2 chiều với danh mục **`27/27` `SEMANTIC_COLOR_EXCEPTIONS`** và chặn hoàn toàn mọi class legacy `accent-*`.
   - Biên dịch thực tế `src/styles/global.css` qua PostCSS + `@tailwindcss/postcss` để xác minh chính xác các selector `.bg-background`, `.bg-surface`, `.bg-brand-action`, `.focus-visible:ring-focus`, `.rounded-badge/control/container/dialog` và `.shadow-dropdown/modal`.
2. **Kiểm thử Đơn vị & Tương thích Ngược (`npm test`)**:
   - Kiểm thử toàn diện `src/core/themes/designSystem.test.ts`, `src/core/stores/ui.store.test.ts` (bỏ qua và dọn sạch `localStorage['accent-theme']`, mặc định Light Mode), `src/views/settings/BackupRestoreCard.test.tsx` (khôi phục an toàn file backup cũ có `preferences.accentTheme`) và `src/views/settings/SettingsView.test.tsx`.
