# TdyTime Interaction, Motion & Accessibility Guidelines (vNext)

Tài liệu này hợp nhất các quy chuẩn về **Trạng thái Tương tác Phẳng, Chuyển động (Motion) và Trợ năng (WCAG 2.2 Level AA & SC 1.4.11 Accessibility)** của **TdyTime (`Design System vNext — Minimal Academic Utility`)**.

---

## 1. Trạng thái Tương tác Phẳng (Flat Interaction States)

Mọi phần tử tương tác trong TdyTime cung cấp phản hồi thị giác rõ ràng thông qua sự thay đổi màu nền, đường viền `1px` và vòng tiêu điểm mà không lạm dụng đổ bóng hay phóng đại quá mức:

| Trạng thái | Quy chuẩn Kỹ thuật vNext | Ví dụ Class Tailwind |
| :--- | :--- | :--- |
| **Hover** | Đổi sắc độ nền nút chính (`hover:bg-brand-action-hover`), nền phụ (`hover:bg-surface-subtle`) hoặc làm đậm viền thẻ (`hover:border-border-strong`). | `hover:bg-brand-action-hover`, `hover:border-border-strong` |
| **Active / Selected** | Nền nhấn nhẹ `bg-brand-subtle` kết hợp chữ/icon `text-brand` và viền `border-brand`, kèm `touch-action: manipulation` triệt tiêu độ trễ chạm 300ms trên di động. | `bg-brand-subtle text-brand border-brand` |
| **Focus-Visible** | Hiển thị vòng sáng tiêu điểm `2px` (`focus-visible:ring-focus`) đạt chuẩn tương phản phi văn bản **WCAG 2.2 SC 1.4.11 (`>= 3.0:1`)** ở cả Light Mode (`#113377`, `11.55:1`) và Dark Mode (`#7A9CE0`, `6.81:1`). | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus` |
| **Disabled / Loading** | Giảm độ mờ xuống `50%`, khóa con trỏ chuột và hiển thị vòng xoay `animate-spin` nếu đang xử lý. | `disabled:opacity-50 disabled:cursor-not-allowed` |

---

## 2. Cơ chế Bảo vệ Thao tác Nhạy cảm (Safe Destructive Actions)

Tuyệt đối không sử dụng `window.alert` hay `window.confirm` của trình duyệt. Mọi thao tác xóa hoặc ghi đè dữ liệu tuân thủ một trong hai mô hình:

1. **Hộp thoại Xác nhận (`ConfirmModal.tsx`, `BackupRestoreCard.tsx`, `ScheduleDiffModal.tsx`)**:
   - Áp dụng khi xóa toàn bộ dữ liệu lịch (`DangerZoneCard`), ghi đè dữ liệu từ tệp sao lưu (`BackupRestoreCard`), hoặc xem trước thay đổi khi nạp lịch mới cùng học kỳ (`ScheduleDiffModal`).
   - Tự động chuyển tiêu điểm (focus) vào nút **Hủy (`cancelBtnRef`)** khi mở `ConfirmModal` để tránh bấm nhầm phím `Enter`.
2. **Xác nhận 2 bước tại chỗ (Inline 2-Step Confirmation)**:
   - Áp dụng cho nút **Xóa bộ nhớ đệm PWA (`Clear Cache`)** trong `SettingsView.tsx`, nút xóa lịch sử trong `WelcomeView.tsx`, và nút xóa ca thi trong `ExamView.tsx`.
   - Bấm lần 1 chuyển sang trạng thái xác nhận màu đỏ (`bg-red-600 hover:bg-red-700 text-white`); tự động hủy sau `4000ms` nếu không bấm lần 2.

---

## 3. Ngân sách Chuyển động & Hiệu ứng (Motion Budget)

Chuyển động trong TdyTime tuân thủ nguyên tắc **nhanh, có mục đích và không lặp vô hạn gây mất tập trung** (WCAG 2.2.2 Pause, Stop, Hide):

- **Micro-interactions (`150ms–200ms`)**: Chuyển màu nền và đường viền (`transition-colors duration-150`).
- **Mở Accordion / Modal (`150ms–200ms`)**: Sử dụng `animate-in fade-in duration-150` cho `ConfirmModal`, `ScheduleDiffModal` và `WeekAccordion`.
- **Chuyển đổi Giao diện Sáng/Tối (`200ms`)**: `transition: background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1)` trên `body`.
- **Tôn trọng `prefers-reduced-motion` (`src/styles/global.css`)**:
  - Khi hệ điều hành bật chế độ giảm chuyển động, toàn bộ `animation-duration` và `transition-duration` tự động hạ xuống `0.01ms !important`.

---

## 4. Chuẩn Trợ năng WCAG 2.2 Level AA & Điều hướng Bàn phím

### 4.1. Kiểm chứng Độ Tương phản Màu sắc & Vòng Tiêu điểm (Light & Dark Mode)
- **Hệ phân cấp văn bản trung tính (`--text-primary`, `--text-secondary`, `--text-muted`)**:
  - Tất cả 3 cấp văn bản đều đạt tương phản `>= 4.5:1` trên cả `--surface` và `--background` ở cả Light Mode (`19.12:1`, `7.58:1`, `4.76:1`) và Dark Mode (`16.51:1`, `11.57:1`, `6.62:1`).
- **Nút hành động chính (`--brand-action-bg` vs `--brand-on-action` — WCAG 2.2 SC 1.4.3 `>= 4.5:1`)**:
  - Light Mode: `#113377` vs `#FFFFFF` đạt **12.40:1** (hover `#0B2457` đạt **15.27:1**).
  - Dark Mode: `#2B529E` vs `#FFFFFF` đạt **7.50:1** (hover `#113377` đạt **12.40:1**).
