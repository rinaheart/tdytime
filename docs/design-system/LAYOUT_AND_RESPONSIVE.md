# TdyTime Layout & Responsive Guidelines (Cobalt Contrast v2.0.0)

Tài liệu này hợp nhất các quy chuẩn về **Bố cục Phẳng (Flat Layout), Khoảng cách (Spacing) và Chiến lược Đáp ứng theo Tác vụ (Task-Driven Responsive Design)** của **TdyTime (`Design System vNext — Cobalt Contrast v2.0.0 · Minimal Academic Utility`)**.

---

## 1. Cấu trúc Khung Ứng dụng Phẳng (Application Shell — `AppLayout.tsx`)

TdyTime sử dụng cấu trúc khung phẳng tách lớp rõ ràng giữa nền canvas (`bg-background`: `#F8FAFC` Light / `#0B1220` Dark) và các bề mặt điều hướng (`bg-surface`: `#FFFFFF` Light / `#111C2E` Dark) qua đường kẻ `1px border-border` (`#CBD5E1` Light / `#29364A` Dark), không dùng bóng đổ trang trí:

| Thành phần | Mobile (`< 768px`) | Desktop (`md: >= 768px`) |
| :--- | :--- | :--- |
| **Top Header** | `fixed top-0 h-12 z-40 bg-surface border-b border-border` — Hiển thị nút thương hiệu gồm icon logo nhỏ Royal Cobalt `#0A3EC9` trước tên `TdyTime` (chạm để chuyển nhanh về `TodayView` `/today`, không reload trang), cùng 3 nút toàn cục: Ngôn ngữ (`Globe`), Sáng/Tối (`Sun`/`Moon`) và Nạp lịch (`Upload`). Không có `ThemePicker`. | `fixed top-0 h-14 z-40 bg-surface border-b border-border` — Tích hợp nút đóng/mở Sidebar và thông tin giảng viên/học kỳ hiện tại. |
| **Desktop Sidebar** | Ẩn hoàn toàn (`hidden md:flex`). | Cố định bên trái (`w-56` hoặc thu gọn `w-16`), nền `bg-surface border-r border-border`, mục đang chọn nhấn bằng `bg-brand-subtle text-brand font-semibold`, mã phiên bản dùng `.font-mono text-[11px]`. |
| **Main Viewport** | `bg-background px-3 pt-[60px] pb-24` (Tối ưu cho độ rộng `360px`, chừa khoảng trống an toàn cho BottomNav). | `bg-background px-6 lg:px-8 pt-[76px] pb-10`. |
| **Mobile BottomNav** | `fixed bottom-0 h-16 z-40 bg-surface border-t border-border pb-safe` — Thanh **5 tab điều hướng chính** (`Hôm nay`, `Tuần`, `Học kỳ`, `Thống kê`, `Cài đặt`) vùng chạm `>= 44×44px`, mục active dùng `text-brand` (`#0A3EC9` Light / `#60A5FA` Dark) + vạch chỉ báo `2px` phía trên (`top-0 h-0.5 bg-brand`). Trên tuyến phụ `/exam`, không có tab nào ở BottomNav được tô sáng. | Ẩn hoàn toàn (`md:hidden`). |

---

## 2. Thích ứng theo Tác vụ & Chuẩn Mobile `360px` (Responsive by Task)

Nguyên tắc đáp ứng của TdyTime chuyển đổi mô hình trình bày theo ngữ cảnh sử dụng thực tế trên từng thiết bị và đảm bảo **không tràn ngang ngoài ý muốn (`scrollWidth <= innerWidth`) ở độ rộng `360px`**:

### 2.1. Lịch Hôm nay & Tên Học phần Dài (`TodayView.tsx` & `SessionCard.tsx`)
- Tên học phần dài trên màn hình di động `360px` sử dụng `line-clamp-2` kết hợp tên viết tắt tùy chỉnh (khi bật chế độ viết tắt) và thuộc tính `title={session.courseName}` để xem đầy đủ.
- Thẻ `NextTeachingSection` sử dụng khung phẳng `1px border-border` kèm vạch nhấn trái `3px` màu `brand` (`border-l-[3px] border-l-brand`), giúp nhận diện tức thì mà không làm dày khung thẻ.

