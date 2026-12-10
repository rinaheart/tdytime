# TdyTime Design DNA — Minimal Academic Utility (vNext)

Tài liệu này định nghĩa bản sắc thiết kế cốt lõi (**Design DNA**) và các nguyên tắc thiết kế thị giác của **TdyTime (`Design System vNext — Minimal Academic Utility`)**, được thực thi nhất quán trong toàn bộ codebase.

---

## 1. Nguyên tắc Nền tảng của Hệ thống Thiết kế

> **Foundational Rule**: *Design System phải phản ánh chính xác sản phẩm đang vận hành, không phải một hình mẫu lý tưởng được mô tả trong tài liệu. Không duy trì token, component, pattern hoặc quy tắc nếu chúng không có giá trị sử dụng thực tế. Mọi quy chuẩn bắt buộc phải có bằng chứng triển khai hoặc cơ chế kiểm chứng tương ứng.*

---

## 2. Định danh Bản sắc: Minimal Academic Utility

TdyTime là ứng dụng tiện ích học thuật chuyên biệt phục vụ giảng viên và sinh viên theo dõi lịch giảng dạy, lịch coi thi và thống kê tiến độ học kỳ. Bản sắc thiết kế **Minimal Academic Utility** được định hình bởi 8 đặc trưng cốt lõi:

1. **Information-first (Thông tin học thuật là trung tâm)**:
   - Mọi màn hình ưu tiên hiển thị trực diện chuỗi thông tin nghiệp vụ quan trọng nhất: *Tiết học / Khung giờ → Phòng học → Tên học phần → Lớp / Nhóm → Giảng viên*.
2. **Single Brand Identity — TdyTime Sapphire Ink (`#113377`)**:
   - Thay thế hệ thống 7 bảng màu chủ đề cũ bằng một bản sắc học thuật duy nhất, điềm tĩnh và có độ nhận diện cao: **Sapphire Ink `#113377`** (`brand-600` cho nút chính và trạng thái active trên nền sáng; `brand-500: #2B529E` cho thanh tiến độ, biểu đồ và nút chính trên nền tối; `brand-400: #7A9CE0` cho chữ/icon nhấn và vòng focus trên nền tối).
3. **Two Appearance Modes Only (Light Default & Dark)**:
   - Chỉ vận hành 2 chế độ hiển thị chuẩn mực: **Light Mode** (`background: #F8FAFC`, `surface: #FFFFFF` — mặc định tường minh kể cả sau khi xóa dữ liệu) và **Dark Mode** (`background: #0B1220`, `surface: #111C2E`).
4. **Flat-first & Hairline-structured Surfaces (Bề mặt phẳng phân tách bằng viền mảnh `1px`)**:
   - Mọi thẻ nội dung (`Card`, `SessionCard`, `ProgressCard`, `StatsHeader`), thanh Header, Sidebar và Bottom Navigation đều sử dụng bề mặt phẳng `bg-surface` kết hợp đường viền mảnh `1px solid var(--border)` (`--tdy-shadow-card: none`). Chỉ sử dụng bóng đổ có kiểm soát cho menu thả xuống (`shadow-dropdown`) và hộp thoại modal (`shadow-modal`).
5. **Academic Restraint (Sự tiết chế học thuật — Không màu mè ca học)**:
   - Loại bỏ hoàn toàn hệ màu phân biệt ca Sáng / Chiều / Tối (`Cyan` / `Orange` / `Indigo`) và các nút tròn gradient `S`/`C`/`T`.
   - Ẩn nhãn `LT` (Lý thuyết) ở chế độ hiển thị mặc định để giảm nhiễu thị giác; chỉ hiển thị nhãn chữ mảnh không khung `· TH` cho các buổi Thực hành (60 phút/tiết).
   - Hỗ trợ `line-clamp-2` + tên viết tắt tùy chỉnh + `title` tooltip cho tên học phần dài trên màn hình di động hẹp `360px`.
6. **Clear Typographic Hierarchy & Tabular Numerals (Phân cấp chữ & Số thẳng cột)**:
   - Kết hợp `Be Vietnam Pro` (`--font-body`) cho văn bản tiếng Việt và `Montserrat` (`--font-heading`, `--font-num` kèm `tabular-nums`) cho tiêu đề và toàn bộ dữ liệu số, khung giờ, đếm ngược, bảng tiến độ.
