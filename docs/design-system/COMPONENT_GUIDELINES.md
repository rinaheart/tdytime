# TdyTime Component Guidelines & DO / DON'T Reference (Cobalt Contrast v2.0.0)

Tài liệu này quy định đặc tả kỹ thuật chuẩn xác theo mã nguồn hiện hành cho toàn bộ các component trong `src/ui/primitives/`, `src/ui/composites/` và `src/views/shared/`, kèm bảng đối chiếu thực hành Đúng (`DO`) / Sai (`DON'T`).

---

## 1. Bảng Quyết định Phân cấp Component (Canonical Hierarchy)

| Component | Đường dẫn | Quy chuẩn triển khai thực tế (Cobalt Contrast v2.0.0) |
| :--- | :--- | :--- |
| **`Button`** | `src/ui/primitives/Button.tsx` | 4 variants (`primary`, `secondary`, `ghost`, `danger`), 3 sizes (`sm`: `32px`, `md`: `38px`, `lg`: `44px`), bo góc `rounded-control` (`8px`), vòng focus `focus-visible:ring-focus`, phẳng không bóng đổ. |
| **`Card`** | `src/ui/primitives/Card.tsx` | **1 kiểu surface phẳng duy nhất**: `bg-surface border border-border rounded-container` (`10px`, viền `1px #CBD5E1` Light / `#29364A` Dark, không `shadow-card`), hỗ trợ `padding` (`none`/`sm`/`md`/`lg`), `interactive` (`hover:border-border-strong`), `title`, `description`, `headerAction`. |
| **`Badge`** | `src/ui/primitives/Badge.tsx` | 8 variants ngữ nghĩa (`live`, `pending`, `completed`, `accent`, `warning`, `danger`, `info`, `default`), bo góc `rounded-badge` (`6px`), sàn cỡ chữ `>= 11px` (`text-[11px]` cho size `sm`, không dùng `text-[10px]`), chấm tròn phẳng `bg-current` điều khiển qua `showDot ?? dot`. |
| **`TypeBadge`** | `src/ui/composites/TypeBadge.tsx` | Ẩn nhãn `LT` ở chế độ mặc định (`showLT={false}`); hiển thị nhãn chữ mảnh không khung `· TH` (`text-[11px] font-medium text-text-secondary`) cho học phần Thực hành. |
| **`FilterBar`** | `src/ui/composites/FilterBar.tsx` | Thanh tìm kiếm và lọc học phần/giảng viên phẳng (`bg-surface border border-border rounded-container`), ô nhập `rounded-control`, vòng focus `focus-visible:ring-focus`. |
| **`Skeleton`** | `src/ui/primitives/Skeleton.tsx` | Khung xương tải dữ liệu phẳng `bg-surface-muted animate-pulse` và `SessionCardSkeleton` (`bg-surface border border-border rounded-container`). |
| **`ConfirmModal`** | `src/ui/primitives/ConfirmModal.tsx` | Hộp thoại xác nhận dùng React Portal, `role="alertdialog"`, bẫy tiêu điểm (focus trap), khung `bg-surface border border-border rounded-dialog shadow-modal` (`12px`), các nút bấm `rounded-control` (`8px`). |
| **`ScheduleDiffModal`** | `src/ui/composites/ScheduleDiffModal.tsx` | Hộp thoại đối chiếu thay đổi lịch giảng trước và sau khi lưu (`rounded-t-dialog sm:rounded-dialog shadow-modal`), thanh lọc gộp không cuộn và dòng so sánh 2 hàng mật độ cao. |
| **`SessionCard`** | `src/views/shared/SessionCard.tsx` | Component hiển thị buổi học dùng chung cho `TodayView`, `WeeklyView`, `SemesterView` (`TodayCard` & `WeeklyCard`), hoàn toàn phi trạng thái (`React.memo`). |

---

## 2. Đặc tả Kỹ thuật Chi tiết

### 2.1. `Button` (`src/ui/primitives/Button.tsx`)

- **Variants**:
  - `primary`: `bg-brand-action hover:bg-brand-action-hover text-brand-on-action border border-transparent` (`#0A3EC9` Light / `#1D4ED8` Dark, đạt tương phản WCAG 2.2 AA `8.25:1` / `6.70:1`; hover `#0832A8` `10.17:1` / `#0A3EC9` `8.25:1`).
  - `secondary`: `bg-surface hover:bg-surface-subtle text-text-primary border border-border`.
  - `ghost`: `bg-transparent hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-transparent`.
  - `danger`: `bg-danger-subtle hover:opacity-90 text-danger border border-[color:var(--status-danger-border)]`.
- **Sizes**:
  - `sm`: `min-h-[32px] min-w-[32px] px-3 py-1 text-xs gap-1.5`
  - `md`: `min-h-[38px] min-w-[38px] px-4 py-2 text-sm gap-2` (Mặc định)
  - `lg`: `min-h-[44px] min-w-[44px] px-5 py-2.5 text-sm gap-2`
