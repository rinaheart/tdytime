# TdyTime Design System vNext — Screen Specifications

> **Version:** vNext — Minimal Academic Utility (Completed Phase 1–5 Implementation)
> **Brand Identity:** TdyTime Sapphire Ink (`#113377` Light / `#2B529E` Action & Chart / `#7A9CE0` Dark Emphasis & Focus)
> **Appearance Modes:** Light Mode (Explicit Default) & Dark Mode (`.dark`)

---

## 1. App Shell (`src/app/layout/AppLayout.tsx`)
- **Canvas & Surfaces:** Nền trang `bg-background` (`#F8FAFC` Light / `#0B1220` Dark); Header, Desktop Sidebar và Mobile Bottom Navigation đặt trên bề mặt phẳng `bg-surface` (`#FFFFFF` Light / `#111C2E` Dark) phân tách bằng viền mảnh `1px solid var(--border)` (`border-border`), không sử dụng `shadow-sm` hay bóng đổ nổi.
- **Header:** Hiển thị thương hiệu TdyTime (`#113377`), thông tin giảng viên/học kỳ hiện tại, nút chuyển ngôn ngữ (`VI`/`EN`) và nút chuyển chế độ Sáng/Tối (`Sun`/`Moon`). Không có `ThemePicker`.
- **Desktop Sidebar (`md: >= 768px`):** Chiều rộng `w-56` (hoặc thu gọn `w-16`), trạng thái active phẳng `bg-brand-subtle text-brand font-semibold`.
- **Mobile Bottom Navigation (`< 768px`):** Thanh điều hướng đáy cố định với vùng chạm `>= 44×44px`, hỗ trợ `pb-safe`, mục active tô màu `text-brand` (`#113377` Light / `#7A9CE0` Dark) kèm thanh chỉ báo `w-5 h-0.5 bg-brand`.

---

## 2. Today View (`src/views/today/*` & `src/views/shared/SessionCard.tsx`)
- **TodayHeader:** Bề mặt phẳng `bg-surface border border-border rounded-container`, hiển thị lời chào, ngày hiện tại và số tiết/buổi học bằng `.font-num`.
- **SessionList & SessionCard (`TodayCard`):** Thẻ phẳng `bg-surface border border-border rounded-container` (`10px`), không tô màu nền theo ca Sáng/Chiều/Tối. Trạng thái `LIVE` nhấn bằng `border-brand border-l-[3px] border-l-brand`.
- **NextTeachingSection:** Khung phẳng `1px border-border` kèm vạch nhấn trái `3px` màu `brand` (`border-l-[3px] border-l-brand`). Tiêu đề nhóm dùng chữ trung tính `text-text-secondary` với icon nhỏ phía trước tô màu `text-brand`.
- **Academic Restraint:** Ẩn nhãn `LT` mặc định; hiển thị buổi Thực hành bằng nhãn nội tuyến mảnh không khung `· TH`. Tên học phần dài áp dụng `line-clamp-2`, hỗ trợ tên viết tắt và `title={session.courseName}` trên màn hình di động `360px`.

---

## 3. Weekly View (`src/views/weekly/*` & `src/views/shared/WeekTableLayout.tsx`, `WeekCardLayout.tsx`)
- **WeekNavigation:** Thanh điều hướng tuần phẳng `bg-surface border border-border rounded-container`, nút tuần hiện tại dùng `bg-brand-action text-brand-on-action`, bộ chuyển đổi chế độ xem `Dọc` / `Ngang` và tên viết tắt dùng `bg-brand-subtle text-brand border-brand`.
- **WeekTableLayout (Desktop Matrix):** Lưới 7 ngày phẳng với đường kẻ `1px border-border`, cột ca học bên trái hiển thị nhãn chữ trung tính rõ ràng (`Sáng`, `Chiều`, `Tối` — cỡ chữ `>= 11px`, loại bỏ hoàn toàn nút tròn gradient `S`/`C`/`T` và cỡ chữ `text-[8px]`). Cột ngày hôm nay nhấn bằng tiêu đề `bg-brand-action text-brand-on-action`.
- **WeekCardLayout (Mobile Vertical List):** Danh sách thẻ xếp dọc theo từng ngày có lịch, tiêu đề ngày hôm nay dùng `bg-brand-action text-brand-on-action`, không tràn ngang ở độ rộng `360px`.

