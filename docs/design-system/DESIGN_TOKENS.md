# TdyTime Design Tokens Specification (Cobalt Contrast v2.0.0)

Tài liệu này là đặc tả kỹ thuật cho toàn bộ hệ thống **Design Tokens vNext (Cobalt Contrast v2.0.0)** của **TdyTime**, được đồng bộ 1:1 giữa root [`DESIGN.md`](../../DESIGN.md), nguồn chuẩn `src/styles/tokens.css`, `BRAND_PALETTE` & `NEUTRAL_PALETTE` trong `src/core/config/constants.ts`, và đấu nối trực tiếp vào Tailwind CSS v4 qua khối `@theme inline` trong `src/styles/global.css`.

> **Quy tắc Toàn vẹn Token**: Mọi token khai báo trong `src/styles/tokens.css` bắt buộc phải được đấu nối và sử dụng thực tế, khớp 1:1 với YAML frontmatter của root `DESIGN.md`. Không duy trì `[data-accent]`, `--color-accent-*` hay token màu ca học cũ (`--semantic-morning/afternoon/evening-*`).

---

## 1. Primitive Brand Scale — TdyTime Royal Cobalt (`#0A3EC9`)

Định nghĩa trong `:root` tại `src/styles/tokens.css` dưới dạng 3 kênh RGB cách nhau bởi khoảng trắng để hỗ trợ toán tử độ mờ của Tailwind v4 (`rgb(var(--brand-600) / <alpha>)`):

| Token (`tokens.css`) | Tailwind Utility | RGB Channels | Mã HEX | Vai trò trong Cobalt Contrast v2.0.0 |
| :--- | :--- | :---: | :---: | :--- |
| **`--brand-50`** | `bg-brand-50`, `text-brand-50` | `239 246 255` | `#EFF6FF` | Nền nhấn nhẹ ở Light Mode (`--brand-subtle`, khớp `DESIGN.md` `colors.primary-subtle`). |
| **`--brand-100`** | `bg-brand-100` | `219 234 254` | `#DBEAFE` | Sắc độ bậc 1 của biểu đồ nhiệt (`HeatmapChart` Light) & nền chọn nhẹ. |
| **`--brand-200`** | `bg-brand-200` | `191 219 254` | `#BFDBFE` | Viền nhấn phụ nhẹ (khớp `DESIGN.md` `colors.primary-border`). |
| **`--brand-300`** | `bg-brand-300` | `147 197 253` | `#93C5FD` | Sắc độ bậc 2 của biểu đồ nhiệt / trạng thái hover thương hiệu ở Dark Mode (`--brand-hover`). |
| **`--brand-400`** | `bg-brand-400`, `text-brand-400` | `96 165 250` | `#60A5FA` | **Dark Mode `--brand`, `--brand-chart`, `--status-info` & `--focus`** (`6.70:1` vs `#111C2E`, `7.41:1` vs `#0B1220`). |
| **`--brand-500`** | `bg-brand-500`, `text-brand-500` | `29 78 216` | `#1D4ED8` | **Light Mode `--brand-chart` (`colors.accent`)** & **Dark Mode `--brand-action-bg`** (`6.70:1` vs `#FFFFFF`). |
| **`--brand-600`** | `bg-brand-600`, `text-brand-600` | `10 62 201` | `#0A3EC9` | **Màu thương hiệu gốc (`BRAND_HEX`, `colors.primary`)** — Light Mode `--brand`, `--brand-action-bg`, `--focus` (`8.25:1` vs `#FFFFFF`, `7.87:1` vs `#F8FAFC`). |
| **`--brand-700`** | `bg-brand-700` | `8 50 168` | `#0832A8` | **Light Mode `--brand-hover` & `--brand-action-hover` (`colors.primary-hover`)** (`10.17:1` vs `#FFFFFF`). |
| **`--brand-800`** | `bg-brand-800` | `6 39 132` | `#062784` | Sắc độ nhấn sâu. |
| **`--brand-900`** | `bg-brand-900` | `5 27 94` | `#051B5E` | Sắc độ bề mặt thương hiệu sâu nhất. |
| **`--brand-950`** | `bg-brand-950` | `3 16 58` | `#03103A` | Sắc độ mực sâu nhất. |