- **Focus Ring**: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus` (`#0A3EC9` Light `8.25:1` / `#60A5FA` Dark `6.70:1`, đạt `>= 3.0:1` WCAG 2.2 SC 1.4.11).

---

### 2.2. `Card` (`src/ui/primitives/Card.tsx`)

- **Đặc tả Surface Phẳng**:
  - Lớp cơ sở: `bg-surface border border-border rounded-container transition-colors duration-150`.
  - Không áp dụng `shadow-card` hay hiệu ứng nâng độ cao khi hover.
  - Khi `interactive={true}`: Bổ sung `hover:border-border-strong hover:bg-surface-subtle/50 cursor-pointer`.

---

### 2.3. `Badge` (`src/ui/primitives/Badge.tsx`) & `TypeBadge` (`src/ui/composites/TypeBadge.tsx`)

- **8 Variants chuẩn của `Badge`** (đã loại bỏ các variant màu ca học `morning`/`afternoon`/`evening` và `theory`/`practice`):
  - `live`: `bg-success-subtle text-success border border-[color:var(--status-success-border)]` (có chấm tròn mặc định).
  - `pending` / `default`: `bg-surface-subtle text-text-secondary border border-border`.
  - `completed`: `bg-surface-subtle text-text-muted border border-border`.
  - `accent`: `bg-brand-subtle text-brand border border-brand/20`.
  - `warning`: `bg-warning-subtle text-warning border border-[color:var(--status-warning-border)]` (có chấm tròn mặc định).
  - `danger`: `bg-danger-subtle text-danger border border-[color:var(--status-danger-border)]` (có chấm tròn mặc định).
  - `info`: `bg-info-subtle text-info border border-[color:var(--status-info-border)]`.
- **Quy tắc chấm tròn phẳng (`showDot` / `dot`) & Sàn cỡ chữ `11px`**:
  - Công thức: `const hasDot = showDot ?? dot ?? DEFAULT_DOT_VARIANTS.has(variant);`
  - Chấm tròn sử dụng `h-1.5 w-1.5 rounded-full bg-current` phẳng tuyệt đối, không dùng `linear-gradient`.
  - Size `sm` sử dụng `text-[11px]` (không dùng `text-[10px]`).
- **Sự tiết chế của `TypeBadge`**:
  - Mặc định `LT` trả về `null` (trừ khi truyền `showLT={true}`).
  - `TH` hiển thị dạng văn bản nội tuyến mảnh không khung cỡ `11px`: `<span className="inline-flex items-center text-[11px] font-medium text-text-secondary">· TH</span>`.

---

### 2.4. `SessionCard` (`src/views/shared/SessionCard.tsx`)

- **Kiến trúc Pure Stateless (`React.memo`)**:
  - `TodayCard`: Bề mặt phẳng `bg-surface border border-border rounded-container`; trạng thái `LIVE` nhấn bằng viền `border-brand border-l-[3px] border-l-brand`; tên học phần dùng `line-clamp-2` kèm `title={session.courseName}` để hiển thị trọn vẹn trên mobile `360px`; cụm badge góc phải giữ nguyên thứ tự `[Buổi cuối / Còn X buổi]` + `[Live]` và nhãn nội tuyến `· TH`.
  - `WeeklyCard`: Ô lịch tuần gọn gàng với khung giờ `.font-num text-[11px]`, tên học phần `text-xs font-semibold line-clamp-2` + `title={session.courseName}`, phòng học và nhãn `· TH`.

---

## 3. Cẩm nang Thực hành Đúng / Sai (DO & DON'T)

### 3.1. Màu Thương hiệu & Tương phản Dark Mode

- **✅ DO**: Sử dụng `bg-brand-action hover:bg-brand-action-hover text-brand-on-action` cho nút chính và `text-brand` cho chữ/icon nhấn (tự động chuyển từ `#0A3EC9` sang `#60A5FA` trên Dark Mode).
  ```tsx
  <button className="bg-brand-action hover:bg-brand-action-hover text-brand-on-action rounded-control px-4 py-2">
    Hiện tại
  </button>
  ```
- **❌ DON'T**: Tuyệt đối không dùng cứng `#0A3EC9` (`text-brand-600`) cho chữ hoặc icon trên nền tối `#0B1220` / `#111C2E`, không giữ lại mã màu cũ `#113377`, và không dùng lại các class legacy `accent-*`.

### 3.2. Bề mặt Phẳng & Không Màu Ca Học

- **✅ DO**: Phân tách các thẻ và nhóm buổi học (`Sáng`, `Chiều`, `Tối`) bằng chữ trung tính `text-text-secondary`, đường kẻ `1px border-border` (`#CBD5E1` Light / `#29364A` Dark) và nền `bg-surface` / `bg-surface-subtle`.
- **❌ DON'T**: Không tô màu nền thẻ hoặc chấm tròn gradient theo ca Sáng (`Cyan`), Chiều (`Orange`), Tối (`Indigo`), và không dùng gradient nền trang trí trên banner hay thẻ thống kê.