---

## 4. Semester Overview (`src/views/semester/*`)
- **SemesterView & WeekAccordion:** Danh sách tuần dạng accordion phẳng (`bg-surface border border-border rounded-container`), tuần hiện tại đánh dấu bằng viền `border-brand` và huy hiệu `Badge variant="accent"`, hỗ trợ bộ lọc tìm kiếm `FilterBar` và nhảy nhanh tới tuần hiện tại.

---

## 5. Statistics & Analytics (`src/views/statistics/*`)
- **StatsHeader:** Lưới 4 chỉ số KPI tĩnh hiển thị bằng mực trung tính `text-text-primary font-num` trên thẻ phẳng `bg-surface border border-border rounded-container`.
- **ProgressCard:** Thẻ tiến độ học kỳ phẳng `1px border-border` (không `border-2`, không `shadow-lg`) với thanh tiến độ đơn sắc `bg-brand-chart` (`#2B529E` Light / `#7A9CE0` Dark).
- **GroupProgressCard:** Bảng 4 cột có sắp xếp (`Lớp / Nhóm`, `Tiến độ`, `Trạng thái`, `Tuần kết thúc`) giữ nguyên 100% công thức tính toán, hiển thị trạng thái bằng văn bản ngữ nghĩa phẳng (`text-success`, `text-brand`, `text-text-muted`) và nhãn nội tuyến `· TH`.
- **TeachingStructureCard & HeatmapChart:** Trực quan hóa dữ liệu đơn sắc dùng `bg-brand-chart` kết hợp thang sắc độ trung tính/brand (`bg-surface-subtle` ⟶ `bg-brand-100/300/500/600` trên Light và `brand-400` trên Dark), loại bỏ hoàn toàn màu ca học S/C/T cũ.
- **Exam Banner:** Thẻ điều hướng sang Lịch coi thi ở cuối trang sử dụng bề mặt phẳng `bg-surface border border-border rounded-container hover:border-border-strong` (không dùng gradient nền).

---

## 6. Examination Schedule (`src/views/exam/ExamView.tsx`)
- **ExamView:** Hỗ trợ cả chế độ Thẻ và Bảng danh sách ca coi thi theo thứ tự thời gian, hiển thị ngày/giờ/thời lượng bằng `.font-num`, huy hiệu trạng thái ngữ nghĩa (`live`, `warning`, `completed`) và nút xóa xác nhận 2 bước an toàn.

---

## 7. Settings, Onboarding & Schedule Diff (`src/views/settings/*`, `src/views/welcome/*`, `src/ui/composites/ScheduleDiffModal.tsx`)
- **SettingsView:** Tổ chức thành 3 tab (`Dữ liệu & PWA`, `Học phần & Quy tắc`, `Thông tin`). Tích hợp công tắc **Giao diện hiển thị (Sáng / Tối)** 2 trạng thái (`role="group"`, không có bộ chọn màu).
- **PeriodStandardsCard:** Hiển thị khung giờ chuẩn của 3 ca học (`Sáng`, `Chiều`, `Tối`) bằng bề mặt phẳng `bg-surface-subtle border border-border rounded-control` và chấm tròn nhỏ `bg-brand`, không dùng màu ca học `blue`/`sky`/`indigo` cũ.
- **WelcomeView & MobileQuickImportCard:** Màn hình khởi đầu phẳng với logo SVG `#113377`, vùng kéo thả tệp `border-dashed`, nút chính `bg-brand-action text-brand-on-action`, hướng dẫn Bookmarklet 1 chạm & iOS Shortcuts, và danh sách lịch sử tải lịch gần đây.
- **ScheduleDiffModal:** Hộp thoại xem trước và xem lại thay đổi lịch giảng (`rounded-t-dialog sm:rounded-dialog shadow-modal`), thanh lọc gộp không cuộn và dòng so sánh 2 hàng sử dụng màu ngữ nghĩa `text-warning` (Đổi), `text-success` (Thêm), `text-danger` (Hủy).
- **BackupRestoreCard:** Xuất và khôi phục toàn bộ dữ liệu JSON kèm hộp thoại xem trước tóm tắt, tự động bỏ qua an toàn trường `preferences.accentTheme` trong các tệp sao lưu thế hệ cũ.