7. **Monochrome Data Visualization (Trực quan hóa dữ liệu đơn sắc sạch)**:
   - Các chỉ số KPI tĩnh (`StatsHeader`) sử dụng mực trung tính `text-text-primary`.
   - Thanh tiến độ (`ProgressCard`), biểu đồ cột/đường (`WeeklyTrendChart`, `DailyBarChart`), cấu trúc giảng dạy (`TeachingStructureCard`) và biểu đồ nhiệt (`HeatmapChart`) sử dụng thang đơn sắc `--brand-chart` kết hợp sắc độ trung tính, không dùng cầu vồng đa sắc.
8. **Responsive by Task (Thích ứng theo tác vụ thiết bị)**:
   - Trên Desktop dùng bảng ma trận 7 ngày (`WeekTableLayout`) với phân nhóm chữ trung tính (`Sáng`, `Chiều`, `Tối`); trên Mobile chuyển sang danh sách thẻ dọc theo ngày (`WeekCardLayout`) để cuộn đọc nhanh bằng một tay.

---

## 3. Phân tách Nguyên tắc Thiết kế Thị giác & Kiến trúc Kỹ thuật

### 3.1. Nguyên tắc Thiết kế Thị giác & UX (Thuộc Design System vNext)

| Nguyên tắc | Cấp độ | Quy định & Phạm vi áp dụng |
| :--- | :---: | :--- |
| **1. WCAG 2.2 AA & Dark Mode Brand Safety** | **Mandatory** | Nút hành động chính dùng `bg-brand-action text-brand-on-action` (`12.40:1` Light / `7.50:1` Dark). Trên Dark Mode, chữ và icon nhấn bắt buộc dùng token `text-brand` (`#7A9CE0`, `6.81:1` trên `#111C2E`), tuyệt đối không dùng `#113377` trực tiếp trên nền tối. |
| **2. Flat-First 1px Hairline Hierarchy** | **Mandatory** | Thẻ nội dung và thanh điều hướng dùng `bg-surface border border-border` với `--tdy-shadow-card: none`. Trạng thái `LIVE` hoặc `NextTeachingSection` nhấn bằng đường viền `border-brand` hoặc vạch trái `3px` (`border-l-[3px] border-l-brand`), không dùng `border-2` hay gradient nền. |
| **3. Tabular Numerals & >= 11px Micro-Label Floor** | **Mandatory** | Toàn bộ thời gian, số tiết, đếm ngược và bảng số liệu phải gắn `.font-num` (`tabular-nums`). Cỡ chữ nhỏ nhất trong toàn ứng dụng là `11px` (`text-[11px]` cho micro-badge/caption); cấm dùng `text-[8px]`, `text-[9px]`, `text-[10px]`. |
| **4. Safe Destructive Actions** | **Mandatory** | Các thao tác xóa lịch, đặt lại cài đặt hoặc xóa bộ nhớ đệm PWA bắt buộc đi qua bước xác nhận rõ ràng (`ConfirmModal` hoặc nút xác nhận 2 bước có bộ đếm tự hủy 4 giây). |
| **5. Mobile 360px Scannability & 44px Touch Targets** | **Mandatory** | Mọi màn hình phải hiển thị gọn gàng ở độ rộng `360px` không tràn ngang; các nút điều khiển chính trên di động đảm bảo vùng chạm tối thiểu `44×44px` và `touch-action: manipulation`. |

### 3.2. Nguyên tắc Sản phẩm & Kiến trúc Kỹ thuật (Tham chiếu `ARCHITECTURE.md`)

Các nguyên tắc kỹ thuật được bảo toàn 100% và quản lý trong [`ARCHITECTURE.md`](../../ARCHITECTURE.md):
- **Native IndexedDB (`TdyTimeDB` tại `src/core/utils/idb.ts`)**: Lưu trữ lịch giảng, lịch sử và bản ghi so sánh bằng Native IndexedDB không phụ thuộc thư viện ngoài.
- **Core Offline-First PWA**: Toàn bộ luồng nghiệp vụ cốt lõi (parse lịch UMS HTML/JSON, Bookmarklet/Clipboard import, so sánh diff `computeScheduleDiff`, xem lịch, thống kê, coi thi, sao lưu/khôi phục JSON) hoạt động ngoại tuyến hoàn toàn.
- **Enforced Atomic Zustand Selectors & No-Barrel Startup Path**: Giữ hiệu năng khởi động tức thì trên trình duyệt di động.