---

## 2. Semantic Surface, Text, Border & Brand Tokens (Light vs Dark)

Chỉ duy trì 2 chế độ hiển thị: `:root` (Light Mode — mặc định) và `.dark` (Dark Mode). Toàn bộ giá trị được đối chiếu tự động với root `DESIGN.md`, `NEUTRAL_PALETTE` và `BRAND_PALETTE` trong `scripts/check-design-system.mjs`:

| Semantic Token | Tailwind Utility | Light Mode (`:root`) | Dark Mode (`.dark`) | Tỷ lệ Tương phản WCAG 2.2 AA |
| :--- | :--- | :--- | :--- | :--- |
| **`--background`** | `bg-background` | `248 250 252` (`#F8FAFC`) | `11 18 32` (`#0B1220`) | Nền canvas chính của ứng dụng. |
| **`--surface`** | `bg-surface` | `255 255 255` (`#FFFFFF`) | `17 28 46` (`#111C2E`) | Bề mặt thẻ (`Card`, `SessionCard`), Header, Sidebar, BottomNav. |
| **`--surface-subtle`** | `bg-surface-subtle` | `241 245 249` (`#F1F5F9`) | `22 34 53` (`#162235`) | Nền phụ cho thanh tab phân đoạn, ô bảng trống, hàng chẵn/lẻ. |
| **`--surface-muted`** | `bg-surface-muted` | `226 232 240` (`#E2E8F0`) | `30 41 59` (`#1E293B`) | Nền khung xương tải (`Skeleton`) và thanh track tiến độ. |
| **`--text-primary`** | `text-text-primary` | `15 23 42` (`#0F172A`) | `248 250 252` (`#F8FAFC`) | **17.85:1** (Light) / **16.43:1** (Dark) vs `--surface` ✅ |
| **`--text-secondary`** | `text-text-secondary` | `51 65 85` (`#334155`) | `203 213 225` (`#CBD5E1`) | **10.35:1** (Light) / **11.57:1** (Dark) vs `--surface`; **9.33:1** vs `--surface-subtle` Light ✅ |
| **`--text-muted`** | `text-text-muted` | `100 116 139` (`#64748B`) | `148 163 184` (`#94A3B8`) | **4.76:1** vs `--surface` / **4.55:1** vs `--background` (Light); **6.62:1** (Dark) ✅ *(Xem lưu ý bề mặt phụ bên dưới)* |
| **`--text-disabled`** | `text-text-disabled` | `148 163 184` (`#94A3B8`) | `100 116 139` (`#64748B`) | Chỉ dùng cho trạng thái `disabled`. |
| **`--border`** | `border-border` | `203 213 225` (`#CBD5E1`) | `41 54 74` (`#29364A`) | Đường viền `1px` sắc nét phân tách thẻ phẳng và bảng dữ liệu. |
| **`--border-strong`** | `border-border-strong` | `148 163 184` (`#94A3B8`) | `71 85 105` (`#475569`) | Đường viền khi hover hoặc ô nhập liệu đang tương tác. |
| **`--brand`** | `text-brand`, `border-brand` | `var(--brand-600)` (`#0A3EC9`) | `var(--brand-400)` (`#60A5FA`) | **8.25:1** (Light) / **6.70:1** (Dark vs `#111C2E`, **7.41:1** vs `#0B1220`) ✅ |
| **`--brand-subtle`** | `bg-brand-subtle` | `var(--brand-50)` (`#EFF6FF`) | `22 39 68` (`#162744`) | Nền nhẹ cho tab active, huy hiệu `accent` và cột hôm nay (**5.81:1** với `#60A5FA` ở Dark Mode). |
| **`--brand-action-bg`** | `bg-brand-action` | `var(--brand-600)` (`#0A3EC9`) | `var(--brand-500)` (`#1D4ED8`) | **8.25:1** (Light) / **6.70:1** (Dark) vs `--brand-on-action` (`#FFF`) ✅ |
| **`--brand-action-hover`** | `hover:bg-brand-action-hover` | `var(--brand-700)` (`#0832A8`) | `var(--brand-600)` (`#0A3EC9`) | **10.17:1** (Light) / **8.25:1** (Dark) vs `--brand-on-action` (`#FFF`) ✅ |
| **`--brand-on-action`** | `text-brand-on-action` | `255 255 255` (`#FFFFFF`) | `255 255 255` (`#FFFFFF`) | Chữ trắng trên nền nút chính `bg-brand-action`. |
| **`--brand-chart`** | `bg-brand-chart`, `text-brand-chart` | `var(--brand-500)` (`#1D4ED8`) | `var(--brand-400)` (`#60A5FA`) | Màu đơn sắc cho thanh tiến độ và toàn bộ biểu đồ thống kê. |
| **`--focus`** | `focus-visible:ring-focus` | `var(--brand-600)` (`#0A3EC9`) | `var(--brand-400)` (`#60A5FA`) | **7.87:1** (Light vs `#F8FAFC`, **8.25:1** vs `#FFFFFF`) / **6.70:1** (Dark vs `#111C2E`) >= 3.0:1 SC 1.4.11 ✅ |