- **Chữ & Icon Nhấn Thương hiệu (`--brand` vs `--surface` — Quy tắc An toàn Dark Mode)**:
  - Light Mode dùng `brand-600` (`#113377`, **12.40:1** vs `#FFFFFF`).
  - Dark Mode tự động chuyển `--brand` sang `brand-400` (`#7A9CE0`, **6.81:1** vs `#111C2E` và **8.09:1** vs `#0B1220`).
- **Danh mục 27 Ngoại lệ Màu Ngữ nghĩa Cố định (`SEMANTIC_COLOR_EXCEPTIONS`)**:
  - Mọi cặp màu cố định cho hành động cảnh báo/phá hủy hoặc thông báo nổi (`bg-amber-700 hover:bg-amber-800 text-white`, `bg-red-600 hover:bg-red-700 text-white`, `bg-slate-800/900 text-white`, `focus-visible:ring-red-500`, `focus-visible:ring-amber-700`) đều được đăng ký và kiểm chứng đối xứng 2 chiều trong `scripts/check-design-system.mjs`.

### 4.2. Mẫu Điều hướng Bàn phím WAI-ARIA
1. **Segmented Tabs (`StatisticsView.tsx` & `SettingsView.tsx`)**:
   - Container có `role="tablist"`; từng tab có `role="tab"`, `aria-selected`, `aria-controls` và `tabIndex={isActive ? 0 : -1}`, hỗ trợ phím `ArrowLeft`, `ArrowRight`, `Home`, `End`.
   - Công tắc **Giao diện hiển thị (Sáng / Tối)** trong `SettingsView.tsx` sử dụng `role="group"` kèm 2 nút `aria-pressed={!darkMode}` / `aria-pressed={darkMode}` để tách biệt ngữ nghĩa với thanh điều hướng 3 tab.
2. **Hộp thoại (`ConfirmModal.tsx` & `ScheduleDiffModal.tsx`)**:
   - Có `role="alertdialog"` / `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, hỗ trợ đóng bằng phím `Escape` và bẫy tiêu điểm bàn phím.
3. **Thẻ Tương tác & Bảng có Sắp xếp (`WelcomeView.tsx` HistoryCard & `GroupProgressCard.tsx`)**:
   - Mọi thẻ `<div>` tương tác có `role="button"`, `tabIndex={0}` và xử lý phím `Enter` / `Space`.
   - Các cột tiêu đề bảng `GroupProgressCard` trang bị `aria-sort="ascending" | "descending" | "none"` chuẩn WAI-ARIA.
