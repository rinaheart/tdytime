# TdyTime Design DNA — Cobalt Contrast · Minimal Academic Utility (vNext 2.0)

Tài liệu này định nghĩa bản sắc thiết kế cốt lõi (**Design DNA**) và các nguyên tắc thiết kế thị giác của **TdyTime (`Design System vNext — Cobalt Contrast v2.0.0 · Minimal Academic Utility`)**, được đồng bộ 1:1 với root [`DESIGN.md`](../../DESIGN.md) và thực thi nhất quán trong toàn bộ codebase.

---

## 1. Nguyên tắc Nền tảng của Hệ thống Thiết kế

> **Foundational Rule**: *Design System phải phản ánh chính xác sản phẩm đang vận hành, không phải một hình mẫu lý tưởng được mô tả trong tài liệu. Không duy trì token, component, pattern hoặc quy tắc nếu chúng không có giá trị sử dụng thực tế. Mọi quy chuẩn bắt buộc phải có bằng chứng triển khai hoặc cơ chế kiểm chứng tương ứng.*

---

## 2. Định danh Bản sắc: Cobalt Contrast · Minimal Academic Utility

TdyTime là ứng dụng tiện ích học thuật chuyên biệt phục vụ giảng viên và sinh viên theo dõi lịch giảng dạy, lịch coi thi và thống kê tiến độ học kỳ, tối ưu đọc nhanh trên màn hình di động `360px–390px` trong giảng đường sáng đèn hoặc ngoài trời. Bản sắc thiết kế **Cobalt Contrast · Minimal Academic Utility** được định hình bởi 8 đặc trưng cốt lõi:

1. **Information-first (Thông tin học thuật là trung tâm)**:
   - Mọi màn hình ưu tiên hiển thị trực diện chuỗi thông tin nghiệp vụ quan trọng nhất: *Khung giờ / Tiết học → Tên học phần → Phòng học → Lớp / Nhóm → Giảng viên*.
2. **Single Brand Identity — TdyTime Royal Cobalt (`#0A3EC9`)**:
   - Duy trì một bản sắc học thuật duy nhất, sắc nét và có độ tương phản cao: **Royal Cobalt `#0A3EC9`** (`brand-600` cho nút chính, vạch active và trạng thái nhấn trên nền sáng với `8.25:1`; `brand-700: #0832A8` cho hover `10.17:1`; `brand-500: #1D4ED8` cho thanh tiến độ, biểu đồ và nút chính trên nền tối `6.70:1`; `brand-400: #60A5FA` cho chữ/icon nhấn và vòng focus trên nền tối `6.70:1`).
3. **Two Appearance Modes Only (Light Default & Dark)**:
   - Chỉ vận hành 2 chế độ hiển thị chuẩn mực: **Light Mode** (`background: #F8FAFC`, `surface: #FFFFFF`, `border: #CBD5E1` — mặc định tường minh kể cả sau khi xóa dữ liệu) và **Dark Mode** (`background: #0B1220`, `surface: #111C2E`, `border: #29364A`).
4. **Flat-first & Crisp 1px Hairline Surfaces (Bề mặt phẳng phân tách bằng viền mảnh `1px`)**:
   - Mọi thẻ nội dung (`Card`, `SessionCard`, `ProgressCard`, `StatsHeader`), thanh Header, Sidebar và Bottom Navigation đều sử dụng bề mặt phẳng `bg-surface` kết hợp đường viền mảnh rõ nét `1px solid var(--border)` (`#CBD5E1` Light / `#29364A` Dark, `--tdy-shadow-card: none`). Chỉ sử dụng bóng đổ có kiểm soát cho menu thả xuống (`shadow-dropdown`) và hộp thoại modal (`shadow-modal`).
5. **Academic Restraint (Sự tiết chế học thuật — Không màu mè ca học)**:
   - Loại bỏ hoàn toàn hệ màu phân biệt ca Sáng / Chiều / Tối (`Cyan` / `Orange` / `Indigo`) và các nút tròn gradient `S`/`C`/`T`.
   - Ẩn nhãn `LT` (Lý thuyết) ở chế độ hiển thị mặc định để giảm nhiễu thị giác; chỉ hiển thị nhãn chữ mảnh không khung `· TH` cho các buổi Thực hành (60 phút/tiết).
   - Hỗ trợ `line-clamp-2` + tên viết tắt tùy chỉnh + `title` tooltip cho tên học phần dài trên màn hình di động hẹp `360px`.
6. **Clear Typographic Hierarchy & Tabular Figures (Phân cấp chữ tiếng Việt & Số thẳng cột)**:
   - Kết hợp `Be Vietnam Pro` (`--font-body`) cho văn bản tiếng Việt sắc nét ở cỡ `11px–15px`, `Montserrat` (`--font-heading`, `--font-num` kèm `tabular-nums`) cho tiêu đề và KPI/khung giờ, và `JetBrains Mono` (`--tdy-font-mono` / `.font-mono` kèm `tabular-nums`) cho mã phiên bản (`v2026.x`), cột giờ thi và đoạn mã kỹ thuật. Không thay thế `Be Vietnam Pro` bằng `Plus Jakarta Sans` hay `Public Sans`.