> **Quy tắc tương phản trên `--surface-subtle` (Kiểm chứng qua axe-core)**: Ở Light Mode, `--text-muted` (`#64748B`) đạt chuẩn `>= 4.5:1` trên `--surface` (`#FFFFFF`, `4.76:1`) và `--background` (`#F8FAFC`, `4.55:1`), nhưng chỉ đạt **`4.34:1`** trên `--surface-subtle` (`#F1F5F9`). Do đó, mọi văn bản đặt trên nền `bg-surface-subtle` bắt buộc dùng **`text-text-secondary`** (`#334155`, đạt **`9.33:1`**) hoặc `text-text-primary`.

---

## 3. Semantic Status Tokens

Màu trạng thái ngữ nghĩa phục vụ thông báo tiến độ, cảnh báo còn ít buổi, trùng lịch và trạng thái hệ thống (khớp 1:1 với root `DESIGN.md`):

| Trạng thái | Text/Icon Token (`@theme inline`) | Surface Token (`tokens.css`) | Light RGB (`HEX`) | Dark RGB (`HEX`) |
| :--- | :--- | :--- | :--- | :--- |
| **Success / Live** | `--status-success` (`text-success`) | `--status-success-bg` (`bg-success-subtle`) | `4 120 87` (`#047857`, `5.48:1`) | `74 222 128` (`#4ADE80`) |
| **Warning** | `--status-warning` (`text-warning`) | `--status-warning-bg` (`bg-warning-subtle`) | `180 83 9` (`#B45309`, `5.02:1`) | `251 191 36` (`#FBBF24`) |
| **Danger** | `--status-danger` (`text-danger`) | `--status-danger-bg` (`bg-danger-subtle`) | `185 28 28` (`#B91C1C`, `6.47:1`) | `248 113 113` (`#F87171`) |
| **Info** | `--status-info` (`text-info`) | `--status-info-bg` (`bg-info-subtle`) | `29 78 216` (`#1D4ED8`, `6.70:1`) | `96 165 250` (`#60A5FA`, `6.70:1`) |

---

## 4. Typography Tokens

Khai báo tại `src/styles/tokens.css`, tải bất đồng bộ (non-render-blocking) trong `index.html` và đấu nối trực tiếp tại `src/styles/global.css`:

| Token (`tokens.css`) | Giá trị | Đấu nối tại `global.css` | Vai trò |
| :--- | :--- | :--- | :--- |
| **`--font-body`** | `'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `body { font-family: var(--font-body); }` | Văn bản chính, tên học phần tiếng Việt, tên giảng viên, ghi chú. Không thay bằng `Plus Jakarta Sans` / `Public Sans`. |
| **`--font-heading`** | `'Montserrat', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `h1, h2, h3, h4, .font-heading { font-family: var(--font-heading); }` | Tiêu đề trang, tiêu đề thẻ thống kê, tên thương hiệu. |
| **`--font-num`** | `'Montserrat', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` | `.font-num { font-family: var(--font-num); font-variant-numeric: tabular-nums; }` | Khung giờ (`07:00 - 09:30`), số tiết, ngày tháng, tỷ lệ `%`, đếm ngược. |
| **`--tdy-font-mono`** | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | `@theme inline { --font-mono: var(--tdy-font-mono); }` & `.font-mono` (`tabular-nums`) | Mã phiên bản (`v2026.x`), cột giờ thi, mã lớp/code và đoạn JSON. |

### Quy định Thang đo Cỡ chữ (vNext Typography Scale)
- **Nội dung chính & Nhãn điều khiển (`>= 12px` / `text-xs`, `text-sm`, `text-base`)**: Áp dụng cho toàn bộ tên môn học, tên giảng viên, phòng học, nút bấm, tab điều hướng và bảng dữ liệu.
- **Micro-badge / Caption / BottomNav (`11px` / `text-[11px]`)**: Ngưỡng cỡ chữ nhỏ nhất trong toàn ứng dụng, dành cho huy hiệu trạng thái (`Badge`), nhãn nội tuyến (`TypeBadge`), mã phiên bản và nhãn thanh điều hướng di động. Cấm sử dụng cỡ chữ nhỏ hơn `11px` (`text-[8px]`, `text-[9px]`, `text-[10px]`).

---

## 5. Functional Radius & Flat Elevation Tokens (`@theme inline`)

Định nghĩa nguồn tại `src/styles/tokens.css` với tiền tố `--tdy-radius-*` và `--tdy-shadow-*`, ánh xạ trong `@theme inline` tại `src/styles/global.css` để triệt tiêu hoàn toàn chu trình biến tự tham chiếu (`--x: var(--x)`):

| Nguồn Token (`tokens.css`) | Giá trị (Light / Dark) | Đấu nối `@theme inline` (`global.css`) | Utility Class | Mục đích sử dụng chuẩn |
| :--- | :---: | :--- | :--- | :--- |
| **`--tdy-radius-badge`** | `6px` | `--radius-badge: var(--tdy-radius-badge);` | `rounded-badge` | Huy hiệu (`Badge`), tag số lượng nhỏ. |
| **`--tdy-radius-control`** | `8px` | `--radius-control: var(--tdy-radius-control);` | `rounded-control` | Nút bấm (`Button`), ô tìm kiếm (`FilterBar`), nút chuyển tab. |
| **`--tdy-radius-container`** | `10px` | `--radius-container: var(--tdy-radius-container);` | `rounded-container` | Thẻ bề mặt chính (`Card`, `SessionCard`), bảng dữ liệu, khung accordion. |
| **`--tdy-radius-dialog`** | `12px` | `--radius-dialog: var(--tdy-radius-dialog);` | `rounded-dialog` | Hộp thoại (`ConfirmModal`, `ScheduleDiffModal`, modal cài đặt). |
| **`--tdy-shadow-card`** | `none` | `--shadow-card: var(--tdy-shadow-card);` | `shadow-card` | Thẻ phẳng hoàn toàn, phân tách bằng viền `1px border-border`. |
| **`--tdy-shadow-dropdown`** | `0 4px 12px rgba(15, 23, 42, 0.08)` / `0 4px 16px rgba(3, 10, 28, 0.45)` | `--shadow-dropdown: var(--tdy-shadow-dropdown);` | `shadow-dropdown` | Menu nổi và popover. |
| **`--tdy-shadow-modal`** | `0 20px 60px rgba(15, 23, 42, 0.16)` / `0 20px 60px rgba(3, 10, 28, 0.6)` | `--shadow-modal: var(--tdy-shadow-modal);` | `shadow-modal` | Hộp thoại modal (`ConfirmModal`, `ScheduleDiffModal`). |