### 2.2. Lịch Tuần & Học Kỳ (`WeekTableLayout` ↔ `WeekCardLayout`)
- **Tác vụ Desktop (`WeekTableLayout.tsx`)**:
  - Bảng ma trận 7 cột (Thứ Hai → Chủ Nhật) × 3 hàng ca học với nhãn chữ trung tính rõ ràng (`Sáng`, `Chiều`, `Tối` — cỡ chữ `>= 11px`, bỏ hoàn toàn các nút tròn gradient màu ca `S`/`C`/`T` và chữ `text-[8px]`).
  - Cột ngày hôm nay được đánh dấu bằng tiêu đề `bg-brand-action text-brand-on-action` và nền cột `bg-brand-subtle/30`.
- **Tác vụ Mobile (`WeekCardLayout.tsx`)**:
  - Tự động chuyển sang danh sách thẻ xếp dọc theo từng ngày có lịch, phân nhóm ca học bằng tiêu đề chữ trung tính `text-text-secondary`, giúp đọc trọn vẹn trên màn hình `360px` bằng một tay.

### 2.3. Thống kê & Biểu đồ Đơn sắc (`StatisticsView.tsx`)
- **StatsHeader**: Lưới 4 thẻ KPI phẳng (`grid-cols-2 lg:grid-cols-4`), số liệu tĩnh hiển thị bằng mực chính `text-text-primary font-num`.
- **GroupProgressCard & CoTeachersTable**: Bảo toàn bảng có sắp xếp (`Lớp / Nhóm`, `Tiến độ`, `Trạng thái`, `Tuần kết thúc`) với chữ trạng thái ngữ nghĩa phẳng và nhãn nội tuyến `· TH`, bọc trong vùng `overflow-x-auto` cục bộ để không đẩy tràn trang trên `360px`.
- **HeatmapChart & TeachingStructureCard**: Sử dụng thang cường độ đơn sắc `surface-subtle` ⟶ `--brand-chart` (`#1D4ED8` / `#0A3EC9` trên Light và `#60A5FA` trên Dark), hỗ trợ cuộn ngang cục bộ có thanh cuộn mảnh `.scrollbar-mobile-visible` trên màn hình hẹp.

### 2.4. Cài đặt & So sánh Lịch (`SettingsView.tsx` & `ScheduleDiffModal.tsx`)
- **SettingsView**: Tiêu đề tối giản (`Cài đặt` / `Settings`, bỏ dòng phụ đề), tổ chức thành 3 tab phân đoạn (`Dữ liệu & PWA`, `Môn học`, `Thông tin`); lược bỏ các thao tác đã có sẵn trên Header (Ngôn ngữ, Sáng/Tối, Tải tệp lịch) để tập trung vào Sao lưu/Khôi phục, PWA Cache, Tùy chỉnh học phần và Thông tin.
- **ScheduleDiffModal**: Hiển thị dạng Bottom Sheet (`rounded-t-dialog`) trên mobile và hộp thoại căn giữa (`sm:rounded-dialog`) trên desktop, gộp số lượng thay đổi vào một hàng nút lọc không cuộn và trình bày từng buổi thay đổi trên 2 dòng mật độ cao dễ quét.

---

## 3. Hệ thống Khoảng cách, Z-Index & Safe Area

### 3.1. Thang Khoảng cách Chuẩn (4px/8px Grid)
- **Khoảng cách trong thẻ (`Card` padding)**: `p-4 md:p-5` (`16px` trên mobile, `20px` trên desktop).
- **Khoảng cách giữa các thẻ trong danh sách**: `gap-3` (`12px`) hoặc `gap-4` (`16px`).
- **Khoảng cách giữa các khối section**: `space-y-4 md:space-y-6`.

### 3.2. Phân tầng Độ cao (Z-Index Scale)
- `z-10` – `z-20`: Ô ngày hôm nay và cột cố định bên trái (`sticky left-0`) của bảng lịch tuần.
- `z-40`: Thanh Header cố định phía trên, Sidebar và thanh Bottom Navigation cố định phía dưới (`AppLayout`).
- `z-[100]` – `z-[130]`: Thông báo `Toast`, banner cập nhật PWA, hộp thoại `ConfirmModal` và `ScheduleDiffModal`.

### 3.3. Tiện ích Vùng An toàn PWA & Đồng bộ Status Bar
- `.pt-safe`, `.pb-safe`, `.mt-safe`, `.mb-safe`: Bù trừ phần khuyết màn hình và thanh Home Indicator trên thiết bị di động.
- `meta[name="theme-color"]` tự động đồng bộ `#FFFFFF` (Light Mode) và `#111C2E` (Dark Mode) khớp chính xác với nền Header `bg-surface`.