7. **Monochrome Data Visualization (Trực quan hóa dữ liệu đơn sắc sạch)**:
   - Các chỉ số KPI tĩnh (`StatsHeader`) sử dụng mực trung tính `text-text-primary`.
   - Thanh tiến độ (`ProgressCard`), biểu đồ cột/đường (`WeeklyTrendChart`, `DailyBarChart`), cấu trúc giảng dạy (`TeachingStructureCard`) và biểu đồ nhiệt (`HeatmapChart`) sử dụng thang đơn sắc `--brand-chart` (`#1D4ED8` Light / `#60A5FA` Dark) kết hợp sắc độ trung tính, không dùng cầu vồng đa sắc.
8. **Responsive by Task (Thích ứng theo tác vụ thiết bị)**:
   - Trên Desktop dùng bảng ma trận 7 ngày (`WeekTableLayout`) với phân nhóm chữ trung tính (`Sáng`, `Chiều`, `Tối`); trên Mobile chuyển sang danh sách thẻ dọc theo ngày (`WeekCardLayout`) để cuộn đọc nhanh bằng một tay.

---

## 3. Phân tách Nguyên tắc Thiết kế Thị giác & Kiến trúc Kỹ thuật

### 3.1. Nguyên tắc Thiết kế Thị giác & UX (Thuộc Design System vNext)

| Nguyên tắc | Cấp độ | Quy định & Phạm vi áp dụng |
| :--- | :---: | :--- |
| **1. WCAG 2.2 AA & Dark Mode Brand Safety** | **Mandatory** | Nút hành động chính dùng `bg-brand-action text-brand-on-action` (`8.25:1` Light / `6.70:1` Dark). Trên Dark Mode, chữ và icon nhấn bắt buộc dùng token `text-brand` (`#60A5FA`, `6.70:1` trên `#111C2E`, `7.41:1` trên `#0B1220`), tuyệt đối không dùng `#0A3EC9` trực tiếp trên nền tối. |
| **2. Flat-First 1px Hairline Hierarchy** | **Mandatory** | Thẻ nội dung và thanh điều hướng dùng `bg-surface border border-border` (`#CBD5E1` Light / `#29364A` Dark) với `--tdy-shadow-card: none`. Trạng thái `LIVE` hoặc `NextTeachingSection` nhấn bằng đường viền `border-brand` hoặc vạch trái `3px` (`border-l-[3px] border-l-brand`), không dùng `border-2` hay gradient nền. |
| **3. Tabular Numerals & >= 11px Micro-Label Floor** | **Mandatory** | Toàn bộ thời gian, số tiết, đếm ngược và bảng số liệu phải gắn `.font-num` hoặc `.font-mono` (`tabular-nums`). Cỡ chữ nhỏ nhất trong toàn ứng dụng là `11px` (`text-[11px]` cho micro-badge/caption/nav); cấm dùng `text-[8px]`, `text-[9px]`, `text-[10px]`. |
| **4. Safe Destructive Actions** | **Mandatory** | Các thao tác xóa lịch, đặt lại cài đặt hoặc xóa bộ nhớ đệm PWA bắt buộc đi qua bước xác nhận rõ ràng (`ConfirmModal` hoặc nút xác nhận 2 bước có bộ đếm tự hủy 4 giây). |
| **5. Mobile 360px Scannability & 44px Touch Targets** | **Mandatory** | Mọi màn hình phải hiển thị gọn gàng ở độ rộng `360px` không tràn ngang; các nút điều khiển chính trên di động đảm bảo vùng chạm tối thiểu `44×44px` và `touch-action: manipulation`. |

### 3.2. Nguyên tắc Sản phẩm & Kiến trúc Kỹ thuật (Tham chiếu `ARCHITECTURE.md`)

Các nguyên tắc kỹ thuật được bảo toàn 100% và quản lý trong [`ARCHITECTURE.md`](../../ARCHITECTURE.md):
- **Native IndexedDB (`TdyTimeDB` tại `src/core/utils/idb.ts`)**: Lưu trữ lịch giảng, lịch sử và bản ghi so sánh bằng Native IndexedDB không phụ thuộc thư viện ngoài.
- **Core Offline-First PWA**: Toàn bộ luồng nghiệp vụ cốt lõi (parse lịch UMS HTML/JSON, Bookmarklet/Clipboard import, so sánh diff `computeScheduleDiff`, xem lịch, thống kê, coi thi, sao lưu/khôi phục JSON) hoạt động ngoại tuyến hoàn toàn.
- **Enforced Atomic Zustand Selectors & No-Barrel Startup Path**: Giữ hiệu năng khởi động tức thì trên trình duyệt di động.
