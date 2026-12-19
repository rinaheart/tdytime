# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2026.12.19] - 2026-12-19

### Added
- **Lịch năm học 2026–2027 (Ngày nghỉ lễ Quốc gia Việt Nam & Mốc KHĐT công khai) (`src/core/calendar/`):**
  - Tích hợp dữ liệu tĩnh nội bộ (`academicCalendar.2026_2027.ts`, `academicCalendar.utils.ts`, `academicCalendar.types.ts`) bao gồm toàn bộ ngày nghỉ lễ chính thức toàn quốc Việt Nam giai đoạn `31/08/2026` – `29/08/2027` (có phân biệt ngày nghỉ bù/hoán đổi `isCompensatory`) và 4 nhóm mốc Kế hoạch Đào tạo công khai (**Thi học kỳ**, **Thực tế tốt nghiệp**, **Nghỉ Tết Nguyên đán**, **Nghỉ hè**), hiển thị tinh gọn trên **Hôm nay**, **Lịch tuần** và **Lịch học kỳ** (0 yêu cầu mạng ngoài, sẵn sàng tách hub).
- **Modal Danh sách Xếp hạng Toàn phần hỗ trợ Sắp xếp theo Cột (`src/views/statistics/cards/RankingListCard.tsx`, `ranking.utils.ts`, `StatisticsView.tsx`):**
  - Hợp nhất 3 thẻ **Top Môn Giảng Dạy**, **Top Lớp Sinh Viên** và **Giảng Đường Chính** dùng chung `RankingListCard`, bổ sung phân bố phòng học đầy đủ (`roomDistribution`) và nút mở rộng xem toàn bộ danh sách kèm tỷ trọng `%`, hỗ trợ sắp xếp theo cột tên mục hoặc chỉ số thống kê bằng bảng ngữ nghĩa (`<th scope="col" aria-sort>`).
- **Nâng cấp Bookmarklet & Apple Shortcuts với Nhật ký Chẩn đoán & Tùy chọn Xuất HTML (`src/core/pwa/shareTarget.service.ts`, `scripts/build-ios-shortcut.mjs`, `MobileQuickImportCard.tsx`):**
  - Bổ sung ghi nhận log lỗi có thể sao chép khi gặp sự cố trích xuất lịch, tùy chọn **Mở trong TdyTime/PWA** hoặc **Lưu tệp HTML lịch giảng** với tên tệp chuẩn hóa (`TenGV-NamHoc-HK-YYYYMMDD.html`), và nút cài đặt nhanh kèm biểu tượng lịch trên máy tính.

### Changed
- **Chuẩn hóa Bộ Gợi ý Tên Viết tắt (`src/core/utils/abbreviation.utils.ts`):**
  - Bảo toàn nguyên vẹn các cụm từ viết hoa sẵn có trong tên học phần gốc (ví dụ `SSCĐ` → `QLHS-CSSKSSCĐ`) và xử lý ký hiệu nối `&` mạch lạc, nhất quán.

### Fixed
- **Khắc phục Hoàn toàn Cổng Kiểm thử `Accessibility Smoke Gate` (WCAG 2.2 AA) (`src/styles/tokens.css`, `DESIGN.md`, `src/views/statistics/cards/RankingListCard.tsx`, `tests/accessibility/interactions/dialogs.a11y.spec.ts`):**
  - Nâng token màu cảnh báo Light Mode `--status-danger` / `colors.error` từ `#DC2626` sang `#B91C1C`, đưa tỷ lệ tương phản chữ trên nền `--status-danger-bg` (`#FEF2F2`) và `--surface-subtle` (`#F1F5F9`) từ `4.40–4.41:1` lên `5.91:1` (`6.47:1` trên `#FFFFFF`), khắc phục 4 lỗi `color-contrast` tại `TodayView` (`Badge` LIVE) và `ScheduleDiffModal` (tab lọc Removed).
  - Bổ sung ngữ nghĩa `<th scope="col" aria-sort>` cho bảng xếp hạng trong modal `RankingListCard`, xử lý lỗi WCAG 2.5.3 (`label-content-name-mismatch`) trên nút mở rộng thẻ xếp hạng, và mở rộng kiểm thử `dialogs.a11y.spec.ts` xác minh bàn phím (`Enter`/`Space`/`Escape`), khôi phục focus và quét `axe-core` ở cả Light & Dark Mode với `0` vi phạm.

## [2026.12.16] - 2026-12-16

### Added
- **Điều hướng Bàn phím (`←` / `→`) & Nút chuyển tuần cho Lịch tuần và Lịch học kỳ (`src/core/utils/keyboard.ts`, `src/views/weekly/WeekNavigation.tsx`, `src/views/semester/SemesterView.tsx`):**
  - Bổ sung phím mũi tên trái/phải (`ArrowLeft` / `ArrowRight`) chuyển tuần trước/sau tại cả **Lịch tuần** và **Lịch học kỳ**, kèm cụm nút bước tuần trước/sau trên thanh công cụ **Lịch học kỳ** (mở rộng và cuộn tự động tới thẻ tuần tương ứng).
  - Thêm bộ bảo vệ ngữ cảnh nhập liệu (`isArrowWeekNavigationBlocked`) bỏ qua sự kiện phím mũi tên khi đang gõ trong `input`/`textarea`/`select`/`contenteditable`, đang giữ phím bổ trợ (`Ctrl`/`Cmd`/`Alt`/`Shift`), dùng tổ hợp điều khiển WAI-ARIA (`tablist`, `tab`, `slider`) hoặc khi đang mở hộp thoại `aria-modal="true"`.
- **Cài đặt Nhanh Apple Shortcuts cho iPhone/iPad (`src/views/welcome/IosShortcutInstallPanel.tsx`, `src/core/pwa/iosShortcut.service.ts`, `scripts/build-ios-shortcut.mjs`, `.github/workflows/sign-ios-shortcut.yml`, `public/shortcuts/`):**
  - Hỗ trợ phân phối tệp `TdyTime-UMS.shortcut` đã ký điện tử qua GitHub / link iCloud (kèm workflow tự động biên dịch và ký trên macOS runner) giúp cài đặt nhanh trên iOS/iPadOS.
  - Nâng cấp mã JavaScript trong Shortcut trích xuất gọn bảng lịch UMS, hỗ trợ `iframe`, tự động sao chép dữ liệu và hiển thị lựa chọn mở Safari hoặc PWA.
- **Nút Kéo-Thả Bookmarklet 1 Giây trên Máy tính (`src/views/welcome/MobileQuickImportCard.tsx`):**
  - Bổ sung nút kéo-thả Bookmarklet trực tiếp lên thanh dấu trang trên trình duyệt máy tính (gán `href="javascript:..."` qua DOM ref an toàn tương thích React 19).

### Changed
- **Đồng bộ Số tuần theo Kế hoạch Đào tạo (KHDT 2026–2027) (`src/core/schedule/khdt.ts`, `WeekNavigation.tsx`, `SemesterView.tsx`, `StatisticsView.tsx`, `HeatmapChart.tsx`, `ScheduleDiffModal.tsx`):**
  - Bổ sung bảng tra cứu 52 tuần chính thức của **Kế hoạch Đào tạo 2026–2027** (`31/08/2026` – `29/08/2027`) và quy đổi tại tầng hiển thị qua `getDisplayWeekNumber()`, áp dụng đồng nhất tại **Lịch tuần**, **Lịch học kỳ**, **Thống kê** (Heatmap & Biểu đồ xu hướng tuần) và **So sánh thay đổi lịch**.
  - Tự động áp dụng cho cả dữ liệu lịch đã lưu sẵn trong trình duyệt (`localStorage` / `IndexedDB`) mà không cần nạp lại tệp lịch và giữ nguyên chỉ số nội bộ của parser/analyzer.
- **Tối giản Giao diện Màn hình Chào mừng (`src/views/welcome/WelcomeView.tsx`, `src/views/welcome/MobileQuickImportCard.tsx`):**
  - Thiết kế lại màn hình Welcome gọn nhẹ theo phong cách phẳng Cobalt Contrast; trên di động giữ khối **Tải tệp lịch** làm tâm điểm phẳng (không dùng nút đặc nặng nề cho thao tác sao chép một lần).

## [2026.12.13] - 2026-12-13

### Added
- **Logo TdyTime & Điều hướng Nhanh trên Header Di động (`src/ui/primitives/BrandMark.tsx`, `src/app/layout/AppLayout.tsx`, `src/views/welcome/WelcomeView.tsx`):**
  - Bổ sung component `BrandMark` (icon logo Royal Cobalt `#0A3EC9` kích thước nhỏ) đặt trước tên **TdyTime** ở thanh Header di động (vùng chạm `>= 44px`).
  - Bấm vào logo hoặc tên **TdyTime** sẽ chuyển nhanh về `TodayView` (`/today`) thông qua React Router tương tự thao tác chọn thẻ Hôm nay, không tải lại toàn trang (không F5/reload Web App & PWA).
- **Typography `JetBrains Mono` (`index.html`, `src/styles/tokens.css`, `src/styles/global.css`):**
  - Tích hợp `JetBrains Mono` (tải bất đồng bộ không chặn render) nối vào `--tdy-font-mono` và tiện ích `.font-mono` cho nhãn phiên bản, mã học phần và khung giờ; giữ nguyên `Be Vietnam Pro` + `Montserrat`.

### Changed
- **Nâng cấp Hệ thống Thiết kế lên Cobalt Contrast v2.0.0 (`DESIGN.md`, `src/styles/tokens.css`, `src/core/config/constants.ts`, `public/favicon.svg`, `public/manifest.webmanifest`, `docs/design-system/*`, `scripts/check-design-system.mjs`):**
  - Chuyển sang bảng màu thương hiệu **Royal Cobalt (`#0A3EC9`)** làm nguồn chân lý duy nhất (SSOT), tinh chỉnh độ tương phản đường viền Light (`#CBD5E1`), văn bản phụ (`#334155`), màu trạng thái Success (`#047857`) / Danger (`#DC2626`), và tối ưu nhấn sáng Dark Mode (`#60A5FA` / `#1D4ED8`).
  - Nâng sàn cỡ chữ nhỏ nhất từ `10px` lên `11px` tại `Badge`, `TypeBadge` và `AppLayout` BottomNav; xóa bỏ `DESIGN-OLD.md` và cập nhật toàn bộ 9 tài liệu chuẩn kèm CI gate kiểm tra đồng bộ với `DESIGN.md`.
- **Tối giản Quy trình & Giao diện Màn hình Cài đặt (`src/views/settings/SettingsView.tsx`, `src/i18n/locales/vi.json`, `src/i18n/locales/en.json`):**
  - Rút gọn tiêu đề thành **Cài đặt** / **Settings**, gỡ dòng phụ đề thừa và cân chỉnh tỷ lệ 3 tab (`Dữ liệu & PWA`, `Môn học`, `Thông tin`) để hiển thị trọn chữ không bị cắt dấu `...` ở độ rộng `360px`.
  - Lược bỏ các thẻ trùng lặp đã có sẵn nút thao tác nhanh trên Header toàn cục (chuyển đổi Sáng/Tối và Tải tệp lịch), giữ nguyên nút mở nhanh **Thay đổi lịch gần nhất** khi có bản ghi diff và mở rộng thẻ **Sao lưu & Khôi phục** toàn chiều rộng.

## [2026.12.11] - 2026-12-11

### Added
- **Công tắc Giao diện Sáng / Tối 2 trạng thái trong Cài đặt (`src/views/settings/SettingsView.tsx`):**
  - Bổ sung segmented control 2 trạng thái **Sáng (`Light`) / Tối (`Dark`)** ngay đầu tab `Dữ liệu & PWA` trong Cài đặt, đồng bộ tức thì với lớp `.dark` trên `<html>`, `localStorage['color-theme']` và thẻ `<meta name="theme-color">`.
- **Tài liệu Di trú & Đặc tả Màn hình Chuẩn vNext (`docs/design-system/MIGRATION_GUIDE.md`, `docs/design-system/SCREEN_SPECIFICATIONS.md`, `docs/design-system/*`, `DESIGN.md`):**
  - Hoàn thiện bộ 9 tài liệu chuẩn trong `docs/design-system/` và `DESIGN.md` làm nguồn chân lý duy nhất (SSOT) cho hệ thống **TdyTime Design System vNext — Minimal Academic Utility**.

### Changed
- **Hợp nhất Nhận diện Thương hiệu Sapphire Ink (`#113377`) & Bề mặt Trung tính Phẳng (`src/styles/tokens.css`, `src/styles/global.css`, `scripts/check-design-system.mjs`):**
  - Áp dụng nhận diện màu đơn nhất **TdyTime Sapphire Ink (`#113377`)** (`brand-600: #113377` cho hành động chính/tab active trên Light Mode, `brand-500: #2B529E` cho biểu đồ/thanh tiến độ/nút chính Dark Mode, `brand-400: #7A9CE0` cho nhấn chữ/icon/focus ring trên Dark Mode).
  - Chuẩn hóa 2 chế độ hiển thị Light (`background: #F8FAFC`, `surface: #FFFFFF`) và Dark (`background: #0B1220`, `surface: #111C2E`) với phân cấp bề mặt phẳng qua đường viền `1px border-border`, loại bỏ bóng đổ và gradient trang trí, đạt chuẩn tương phản WCAG 2.2 AA (`>= 4.5:1`) và SC 1.4.11 (`>= 3.0:1`).
  - Chuẩn hóa toàn bộ 7 màn hình (`Today`, `Weekly`, `Semester`, `Statistics`, `Examination`, `Settings`, `Welcome`), thống nhất màu biểu đồ đơn sắc (`--brand-chart`), cho phép tên học phần dài hiển thị 2 dòng (`line-clamp-2`) kèm tên viết tắt và `title` tooltip, ẩn nhãn `LT` mặc định và giữ nhãn chữ mảnh không khung `· TH` cho ca Thực hành.
  - Đồng bộ `public/favicon.svg`, `public/manifest.webmanifest` (`theme_color: "#113377"`), `index.html` (`theme-color` thích ứng Light `#FFFFFF` / Dark `#111C2E`) và bộ 6 icon raster PWA trong `public/` sang `#113377`.

### Removed
- **Loại bỏ Hệ thống 7 Accent Themes Cũ & Bảo toàn Tương thích Ngược (`src/core/stores/ui.store.ts`, `src/core/backup/backup.service.ts`, `src/core/constants.ts`):**
  - Gỡ bỏ hoàn toàn `ThemePicker`, `theme.registry.ts`, `THEME_PALETTES`, thuộc tính `[data-accent]`, bảng màu ca học Sáng/Chiều/Tối (`SESSION_COLORS`, `COURSE_TYPE_COLORS`) và toàn bộ lớp tiện ích `accent-*`.
  - Bảo toàn 100% tương thích ngược: bỏ qua an toàn khóa `localStorage['accent-theme']` và trường `preferences.accentTheme` trong các tệp JSON sao lưu cũ mà không ảnh hưởng lịch giảng, từ điển viết tắt hay ngưỡng cảnh báo lớp sắp kết thúc.

## [2026.12.09] - 2026-12-09

### Added
- **Cảnh báo & Theo dõi Lớp học phần Sắp kết thúc (`src/core/config/constants.ts`, `src/core/stores/ui.store.ts`, `src/core/backup/backup.service.ts`, `src/views/settings/EndingSoonThresholdCard.tsx`, `src/views/settings/SettingsView.tsx`):**
  - Bổ sung cấu hình ngưỡng cảnh báo lớp sắp kết thúc với 4 mức **Tắt (`0`) | `1` | `2` | `3` buổi** (mặc định `3`) dạng segmented control trên tab Học phần của Cài đặt, lưu cục bộ qua `STORAGE_KEYS.endingSoonThreshold`, reset về `3` trong `resetAll()` và đồng bộ đầy đủ qua luồng Sao lưu / Khôi phục JSON (`BackupFile`).
- **Mở rộng Tính toán Tiến độ Buổi học & Đếm Ngược theo Buổi (`src/views/statistics/stats.utils.ts`):**
  - Mở rộng `GroupProgressItem` với `doneSessions`, `totalSessions`, `remainingSessions` và `lastSessionDateStr` (ngày của buổi học cuối cùng chưa bị hủy thuộc giảng viên chính), đồng bộ kết quả 100% giữa hai hàm `calculateProgressFromIndex` và `calculateProgressLegacy`.
  - Bổ sung helper thuần `remainingFromThisSession(session, sessionsIndex, teacherName)` giúp phân biệt chính xác từng buổi học trong cùng ngày (ví dụ cùng ngày có 2 buổi cuối thì buổi sáng hiện `Còn 2 buổi`, buổi chiều hiện `Buổi cuối`).
- **Badge & Compact Banner Cảnh báo tại Màn hình Hôm nay (`src/views/shared/EndingSoonBadge.tsx`, `src/views/shared/SessionCard.tsx`, `src/views/today/NextTeachingSection.tsx`, `src/views/today/SessionList.tsx`, `src/views/today/TodayView.tsx`):**
  - Hiển thị nhãn `Buổi cuối` (đỏ) / `Còn X buổi` (hổ phách) trên `SessionCard` và `NextTeachingSection` cho các buổi thuộc giảng viên chính nằm trong ngưỡng cảnh báo.
  - Bổ sung Compact Banner trên `TodayView` tổng hợp số lớp sắp kết thúc và điều hướng thẳng sang `StatisticsView` (`?tab=progress`) để xem chi tiết tiến độ.

### Changed
- **Tinh gọn `GroupProgressCard` cho Desktop & Mobile (`src/views/statistics/cards/GroupProgressCard.tsx`, `src/i18n/locales/vi.json`, `src/i18n/locales/en.json`):**
  - Loại bỏ cột và tiêu chí sort **Tiến độ** trùng lặp, gộp thanh progress bar vào cột **Tiết**, giữ đúng 4 tiêu chí sort **Học phần | Lớp | Tiết | Buổi** với mặc định `sortBy = 'sessions'`, `sortDir = 'desc'` (đưa các lớp sắp kết thúc `1 → 2 → 3` buổi lên đầu và đẩy lớp đã hoàn thành xuống cuối).
  - Chuyển thanh sort trên Mobile sang Segmented Control 4 cột phẳng không cuộn ngang, nhẹ hơn thanh tab chính; đồng bộ header bảng Desktop 5 cột (`# | Học phần | Lớp | Tiết | Buổi`) không dùng nút pill đặc.
  - Tinh gọn thẻ Mobile theo hướng tối giản đồng nhất với Desktop: gộp dòng thông báo `· X lớp còn ≤ Y buổi` dạng text gọn lên header, chuyển nhãn buổi còn lại sang thuần text (`Buổi cuối · DD/MM` / `Còn X buổi · DD/MM`), bỏ số thứ tự & mã học phần dư trên Mobile, đồng thời ẩn nhãn `LT` mặc định trên cả Mobile và Desktop (chỉ hiển thị `TH` đồng bộ với `SessionCard`).

## [2026.12.04] - 2026-12-04

### Changed
- **Tinh gọn Giao diện So sánh Thay đổi Lịch giảng trên Mobile (`src/ui/composites/ScheduleDiffModal.tsx`):**
  - Hợp nhất 4 thẻ KPI và thanh bộ lọc thành 1 hàng lọc/tóm tắt gọn nhẹ không cần cuộn ngang, tự động ẩn các nhóm thay đổi hoặc chênh lệch số tiết có giá trị bằng `0`.
  - Chuẩn hóa tiêu đề hộp thoại 3 dòng gồm tiêu đề chính, tên giảng viên chính và học kỳ kèm thời điểm nạp dữ liệu (`dd/MM/yyyy HH:mm`); hiển thị dòng buổi học tinh gọn với tên học phần cắt gọn 1 dòng (`truncate`), tự động ngắt nhóm/lớp (`DS 13D (N4)`) xuống dòng 2 cân đối, ngày canh phải kèm năm 2 chữ số (`T6 27/03/26`) và metadata gọn nhẹ (`Tiết 6-9 · B.301 · Tuần 8`).
- **Mặc định Chế độ Sáng Tuyệt đối (`index.html`, `src/core/stores/ui.store.ts`):**
  - Loại bỏ việc tự động ăn theo `prefers-color-scheme: dark` của hệ điều hành ở script chống chớp giao diện, màn hình khởi chạy ban đầu, `<meta name="theme-color">`, `resetAll()` và `restoreDarkMode(null)`.
  - Ứng dụng luôn khởi động và trở về Light Mode sau khi reset; chỉ chuyển sang Dark Mode khi người dùng bật thủ công và đồng bộ lưu trạng thái `color-theme` trong `localStorage`.

### Fixed
- **Ổn định Luồng Bookmarklet Android Chrome/PWA & Bảo mật Nguồn UMS (`src/core/pwa/shareTarget.service.ts`, `src/views/welcome/WelcomeView.tsx`):**
  - Bổ sung truyền dữ liệu nén gzip qua URL fragment (`/#/?import=hash&p=...`) cho Standalone PWA không có `window.opener`, mở trước tab đồng bộ chống trình duyệt chặn popup, kiểm tra `response.ok`, cô lập lỗi từng iframe, nhận diện phiên đăng nhập UMS hết hạn, xác minh sao chép Clipboard bất đồng bộ, nhận diện đoạn mã Bookmarklet dán nhầm, chờ store hydrate hoàn tất và siết danh sách host tin cậy tự động về `cd.huemed-univ.edu.vn`.
  - Khắc phục lỗi nạp lịch lần đầu (hoặc ngay sau khi reset ứng dụng) kích hoạt lại pipeline sau khi dữ liệu chuyển từ rỗng sang có lịch, bảo đảm không mở nhầm hộp thoại diff hoặc báo toast "Không có thay đổi".
- **Phân tích Học phần từ DOM UMS Thực tế có Bootstrap Popover (`src/core/schedule/parser.ts`):**
  - Đọc bổ sung `data-original-title` và `data-bs-original-title` khi UMS khởi tạo Bootstrap Popover làm rỗng thuộc tính `title=""`, bảo đảm lấy đầy đủ tên học phần, nhóm và lớp khi nạp trực tiếp qua Bookmarklet.

## [2026.12.03] - 2026-12-03

### Added
- **So sánh Khác biệt Lịch giảng (Schedule Diff Preview & Review) (`src/core/schedule/schedule.diff.ts`, `src/ui/composites/ScheduleDiffModal.tsx`, `src/core/stores/schedule.store.ts`, `src/views/settings/SettingsView.tsx`):**
  - Xây dựng bộ đối chiếu xác định 3 bước (`computeScheduleDiff`) tự động kích hoạt khi nạp lịch mới cùng giảng viên và cùng học kỳ, phân loại thông minh thành 3 nhóm: **Đổi phòng / giờ / ngày**, **Buổi mới thêm** và **Buổi đã hủy** kèm tổng chênh lệch số tiết.
  - Bổ sung hộp thoại xem trước thay đổi (Bottom Sheet trên di động, Dialog trên máy tính) trước khi xác nhận lưu, ưu tiên mặc định phạm vi **"Từ hôm nay trở đi"** kèm nút chuyển xem **"Toàn bộ học kỳ"**, bảo toàn 100% tùy chỉnh viết tắt và phân loại LT/TH hiện có.
  - Lưu trữ bản ghi **Thay đổi lịch gần nhất** (`tdytime_last_schedule_diff_v1`) giúp mở xem lại nhanh trong Cài đặt (`Dữ liệu & PWA`) và tự động dọn sạch khi Reset toàn bộ ứng dụng.
  - Bổ sung nhánh xử lý riêng khi dữ liệu lịch nạp vào trùng khớp hoàn toàn (không có thay đổi): bỏ qua hộp thoại so sánh, hiển thị thông báo dạng thông tin (`info` Toast), giữ nguyên lịch đang dùng và không ghi đè bản ghi thay đổi trước đó.
- **Nạp Lịch Giảng Nhanh Trực tiếp từ Web UMS — Mobile-First (`src/core/pwa/shareTarget.service.ts`, `src/views/welcome/MobileQuickImportCard.tsx`, `public/sw.js`, `public/manifest.webmanifest`):**
  - Triển khai **Bookmarklet đa nền tảng** (Android Chrome/Edge, iOS Safari, Desktop) lấy trực tiếp HTML trang lịch UMS đang mở qua bắt tay `postMessage` an toàn kèm dự phòng Clipboard tự động và xác nhận nguồn gốc khi nạp từ tên miền lạ, hoàn toàn không cần tải file `.html` hay nhập mật khẩu.
  - Bổ sung quy trình **Apple Shortcuts (iOS Safari Share Sheet)**, **PWA Web Share Target** (Android), **File Handlers (`launchQueue`)** mở trực tiếp tệp `.html`/`.json` và nút 1 chạm **"Dán & Cập nhật"** ngay trên trang Chào mừng & Cài đặt.

### Changed
- **Tinh gọn Thẻ Buổi học — Bỏ Badge LT/TH (`src/views/shared/SessionCard.tsx`):**
  - Thay thế badge đóng khung `LT`/`TH` trên thẻ buổi học tại các màn hình **Hôm nay**, **Tuần** và **Học kỳ** bằng chữ nội tuyến không khung kèm dấu phân cách (`· TH`) chỉ hiển thị với buổi Thực hành và ẩn mặc định với Lý thuyết, giữ nguyên bảng chuyển đổi LT/TH trong Cài đặt.
- **Phân biệt Trực quan Thông báo Dạng Thông tin (`src/ui/primitives/Toast.tsx`):**
  - Hiển thị biểu tượng `Info` riêng cho Toast loại `'info'` để phân biệt rõ giữa thông báo không có thay đổi với thông báo cập nhật thành công hoặc báo lỗi.

## [2026.12.01] - 2026-12-01

### Added
- **Kiểm soát Toàn vẹn Giao dịch IndexedDB & Bộ phương thức Strict (`src/core/utils/idb.ts`, `src/core/schedule/history.service.ts`):**
  - Bổ sung bộ phương thức strict không nuốt lỗi (`getAllStrict()`, `replaceAllStrict()`, `clearStrict()`) phục vụ Sao lưu, Khôi phục và Reset toàn bộ hệ thống.
  - Chuẩn hóa kết nối singleton IndexedDB kèm xử lý `onversionchange` và kiểm soát `transaction.oncomplete`/`onerror`/`onabort` cho cả thao tác đọc (`get`) lẫn ghi/xóa (`set`, `remove`).
- **Bộ điều khiển PWA định kiểu & Bắt sự kiện cài đặt sớm (`src/core/pwa/pwa.controller.ts`, `src/main.tsx`):**
  - Tập trung hóa trạng thái và điều phối vòng đời Service Worker (`usePWAStore`, `pwaController`), loại bỏ toàn bộ biến toàn cục không định kiểu trên `window`.
  - Đăng ký sớm listener `beforeinstallprompt` và `appinstalled` ngay tại `main.tsx` bootstrap trước khi component lazy mount sau 5.5s, bảo đảm không bỏ lỡ gợi ý cài đặt đầu phiên.
- **Đồng hồ Thời gian Thực Dùng Chung (`src/core/hooks/useTimeClock.ts`):**
  - Đồng bộ hóa thời gian hiện tại theo mốc qua ngày mới, sự kiện `visibilitychange` và trạng thái giả lập (`isMockEnabled`), thay thế giá trị thời gian đóng băng khi mount.
- **Cấu hình Security Headers cho Cloudflare Workers (`public/_headers`) & Bộ kiểm thử Nghiệm thu (`tests/release-validation/p0-data-integrity.test.tsx`, `tests/release-validation/multi-tab-sw-update.test.ts`):**
  - Bổ sung `public/_headers` đồng bộ header bảo mật (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) tách biệt rule cache immutable `/assets/*` (tránh nối trùng lặp `Cache-Control`).
  - Triển khai bộ integration test thực tế cho trọn vẹn 7 kịch bản Release Gate P0 (Sao lưu, Khôi phục, Báo lỗi IDB, Rollback bù trừ, An toàn di trú lịch sử, Reset sạch sẽ, Nạp JSON lỗi/vượt dung lượng) và vòng đời Service Worker đa tab thực tế trên mã production (`public/sw.js`).

### Changed
- **Sao lưu Đầy đủ, Khôi phục Nguyên tử & Tách Lỗi Tải Xuống (`src/core/backup/backup.service.ts`, `src/views/settings/BackupRestoreCard.tsx`, `src/views/settings/SettingsView.tsx`):**
  - Mở rộng `BackupFile` schema lưu trữ và khôi phục đồng bộ `activeSchedule`, toàn bộ `history` (bảo toàn `id` và `savedAt`), `examData`, `abbreviations` và tùy chọn giao diện/ngôn ngữ (`colorTheme`, `accentTheme`, `language`).
  - Bổ sung xác thực schema JSON chặt chẽ khi khôi phục/dán dữ liệu, cơ chế compensating rollback đầy đủ khi ghi IndexedDB hoặc `localStorage` thất bại giữa chừng, và chỉ ghi nhận `lastBackupDate` sau khi tạo Blob và khởi tạo tải xuống (`triggerDownload()`) thành công.
- **Hợp nhất Khóa Lưu trữ Coi thi & Nạp Dữ liệu Bất đồng bộ (`src/core/stores/schedule.store.ts`, `src/core/stores/exam.store.ts`, `src/views/welcome/WelcomeView.tsx`, `src/app/App.tsx`):**
  - Hợp nhất khóa lưu trữ `examStorage` (`tdytime_exam_v1`) có di trú bảo toàn dữ liệu hiện có, sửa `resetAll()` dọn sạch mọi store/key hợp lệ lẫn khóa cũ thông qua `historyService.clearStrict()`.
  - Chuyển `handleFileUpload` thành `async` trả về `Promise<boolean>` có xử lý `QuotaExceededError`, đưa `<Toast />` lên cấp root và chỉ chuyển hướng khỏi `/` sau khi nạp lịch thành công.
- **Siết chặt Workflow CI GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/audit.yml`):**
  - Gỡ bỏ fallback `|| npm install`, chuyển sang `npm ci` nghiêm ngặt, giới hạn `permissions: contents: read` và khóa toàn bộ GitHub Actions bên thứ ba theo commit SHA 40 ký tự đầy đủ.

### Fixed
- **Logic Thời gian, Biểu mẫu Tiết giảng & Điều hướng Giao diện (`useScheduleFilter.ts`, `TodayHeader.tsx`, `PeriodStandardsCard.tsx`, `TeachingStructureCard.tsx`, `analyzer.ts`, `parser.ts`, `exam.utils.ts`, `WeeklyView.tsx`, `SemesterView.tsx`, `src/i18n/config.ts`):**
  - Chuyển tính ranh giới kết thúc học kỳ sang giờ địa phương `setHours(23, 59, 59, 999)` (`BUG-07`), chuẩn hóa `isMainTeacher`, `nextTeaching`, `isWeekEmpty` và hiển thị đầy đủ Tiết 5 từ nguồn cấu hình duy nhất.
  - Sửa lỗi chia cho 0 (`NaN%`), phân bổ sai sai số làm tròn vào ca học có 0 buổi, thay đổi dữ liệu trực tiếp trong `analyzer.ts`, trùng ID buổi học trong parser, trạng thái `NaN` ở lịch thi, điều hướng tuần trống trên Lịch tuần (`BUG-06`), cuộn `#week-card-N` ngoài `LazyRender` ở Học kỳ (`BUG-05`) và sửa khóa trùng `common.cancel` (`Hủy` thay vì `Quay lại`).
- **Tối ưu Thứ tự Rule Cache, Siết CSP & Vòng đời Timer PWA (`vercel.json`, `PWAUpdateHandler.tsx`, `pwa.controller.ts`):**
  - Đặt rule `/(.*)` trước `/assets/:path*` trong `vercel.json` để tránh ghi đè `Cache-Control: public, max-age=31536000, immutable`; loại bỏ `'wasm-unsafe-eval'`, hash thừa và nguồn ảnh ngoài trong CSP; thêm `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'` và `Permissions-Policy`.
  - Khắc phục rò rỉ bộ đếm thời gian trong quản lý PWA và đảm bảo React `StrictMode` double-mount không làm gián đoạn tác vụ Kiểm tra cập nhật/đồng bộ đang chạy.

## [2026.11.24] - 2026-11-24

### Added
- **Chuẩn hóa Toàn vẹn Hệ thống Thiết kế & Runtime Integrity Check — Compact Academic Utility SSOT (`docs/design-system/`, `DESIGN.md`, `scripts/check-design-system.mjs`, `.github/workflows/ci.yml`):**
  - Xác lập định danh bản sắc thiết kế chính thức **Compact Academic Utility** và tinh gọn hệ thống tài liệu chuẩn về **7 tài liệu cốt lõi** tại `docs/design-system/` (`README.md`, `DESIGN_DNA.md`, `DESIGN_TOKENS.md`, `COMPONENT_GUIDELINES.md`, `LAYOUT_AND_RESPONSIVE.md`, `INTERACTION_AND_ACCESSIBILITY.md`, `DESIGN_AUDIT_REPORT.md`), lấy `DESIGN.md` làm Root Entry Point và `ARCHITECTURE.md` làm nguồn chuẩn kiến trúc kỹ thuật.
  - Bổ sung bộ 3 token tương phản hành động chính (`--accent-action-bg`, `--accent-action-hover`, `--accent-on-action`) đạt chuẩn **WCAG 2.2 Level AA (`>= 4.5:1`)** (nâng `themeYellow` từ `2.94:1` lên **`4.69:1`** và `themeGreen` từ `3.77:1` lên **`5.48:1`**) cùng bộ token vòng sáng tiêu điểm bàn phím (`--accent-focus-light`, `--accent-focus-dark`, `--accent-focus` ⟶ `ring-accent-focus`) đạt chuẩn tương phản phi văn bản **WCAG 2.2 SC 1.4.11 (`>= 3.0:1`, thực tế đạt `4.32:1–11.42:1`)** trên cả 7 chủ đề ở cả chế độ Sáng và Tối.
  - Thiết lập `THEME_PALETTES` tại `src/core/config/constants.ts` (re-export qua `src/core/themes/theme.registry.ts`) làm nguồn dữ liệu bảng màu duy nhất (16 token RGB × 7 chủ đề) và đối chiếu tự động 1:1 với cả khối `:root` fallback (khớp `themeBlue`) lẫn 7 khối chủ đề trong `src/styles/tokens.css`.
  - Tích hợp công cụ kiểm tra tự động `npm run check:design-system` (`scripts/check-design-system.mjs`) vào GitHub Actions CI (`.github/workflows/ci.yml`) và Vitest (`src/core/themes/designSystem.test.ts`) với bảng tra cứu đầy đủ **26 họ màu × 11 sắc độ (286 token)** đồng bộ trực tiếp từ nguồn OKLCH của **Tailwind CSS v4.3.5** (`mauve`, `olive`, `mist`, `taupe`, v.v. quy đổi sang sRGB qua `oklchToSrgb`), bộ quét ngữ cảnh `className` đa dòng và object literal `{ bg, text }` không phụ thuộc thứ tự thuộc tính, tính toán pha trộn alpha (`/0..100`) cho cả `hover:bg-*`, `dark:bg-*` và `dark:focus-visible:ring-*` độc lập, danh mục đối chiếu 2 chiều `SEMANTIC_COLOR_EXCEPTIONS` (30 mục, định danh theo ngữ nghĩa và giữ số dòng để báo vị trí lỗi), bộ positive & negative test fixtures (`bg-indigo-500 text-white`, `dark:focus-visible:ring-pink-700`), kiểm tra chống biến CSS tự tham chiếu (`--x: var(--x)`) và kiểm chứng chính xác selector CSS biên dịch qua PostCSS + `@tailwindcss/postcss`.
- **Bố cục Cài đặt Segmented Bento Hub (3 Tab phân tầng) & Nút Xóa bộ nhớ đệm (`SettingsView.tsx`, `public/sw.js`, `PWAUpdateHandler.tsx`):**
  - Sắp xếp lại trang Cài đặt thành 3 tab gọn nhẹ (`Dữ liệu & PWA`, `Môn học`, `Thông tin`) với tab **`Dữ liệu & PWA` mở mặc định** để kiểm tra cập nhật/đồng bộ nhanh ngay khi vào Cài đặt.
  - Bổ sung nút **`Xóa bộ nhớ đệm (Clear Cache)`** với cơ chế xác nhận 2 bước an toàn, gửi thông điệp `CLEAR_CACHE` tới Service Worker để dọn sạch toàn bộ Cache Storage cũ và tự tải lại trang mà **giữ nguyên 100% dữ liệu lịch giảng dạy**.
  - Chuyển **Quy chuẩn thời gian tiết giảng** (`PeriodStandardsCard`) và **Changelog** (`AboutCard`) thành Modal mở theo nhu cầu nhằm tinh gọn chiều cao trang Cài đặt; lưu trữ `ThresholdsCard` vào `/archive/future-features/thresholds/`.
- **Hook Phân tích Hiệu năng & Tương tác Ngoại tuyến (`src/core/hooks/useAnalytics.ts`, `src/core/stores/analytics.store.ts`):**
  - Thu thập nhẹ chỉ số Core Web Vitals và sự kiện tương tác người dùng vào store cục bộ theo hướng Offline-First, hỗ trợ theo dõi hành vi sử dụng mà không làm nặng luồng chính.
- **Tập trung hóa Cấu hình & Structured Scoped Logger (`src/core/config/constants.ts`, `src/core/utils/logger.ts`):**
  - Gom toàn bộ hằng số ứng dụng & build (`API_ENDPOINTS`, `APP_LINKS`, `STORAGE_KEYS`, `PWA_CONFIG`, `PWA_BUILD_CONFIG`, `THEMES`, `THEME_PALETTES`, `PERIOD_TIMES`, `DEFAULT_THRESHOLDS`) về một nguồn sự thật duy nhất (tree-shake sạch cấu hình build khỏi bundle trình duyệt).
  - Thay toàn bộ 15 lời gọi `console.*` bằng logger có cấu trúc `createLogger(scope)` hỗ trợ tự động ẩn khóa nhạy cảm (`[REDACTED]`), lược bỏ dữ liệu nhị phân/base64 và tắt log `debug` trên production.

### Changed
- **Hợp nhất & Đấu nối Hệ thống Design Tokens qua `@theme inline` (`src/styles/tokens.css`, `src/styles/global.css`, `Button.tsx`, `Card.tsx`, `Badge.tsx`, `ConfirmModal.tsx`):**
  - Phân tách rõ 3 tầng màu sắc: **Accent Colors** (thay đổi theo 7 chủ đề), **Status Colors** (`success`, `warning`, `danger`, `info` cố định trên mọi chủ đề) và **Domain Colors** (ca học `morning`, `afternoon`, `evening` cố định trên mọi chủ đề).
  - Khai báo các token nguồn hình khối và bóng đổ trong `tokens.css` (`--tdy-radius-badge: 6px`, `--tdy-radius-control: 8px`, `--tdy-radius-card: 10px`, `--tdy-radius-dialog: 12px` và `--tdy-shadow-card`, `--tdy-shadow-card-hover`, `--tdy-shadow-modal`) rồi đấu nối qua `@theme inline` trong `global.css`, triệt tiêu hoàn toàn khai báo trùng lặp lẫn hiện tượng biến CSS tự tham chiếu (`--radius-badge: var(--radius-badge)`).
  - Đấu nối thực tế các biến `--font-body`, `--font-heading`, `--font-num` và các utility `rounded-badge/control/card/dialog`, `shadow-card/card-hover/modal`, `ring-accent-focus` vào `Button.tsx` (kèm kích thước tối thiểu `min-h`/`min-w` cho từng size `sm/md/lg`), `Card.tsx` và `ConfirmModal.tsx` (xóa bỏ 100% token debt).
  - Loại bỏ toàn bộ định danh thương hiệu ngoại lai (`TdyTripZ`) khỏi quy chuẩn hiện hành, code comment và nội dung hiển thị cho người dùng.
- **Tối ưu Mobile-First cho Tab `Môn học` (`AbbreviationsCard.tsx` & `CourseTypeCard.tsx`):**
  - Tách riêng lại 2 bảng **Viết tắt tên môn** (3 cột gọn gàng theo môn học duy nhất) và **Tùy chỉnh hình thức giảng dạy (LT/TH)** (theo từng mã nhóm lớp) giúp thao tác dễ đọc trên màn hình điện thoại.
  - Gộp thông tin `Mã nhóm`, `Lớp`, `Nhóm` thành dòng phụ ngay dưới tên môn ở viewport di động (`< 640px`), triệt tiêu tình trạng chen chúc và cuộn ngang khó nhìn.
- **Cập nhật Thông tin Liên hệ & Tài liệu Kiến trúc (`SettingsView.tsx`, `DESIGN.md`, `ARCHITECTURE.md`):**
  - Cập nhật thông tin chính thức tại mục Thông tin (About): Email (`tdyphan@gmail.com`), GitHub (`https://github.com/rinaheart/tdytime`), và Web (`https://time.tdy.io.vn/`).
  - Đồng bộ `DESIGN.md` và `ARCHITECTURE.md` khớp 100% với trạng thái triển khai thực tế của các component (`Button`, `Card`, `Badge`, `ConfirmModal`).

### Fixed
- **Khắc phục lỗi Tương phản Hành động, Vòng Focus Bàn phím, Nút Khôi phục `BackupRestoreCard` & Chấm tròn `Badge` (`Button.tsx`, `Badge.tsx`, `BackupRestoreCard.tsx`, `ConfirmModal.tsx`, `WeekTableLayout.tsx`, `WeekNavigation.tsx`, `WeekAccordion.tsx`):**
  - Sử dụng `bg-accent-action hover:bg-accent-action-hover text-accent-on-action` cho nút chính, huy hiệu tuần hiện tại và cột ngày hôm nay trên bảng lịch tuần để đảm bảo độ tương phản WCAG 2.2 AA (`>= 4.5:1`) trên cả 7 chủ đề.
  - Chuyển toàn bộ vòng sáng tiêu điểm bàn phím theo chủ đề từ `ring-accent-500/400` sang `ring-accent-focus` (`--accent-focus-light` / `--accent-focus-dark`), khắc phục lỗi tương phản focus ring trên nền sáng ở `themeYellow` (từ `2.02:1` lên **`4.32:1–4.69:1`**) và `themeGreen` (từ `2.54:1` lên **`5.05:1–5.48:1`**).
  - Nâng cấp nút xác nhận khôi phục trong `BackupRestoreCard.tsx` từ `bg-amber-600 text-white` (`3.19:1`) và `focus-visible:ring-amber-500` (`2.15:1`) lên `bg-amber-700 hover:bg-amber-800 text-white rounded-control` (**`5.02:1`**) và `focus-visible:ring-amber-700` (**`4.80:1`** trên `slate-50`, **`3.56:1`** trên `slate-900`), cùng các huy hiệu màu cố định có chữ trắng trong `PWAUpdateHandler.tsx`, `WelcomeView.tsx` và `SESSION_ACCENT_COLORS`.
  - Sửa lỗi logic `hasDot = showDot ?? dot ?? Boolean(dotColors)` trong `src/ui/primitives/Badge.tsx`, cho phép truyền `showDot={false}` hoặc `dot={false}` để tắt chấm tròn mặc định của các variant ngữ nghĩa.
- **Khắc phục triệt để lỗi Màn hình trắng (White Screen) sau khi Deploy PWA (`vite.config.ts`, `public/sw.js`, `src/main.tsx`, `PWAUpdateHandler.tsx`):**
  - Đưa toàn bộ bootstrap chunks (`App`, `Monitoring`, `config`, `vi`/`en`, `useAnalytics`, `createAtomicStore`, `exam.*`, `ui`) vào danh sách precache Tier A và tự động gắn hậu tố build-hash lên `CACHE_NAME` trong `dist/sw.js` sau mỗi bản build.
  - Chặn Service Worker lưu nhầm phản hồi `text/html` (SPA fallback) vào cache cho các request `/assets/*` nhằm chống nhiễm độc bộ nhớ đệm JS/CSS.
  - Bổ sung cơ chế tự phục hồi `vite:preloadError` + giao diện khôi phục dự phòng trong `src/main.tsx` và cơ chế tự reload an toàn khi Service Worker mới tiếp quản quyền điều khiển.
- **Khắc phục lỗi `npm ci` (`EUSAGE`) khi Build trên Cloudflare Pages (`package-lock.json`):**
  - Tái tạo sạch `package-lock.json` (`lockfileVersion: 3`) từ npm registry với đầy đủ trường `resolved`/`integrity` và trọn bộ `optionalDependencies` đa nền tảng (`@tailwindcss/oxide-*`, `lightningcss-*`, `@rolldown/binding-*`).

## [2026.11.18] - 2026-11-18

### Added
- **Tiện ích Bắt buộc Atomic Selector cho Zustand (`src/core/stores/createAtomicStore.ts`):**
  - Xây dựng wrapper `createAtomicStore` và `useAtomicSelector` áp dụng cho toàn bộ các store cốt lõi (`useScheduleStore`, `useUIStore`, `useExamStore`).
  - Chặn đứng việc gọi `useStore()` trần không đối số ở cả cấp độ biên dịch TypeScript lẫn runtime, đồng thời cung cấp hệ thống lazy proxy `.use.<field>()` tự động sinh và lưu đệm selector nguyên tử cho từng trường dữ liệu.
- **Hệ thống Lưu trữ Tính năng Mở rộng (`/archive/future-features/` & `README.md`):**
  - Thiết lập cấu trúc lưu trữ độc lập cho 4 nhóm tính năng phụ trợ (`notes/`, `pdf-export/`, `csv-export/`, `devtools/`) kèm tài liệu hướng dẫn khôi phục từng bước để dễ dàng tích hợp lại khi cần trong tương lai.
- **Tự động Báo cáo & Lưu trữ Lịch sử Hiệu năng sau mỗi đợt Deploy (`.github/workflows/audit.yml`):**
  - Bổ sung trigger `deployment_status` chạy kiểm định Lighthouse tự động ngay sau mỗi lần deploy thành công.
  - Tự động tổng hợp kết quả trung vị (Median) từ `.lighthouseci/lhr-*.json` (`Performance Score`, `TBT`, `FCP`, `LCP`, `CLS`, dung lượng `dist/assets/`) để xuất bảng báo cáo Markdown trực tiếp lên **GitHub Actions Job Summary (`$GITHUB_STEP_SUMMARY`)** và lưu trữ file `lighthouse-metrics-summary.json` trong 90 ngày qua `actions/upload-artifact@v4`.

### Changed
- **Kiến trúc Lean Offline-First Mobile PWA (`-65.0%` Tổng dung lượng Build, `100%` Offline Precache):**
  - Tập trung 100% vào trải nghiệm cốt lõi trên di động (theo dõi lịch giảng dạy, lịch coi thi và tiến độ học kỳ hoàn toàn ngoại tuyến).
  - Giảm tổng dung lượng thư mục `dist/` từ **2.56 MB xuống 897.12 kB (-65.0%)**, giảm tổng dung lượng JavaScript từ **2.10 MB xuống 711.93 kB (-66.0%)**, loại bỏ **275.14 kB (-100%)** font nhúng PDF và tăng tốc độ build production gấp **2.13 lần** (`10.40s ⟶ 4.89s`).
  - Toàn bộ **32/32 file tài sản tĩnh (`100%`)** trong `dist/assets/` được Service Worker (`dist/sw.js`) lưu đệm hoàn toàn (`PRECACHE_URLS` + `WARM_CACHE_URLS`), đảm bảo ứng dụng khởi chạy tức thì trong chế độ máy bay (Airplane Mode) mà không còn bất kỳ chunk phụ thuộc mạng nào.
- **Tối ưu Hóa `SessionCard` (-48.2%) & `AppLayout` (-51.2%):**
  - Chuyển đổi `WeeklyCard` và `TodayCard` trong `src/views/shared/SessionCard.tsx` thành **Pure Stateless Components** (loại bỏ `NoteModal`, `useState` và `useNotesStore` subscription trên từng thẻ tiết học), giảm kích thước chunk `SessionCard-*.js` từ **10.74 kB xuống 5.56 kB (-48.2%)**.
  - Gỡ bỏ 240 dòng logic/DOM của thanh công cụ Mock Time Developer khỏi `src/app/layout/AppLayout.tsx`, giảm kích thước chunk `AppLayout-*.js` từ **15.56 kB xuống 7.59 kB (-51.2%)**.
- **Tinh gọn Runtime Dependencies (`11 ⟶ 7` gói cốt lõi) & Tải File Sao lưu Thuần Trình duyệt:**
  - Thay thế thư viện `file-saver` trong `BackupService` (`src/core/backup/backup.service.ts`) bằng phương thức `triggerDownload()` thuần trình duyệt (`URL.createObjectURL` + `<a download>`), đồng thời duy trì tương thích ngược 100% với các file sao lưu `.json` cũ.
  - Gỡ bỏ `@react-pdf/renderer`, `@tanstack/react-virtual`, `file-saver`, `pako`, và `@types/file-saver` khỏi `package.json`, chỉ giữ lại đúng 7 thư viện runtime thiết yếu (`react`, `react-dom`, `react-router-dom`, `zustand`, `i18next`, `react-i18next`, `lucide-react`).

## [2026.11.09] - 2026-11-09

### Added
- **Kiến trúc PWA Zero-Dependency chuẩn TdyTripZ (`tdyTimePwaPlugin`, `public/sw.js`, `public/manifest.webmanifest`, `public/version.json`):**
  - Xây dựng Service Worker thuần không phụ thuộc thư viện ngoài (`public/sw.js`) kết hợp plugin đồng bộ tự động `tdyTimePwaPlugin()` ngay trong `vite.config.ts`.
  - Tự động đồng bộ phiên bản từ `package.json` (`2026.11.09`) sang `public/version.json` và `CACHE_NAME` trong `public/sw.js`, đồng thời tự động quét và bơm danh sách asset băm vào `PRECACHE_URLS` của `dist/sw.js` khi chạy `npm run build`.
  - Bổ sung bộ 5 biểu tượng PWA chuẩn 8-bit PNG (`64×64`, `180×180`, `192×192`, `512×512` tách biệt `purpose: "any"` và `purpose: "maskable"`) kèm tham số chống lưu đệm `?v=2026.11` và hàm chuẩn hóa URL (`normalizeCacheUrl`).
- **Tiện ích Điều phối Luồng chính (`src/core/utils/scheduler.ts`) & Cooperative Bootstrap:**
  - Bổ sung tiện ích `yieldToMain()` ưu tiên `scheduler.yield()` (fallback `setTimeout(0)`) giúp chia nhỏ chuỗi khởi động trong `src/main.tsx` và `scheduleStore.initFromStorage()` thành các lát cắt hợp tác (< 50ms), kết hợp bọc cập nhật state lớn và nạp ngôn ngữ (`i18n.addResourceBundle` / `changeLanguage`) trong `React.startTransition`.
- **Tính năng "Cập nhật/Đồng bộ" (`Update/Sync`) chuẩn Offline-First (`PWAUpdateHandler.tsx` & `SettingsView.tsx`):**
  - Nâng cấp nút kiểm tra cập nhật thành **"Cập nhật/Đồng bộ"** (`Update/Sync`), kết hợp nạp lại dữ liệu Lịch giảng, Lịch coi thi, Ghi chú từ bộ nhớ bền vững (`useScheduleStore`, `useExamStore`, `useNotesStore`) và ép kiểm tra phiên bản mới qua `/version.json` + `registration.update()`.
  - Đồng bộ trạng thái nút theo kết nối mạng thực tế (`navigator.onLine` + sự kiện `online`/`offline`): hoạt động bình thường khi có mạng; tự động làm mờ (`opacity-50`) khi ngoại tuyến và hiển thị thông báo Toast thân thiện khẳng định mọi tính năng lịch vẫn hoạt động 100% trên thiết bị.
- **Tự động Kiểm toán Lighthouse CI & Chốt chặn Ngân sách Hiệu năng (`.github/workflows/audit.yml`, `lighthouserc.json`, `ARCHITECTURE.md`):**
  - Thiết lập GitHub Actions workflow kiểm toán tự động với ngưỡng bắt buộc `categories:performance >= 0.95` (95/100) và `total-blocking-time <= 150ms` ở mức `error`.
  - Ban hành **Codebase Architecture Guardrails** (3 quy tắc vàng) trong `ARCHITECTURE.md` và bộ kiểm thử tự động `tests/release-validation/pwa-audit.test.ts`.

### Changed
- **Đột phá Hiệu năng Mobile Lighthouse 100/100 (`TBT 580ms ⟶ 50ms`, Entry Chunk `-94.9%`):**
  - Cắt đứt chuỗi import qua barrel file (`ui/primitives/index.ts`, `core/stores/index.ts`, `core/schedule/index.ts`) trên đường dẫn khởi tạo (`main.tsx`, `App.tsx`, `router.tsx`, `WelcomeView.tsx`) và tách `@react-pdf` khỏi `vendor-react`, giảm kích thước entry chunk `index-*.js` từ **73.60 kB xuống 3.74 kB (-94.9%)**.
  - Khởi động sớm (Font Pre-warming) 4 mặt chữ Google Fonts (`Be Vietnam Pro` 400/700 Latin+VN và `Montserrat` 800) ngay trong `#root` kết hợp gỡ bỏ `text-rendering: optimizeLegibility` và `text-balance`, triệt tiêu hoàn toàn tác vụ `Style & Layout` 176ms khi hoán đổi font.
  - Lùi thời điểm mount `PWAUpdateHandler` và nạp từ điển ngôn ngữ đầy đủ (`vi.json` / `en.json`) sang sau khi trang hoàn tất khởi tạo (`window.load` + quiet window hoặc tương tác người dùng).
- **Chuẩn hóa Zustand Atomic Selectors & Dọn dẹp Codebase:**
  - Chuyển đổi toàn bộ 18 lời gọi `useStore()` trần sang **Atomic Selectors** (`useStore((s) => s.field)` / `useShallow`) trên 10 component (`AppLayout`, `WelcomeView`, `TodayView`, `WeeklyView`, `SemesterView`, `StatisticsView`, `SettingsView`, `DevToolsView`, `ScheduleBuilderForm`, `StateInspector`), ngăn chặn triệt để hiện tượng re-render dây chuyền.
  - Loại bỏ 9 hằng số dead code trong `src/core/constants.ts`, cô lập `window.__TDY_STORES__` chỉ chạy trong môi trường DEV, và gộp các phép biến đổi mảng trong `StatisticsView` về 1 vòng lặp duy nhất.
- **Tối ưu Tốc độ Cài đặt PWA gấp 3 lần (Tiered Precache & Cache-on-Demand):**
  - Phân tầng tài nguyên rõ ràng: **Tier A/B** (Giao diện chính, Lịch giảng, Lịch coi thi, Thống kê, Ghi chú, Đa ngôn ngữ) được tải và xác minh nguyên tử 100% ngay khi cài đặt; **Tier C** (Các gói nặng ít dùng ngay như Engine xuất PDF, Font chữ PDF, Excel, DevTools ~2.35 MB) được chuyển sang cơ chế **Cache-on-Demand**.
  - Giữ lại tối đa 1 bản cache liền kề trước đó (`N-1`) khi kích hoạt Service Worker mới để bảo vệ các tab đang mở dở không gặp lỗi `ChunkLoadError` khi tải lazy chunk lúc Offline.
- **Tinh gọn Cây Phụ thuộc (-167 packages) & Nâng cấp Node.js 26 Active LTS:**
  - Gỡ bỏ hoàn toàn `vite-plugin-pwa` và `workbox-window` khỏi `package.json` và `package-lock.json`, loại bỏ 167 gói phụ thuộc trung gian.
  - Nâng cấp môi trường Node.js trên GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/audit.yml`) và cấu hình `.nvmrc` / `.node-version` lên **Node.js 26 (Active LTS)**.

### Fixed
- **Loại bỏ Forced Synchronous Reflow & Top-Level Sync API Calls:**
  - Thay thế `window.innerWidth < 1024` bằng `window.matchMedia('(min-width: 1024px)')` trong `src/core/stores/ui.store.ts` và trì hoãn `Intl.DateTimeFormat().resolvedOptions().timeZone` vào hàm `getDefaultTimezone()` trong `src/core/stores/schedule.store.ts`.
- **Khắc phục triệt để lỗi `npm ci` lệch Lockfile & Badge Phiên bản trên GitHub:**
  - Đồng bộ chuẩn xác `package-lock.json` với `package.json`, bổ sung cơ chế fallback `npm ci || npm install` trên CI workflows và cập nhật badge phiên bản trong `README.md` sang endpoint Dynamic JSON của Shields.io hỗ trợ CalVer (`v2026.11.09`).

## [2026.11.05] - 2026-11-05

### Added
- **Cơ chế Lưu nháp Tự động Buổi học (`Auto-Draft Persistence`):**
  - Xây dựng `draftService` (`src/core/notes/draft.service.ts`) lưu trữ bản nháp ghi chú tạm thời vào `sessionStorage` với cơ chế debounce 300ms, cô lập hoàn toàn giữa các tab trình duyệt.
  - Tự động khôi phục văn bản nháp chưa lưu khi mở lại `NoteModal`, hiển thị huy hiệu thông báo khôi phục nháp trực quan.
  - Tự động dọn dẹp nháp khi người dùng bấm Lưu chính thức hoặc xác nhận Bỏ thay đổi.
  - Cơ chế **Synchronous Flush**: kích hoạt flush đồng bộ toàn bộ draft vào storage ngay trước khi Service Worker kích hoạt reload trang, triệt tiêu rủi ro mất nội dung soạn thảo khi cập nhật PWA đa tab.
- **Tính năng Sao lưu & Khôi phục Toàn bộ Dữ liệu (`Full Backup & Atomic Restore`):**
  - Xây dựng `backupService` (`src/core/backup/backup.service.ts`) xuất toàn bộ 5 nhóm dữ liệu người dùng (`activeSchedule`, `timetable_history`, `tdy_session_notes`, `global_abbreviations`, `preferences`) thành tệp tin duy nhất `tdytime-backup-YYYY-MM-DD.json`.
  - Quy trình khôi phục dữ liệu nguyên tử (Atomic Restore) có snapshot dự phòng rollback tức thì nếu có lỗi trong quá trình ghi storage.
  - Hỗ trợ tương thích ngược (Backward Compatibility) với các tệp JSON `ScheduleData` đơn lẻ.
  - Bổ sung giao diện Sao lưu & Khôi phục tại `SettingsView` (`src/views/settings/BackupRestoreCard.tsx`) với modal tóm tắt nội dung file sao lưu trước khi xác nhận ghi đè.
- **Tiến độ theo Nhóm/Lớp (`GroupProgressCard`):**
  - Bổ sung thẻ thống kê "Tiến độ theo Nhóm/Lớp" ngay sau thẻ "Tiến độ" chung tại `StatisticsView`, giúp theo dõi chi tiết số tiết đã hoàn thành trên tổng số tiết của từng nhóm học phần (`done/total` tiết và `%`).
  - Mặc định ở trạng thái thu gọn (collapsed) kèm cơ chế Lazy-Mount phần thân bảng để không làm tăng mật độ DOM khi mới mở trang.
  - Bố cục tiêu đề 2 dòng chuẩn Mobile-First (tên thẻ ở dòng trên, badge tổng kết `x/x nhóm hoàn thành` ở dòng dưới) tránh tràn chữ trên màn hình nhỏ (`320px–390px`).
- **Bộ sinh Lịch giảng HTML chuẩn UMS (`serializeScheduleToUMSHTML` & `generateMockScheduleHTML`):**
  - Bổ sung hàm kết xuất ngược từ cấu trúc `ScheduleData` sang tài liệu HTML chuẩn UMS (`.hitec-information`, `.hitec-year`, `table.table-bordered`, `.hitec-td-tkbTuan`, `.hitec-td-tkbSang/Chieu/Toi`) trong `src/utils/mockGenerator.ts`.
  - Tích hợp nút **Load HTML** (nạp trực tiếp qua `parseScheduleHTML`) và **Export .HTML** (tải file `.html` thực tế) cùng tùy chọn sinh lịch 10–15 tuần trong `ScheduleBuilderForm` (`DevToolsView`).
  - Bổ sung bộ unit test kiểm thử tạo & đọc lịch HTML thực tế tại `tests/mocks/htmlScheduleBuilder.test.ts` và kiểm toán hiệu năng/dữ liệu tại `tests/ui-audit/stats-performance.test.ts`.

### Changed
- **UI/UX Redesign — StatisticsView (Kiến trúc "Segmented Focus" Mobile-First):**
  - Thiết kế lại bố cục trang Thống kê theo kiến trúc phân tầng **Segmented Focus** gồm 3 tab chuyên biệt (`Tổng quan`, `Xu hướng`, `Lớp & Phòng`) với cơ chế Lazy-Mount chỉ render tab đang chọn, giúp giảm **42%–68% tổng số DOM nodes** và giảm **80%–83% SVG nodes** trên mỗi khung nhìn.
  - Di chuyển thẻ **Bản đồ phân bổ giảng dạy (`HeatmapChart`)** từ tab `Tổng quan` sang tab `Xu hướng` (cùng `WeeklyTrendChart` và `DailyBarChart`), giúp tab `Tổng quan` tinh gọn tối đa (chỉ gồm `TeachingStructureCard` và cụm 4 chỉ số phẳng `InsightCard`).
  - Gom 4 `InsightCard` rời rạc thành cụm chỉ số phẳng (Flat Metric Group `2×2` trên Mobile, `1×4` trên Desktop) dùng đường kẻ phân tách mảnh `divide-slate-100 dark:divide-slate-800`.
  - Chuẩn hóa Segmented Control đạt vùng chạm tối thiểu `44×44px` (`min-h-[44px]`), hỗ trợ điều hướng bàn phím chuẩn WAI-ARIA (`ArrowLeft`, `ArrowRight`, `Home`, `End`) và loại bỏ toàn bộ chữ phụ dưới `12px` (`text-xs` trở lên).
- **Tối ưu hiệu năng tính toán Thống kê ($O(N)$ Single-Pass):**
  - Tách biệt logic tính tiến độ sang pure function `calculateProgressFromIndex` (`src/views/statistics/stats.utils.ts`) duyệt 1 vòng duy nhất qua `sessionsIndex` đã tiền xử lý thay vì duyệt lồng 4 tầng và parse chuỗi ngày liên tục mỗi nhịp render, giúp tăng tốc độ tính toán CPU gấp **~5.4×** (Median `52.01 µs/call` so với `281.47 µs/call` của thuật toán Legacy).
- **Hệ thống Độ bo cong chuẩn TdyTripZ (`Border-Radius Token System`):**
  - Áp dụng hệ thống biến CSS độ bo cong sắc nét, hiện đại từ dự án **TdyTripZ** vào `src/index.css`: `--radius-sm: 6px`, `--radius-md: 8px`, `--radius-lg: 8px`, `--radius-xl: 8px`, `--radius-2xl: 10px` (card chính, giảm từ `16px`), `--radius-3xl: 12px` (modal/panel lớn, giảm từ `24px`).
- **Đồng bộ Dữ liệu Mock HTML sang Học kỳ Hiện tại (`09/2026 – 12/2026`):**
  - Cập nhật toàn bộ các file lịch giảng mẫu trong `tests/mocks/` (`1_schedule_anon_full.html`, `5_schedule_test_ultra_minimal.html`, `scenario-1-base.html`, `scenario-2-empty.html`) sang khung thời gian học kỳ hiện tại từ **tháng 09/2026 đến tháng 12/2026** (tuần lễ hiện tại `02/11/2026 – 08/11/2026` nằm giữa học kỳ), đảm bảo khi tải file mẫu sẽ hiển thị đầy đủ tiến độ Ngày, Tuần, Tháng và Học kỳ theo thời gian thực.
- **Dependencies Upgrade (LTS & Latest):** Nâng cấp toàn bộ các thư viện lên phiên bản mới nhất theo chuẩn LTS / Stable:
  - `react` & `react-dom`: `19.2.8` ⟶ `19.3.1` (React 19 LTS)
  - `react-router-dom`: `7.18.2` ⟶ `7.18.5`
  - `vite`: `8.2.2` ⟶ `8.3.5`
  - `@vitejs/plugin-react`: `6.1.0` ⟶ `6.2.1`
  - `tailwindcss` & `@tailwindcss/postcss`: `4.3.3` ⟶ `4.3.4`
  - `postcss`: `8.5.26` ⟶ `8.5.32`
  - `autoprefixer`: `10.5.4` ⟶ `10.6.2`
  - `terser`: `5.50.0` ⟶ `5.51.2`
  - `zustand`: `5.0.15` ⟶ `5.0.16`
  - `i18next`: `26.3.6` ⟶ `26.7.1`
  - `react-i18next`: `17.0.11` ⟶ `17.1.12`
  - `lucide-react`: `1.33.0` ⟶ `1.67.0`
  - `pako`: `3.0.1` ⟶ `3.0.3`
  - `@tanstack/react-virtual`: `3.14.10` ⟶ `3.14.26`
  - `@react-pdf/renderer`: `4.6.1` ⟶ `4.9.0`
  - `@types/node`: `26.2.0` ⟶ `26.6.6`
  - `@types/react` & `@types/react-dom`: `19.2.18` ⟶ `19.3.0`
  - `@typescript-eslint/eslint-plugin` & `parser`: `8.67.0` ⟶ `8.72.1`
  - `@testing-library/dom` (`10.4.2`) & `@testing-library/react` (`16.3.3`)
  - `jsdom`: `30.0.1` ⟶ `30.1.3`
- **Environment & Engine Standards:**
  - Bổ sung khai báo `"engines": { "node": ">=22.0.0", "pnpm": ">=9.0.0" }` trong `package.json`.
  - Cập nhật CI Workflow (`.github/workflows/ci.yml`) lên Node.js 24 (Active LTS) với `cache: 'pnpm'` và `pnpm/action-setup@v4` (version 11).
- **Stability Locks (Preserved):** Khóa `eslint@8.57.1`, `typescript@6.0.3`, `vitest@4.1.11` và `vite-plugin-pwa@1.3.0` để bảo đảm tương thích hệ thống AST linter và PWA build.

### Fixed
- **Tổng thẩm định Phát hành, Toàn vẹn Dữ liệu & Bảo mật Nhập liệu (Prompt 6 - Release Validation):**
  - Thực hiện kiểm toán toàn diện 7 giai đoạn (Deployment, Data Integrity, Import Security, PWA Lifecycle, Performance, Regression, Rollback).
  - Xác nhận tính an toàn tuyệt đối của bộ phân tích HTML UMS (`parseScheduleHTML`): 6/6 kịch bản injection mã độc (XSS, `onerror`, `onload`, `javascript:`) bị vô hiệu hóa hoàn toàn nhờ cơ chế DOM inert parsing và `.textContent`.
  - Xác minh bảo toàn dữ liệu ngoại tuyến (Offline Resilience): Lịch giảng, ghi chú và từ điển viết tắt không bị mất hoặc ghi đè sau reload và ngắt kết nối mạng.
  - Thiết lập bộ tài liệu thẩm định phát hành hoàn chỉnh tại `tests/release-validation/` gồm 6 báo cáo JSON, Bảng kiểm phát hành (`release-checklist.md`) và Kế hoạch hoàn nguyên (`rollback-plan.md`).
  - Đồng bộ lịch sử cập nhật phiên bản `v2026.11.05` vào giao diện Thông tin ứng dụng (`AboutCard.tsx` / `about.history`).
- **Tinh chỉnh giao diện Tab Thống kê (`GroupProgressCard`, `StatisticsView`, `HeatmapChart`):**
  - Đồng nhất kiểu tiêu đề ở thẻ "Tiến độ theo nhóm lớp" (`text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest`) chuẩn theo hệ thống card trong view. Chuyển dòng thông tin phụ `"x/y nhóm hoàn thành"` sang màu theme blue nhạt (`text-accent-600 dark:text-accent-400`) và bỏ in đậm (`font-normal`), tạo phân cấp thị giác tinh tế và chuẩn WCAG AA.
  - Cập nhật nút thu gọn ở header thống kê: khi kích hoạt thu gọn (`isCollapsed = true`), giữ lại cả thẻ "Tiến độ (tổng quan)" và "Tiến độ theo nhóm lớp", chỉ ẩn thanh Segmented Tabs, các Tab Panels và Banner lịch thi.
  - Tối ưu thanh cuộn ngang cho thẻ Heatmap: chuyển sang căn lề trái trên thiết bị di động (`justify-start sm:justify-center`) tránh lỗi cắt cụt tuần đầu/thứ, đồng thời bổ sung lớp `scrollbar-mobile-visible` hiển thị thanh cuộn rõ ràng và cuộn ngang mượt mà kể cả khi học kỳ kéo dài 15–20 tuần.
- **Tính toàn vẹn Dữ liệu Lịch & Thống kê (`schedule.index.ts` & `analyzer.ts`):**
  - Đồng bộ `data.overrides` (chuyển đổi loại học phần LT/TH thủ công) vào `buildScheduleIndex` và `calculateMetrics` để biểu đồ Cấu trúc giảng dạy và bảng Tiến độ theo Nhóm/Lớp phản ánh tức thì khi người dùng đổi loại học phần.
  - Bổ sung bộ lọc loại bỏ các buổi học bị hủy (`isCancelled`, `cancelled`, `status: 'cancelled'`), khử trùng lặp buổi học có cùng khóa định danh trong cùng ca/ngày, và kiểm tra tính hợp lệ của tiết kết thúc (`hasValidEndTime`).
  - Chuẩn hóa tên phòng học rỗng (`""`) về hằng số `CHUA_RO` ("Chưa rõ") trong `analyzer.ts` và `StatisticsView.tsx`, khắc phục lỗi dòng trống không nhãn trong thẻ Top Phòng học.
- **Tương thích Vite Runtime & Preview Environment:**
  - Cấu hình `server.hmr = false` khi `DISABLE_HMR=true` và chuyển `@vitejs/plugin-react` sang import tĩnh trong `vite.config.ts`, xử lý triệt để lỗi mất preamble React và lỗi WebSocket `Cannot read properties of undefined (reading 'send')`.
- **Tổng kiểm toán Accessibility & UI/UX (WCAG 2.2 Level AA Clean):**
  - Đạt **0 vi phạm Axe-Core** trên toàn bộ 6 view (`Welcome`, `Today`, `Week`, `Semester`, `Stats`, `Settings`) và kiểm thử đa thiết bị qua 6 viewports (`320×568`, `360×800`, `390×844`, `430×932`, `768×1024`, `1024×768`) với `horizontalOverflowPx = 0`.
  - Khắc phục lỗi Critical `button-name`: Bổ sung `aria-label` cho nút ghi chú trên `SessionCard`, nút xuất PDF, nút chuyển đổi view mode và các nút toggle.
  - Khắc phục lỗi Serious `color-contrast`: Nâng cấp các sublabel màu xám mờ (`text-slate-400` ~2.6:1) lên `text-slate-600 dark:text-slate-400` (> 4.5:1). Thay thế badge "Tuần hiện tại" dùng `animate-pulse` mờ chữ bằng badge cố định `bg-blue-700 text-white font-black` (8.6:1).
  - Khắc phục lỗi Moderate `heading-order`: Chuẩn hóa cây tiêu đề phân cấp mạch lạc `h1` (Trang/Giảng viên) ⟶ `h2` (Card/Ngày) ⟶ `h3` (Môn học/Tiết học) trên toàn ứng dụng.
  - Khắc phục lỗi Moderate `landmark-no-duplicate-main`: Thay thế thẻ `<main>` lồng bên trong `TodayView.tsx` bằng `<section aria-label="Lịch hôm nay">`.
  - Khắc phục lỗi Serious `scrollable-region-focusable`: Bổ sung `tabIndex={0}`, `role="region"` và `aria-label` cho các vùng cuộn ngang/dọc (`HeatmapChart`, `CoTeachersTable`, bảng phím tắt, bảng hình thức học).
- **Test Environment Polyfill:**
  - Thiết lập storage mock an toàn trong `src/setupTests.ts` xử lý cơ chế experimental `localStorage` trên Node 22/24/26.
  - Sửa `src/core/stores/schedule.store.initFromStorage.test.ts` để đồng bộ `await` hàm khởi tạo IndexedDB async. Toàn bộ 9 bộ unit tests (63 tests) vượt qua 100%.

## [2026.09.15] - 2026-09-15

### Changed
- **UI/UX Redesign (Today View):** Updated mobile-first layout with unified `rounded-2xl` corners, minimalist borders, and cleaner cards. Fixed next teaching day logic.
- **UI/UX Redesign (Weekly View):** Completely removed horizontal table for mobile view. Implemented a flat, high-density block layout with zebra striping (`bg-slate-50`) to separate sessions seamlessly.
- **IDB Migration:** Migrated history storage from `localStorage` to `IndexedDB` to remove the 5MB limit and auto-migrate old data, resolving synchronous rendering jank.
- **Lazy Loading (Virtualization):** Applied `IntersectionObserver` for Semester & Exam views to eliminate jank when loading long schedules on low-end devices.
- **Upload File Limit:** Added a `< 2MB` HTML file upload limit at the Welcome screen to prevent browser hangs or memory overload.
- **Clean Code & Tech Debt:** Resolved all ESLint warnings and cleaned up unused imports to pass GitHub Actions CI/CD.

## [1.9.4] - 2026-08-21

### Changed
- **UI/UX Audit (F2):** Tăng kích thước vùng chạm (touch targets) cho các nút công cụ (ThemePicker, LanguagePicker, xóa môn thi) lên 44x44px trên mobile và 36x36px trên desktop.
- **UI/UX Audit (F3):** Xóa bỏ các animation lặp vô hạn (như hiệu ứng ping, bounce) để tuân thủ tiêu chuẩn WCAG 2.2.2 Pause, Stop, Hide.
- **UI/UX Audit (F4):** Tăng độ trong suốt và độ mờ của thanh tiêu đề dính (sticky header) ở trang học kỳ giúp đọc rõ chữ khi cuộn.
- **Dependencies Upgrade:** Nâng cấp tất cả thư viện (Vite, React, Tailwind, PWA, Vitest...) lên latest LTS/Stable version qua `pnpm up --latest`.
- **Stability Lock:** Khóa `eslint@8.57.1` và `typescript@6.0.3` để tránh các breaking changes nghiêm trọng ảnh hưởng đến hệ thống AST parser và plugin.

### Fixed
- **UI/UX Audit (F1):** Sửa cấu trúc vùng thả file tải lên (upload dropzone) từ div thành thẻ label và đảm bảo input file hỗ trợ focus từ bàn phím.
- **UI/UX Audit (F5):** Bổ sung text sr-only cho trạng thái "Đang thi" và "Sắp diễn ra" trong bảng danh sách môn thi để hỗ trợ trình đọc màn hình.
- **Lint Cleanup:** Sửa lỗi React hooks triệt để (stale closures, set-state-in-effect) và xóa bỏ 100% cảnh báo ESLint.
- **Tech Debt:** Tái cấu trúc thư mục, hệ thống hóa tài liệu Audit và Changelog để dễ theo dõi.
- **Performance:** Áp dụng Lazy-load cho thư viện `@react-pdf/renderer` giúp loại bỏ hoàn toàn library nặng ra khỏi main bundle lúc tải trang.
- **Core Parser:** Tối ưu hóa Regex nhận diện nhóm Thực hành (TH), hỗ trợ các biến thể nâng cao như `...TH1`.
- **History Service:** Cập nhật bộ sinh mã (ID Generator) sử dụng `crypto.randomUUID()` an toàn.
- **Testing & CI/CD:** Di chuyển file Mock HTML về chuẩn `tests/mocks/`, viết đủ 15 unit tests cho parser và thiết lập thành công GitHub Actions Pipeline.
- **Dependency Tracking:** Khôi phục `pnpm-lock.yaml` bị thiếu để đảm bảo deterministic build trên CI.
- **Test Coverage & Parity:** Viết test cho `useTodayData` mock time; add test fixtures mới; tích hợp script check i18n parity vào CI.
- **Doc-Drift:** Sửa `ARCHITECTURE.md` đồng bộ với cấu trúc folder mới.

## [1.9.3] - 2026-05-07

### Added
- **i18n PDF & DevTools:** Đa ngôn ngữ cho báo cáo PDF và DevTools UI (Multilingual support).

### Changed
- **Build Optimization:** Tách chunk cho thư viện PDF, giúp giảm dung lượng và tăng tốc độ tải.

### Fixed
- **Stability & Lint:** Sửa lỗi Reset Data, loại bỏ circular dependency và dọn dẹp >100 lỗi ESLint.

## [1.9.2] - 2026-05-06

### Added
**Ghi chú (Notes):**
- **Persistent Notes:** Cho phép thêm/sửa/xóa ghi chú cho từng tiết học, tự động lưu vào `localStorage`.
- **UI Integration:** Hiển thị Badge ghi chú trên `SessionCard` và tích hợp `NoteModal` chuyên nghiệp.
- **Global Control:** Thêm tùy chọn "Xóa toàn bộ ghi chú" trong phần Cài đặt.

**Xuất báo cáo PDF Pro:**
- **New Engine:** Chuyển sang `@react-pdf/renderer` cho báo cáo dạng vector, text-searchable, chất lượng in ấn chuyên nghiệp.
- **Shared Report Component:** Component `<ScheduleReport />` dùng chung cho cả lịch Tuần và Học kỳ.
- **Semester PDF:** Hỗ trợ xuất báo cáo đa trang cho toàn bộ học kỳ, bao gồm dòng tổng kết tổng số tiết.
- **Brand Identity:** Tích hợp Favicon inline và thông tin trường (DHYD Huế) vào Header/Footer báo cáo.

**Xuất CSV Nâng cao:**
- **Excel Compatibility:** Thêm UTF-8 BOM giúp mở file trực tiếp bằng Excel không bị lỗi font Tiếng Việt.
- **Localized Headers:** Tiêu đề cột được dịch tự động theo ngôn ngữ hệ thống.

### Changed
- **Download Reliability:** Sử dụng `file-saver` thay cho manual anchor hack, đảm bảo tên file ổn định trên Chrome/Safari di động.
- **Bundle Optimization:** Loại bỏ `html2canvas` và `jspdf`, cấu hình `manualChunks` cho `@react-pdf/renderer`.
- **Pre-deploy Audit:** Dọn dẹp mã rác, legacy refs và debug logs trên toàn bộ dự án.

### Fixed
- **Oklch PDF Bug:** Xử lý lỗi crash khi xuất PDF với theme sử dụng hệ màu `oklch()` bằng cơ chế fallback màu Canvas.
- **TodayView Filter:** Đồng bộ logic lọc giảng viên (`isMainTeacher`) giúp TodayView hiển thị chính xác theo cài đặt.

### Technical
- Cấu hình `optimizeDeps` và `pako` để tương thích `@react-pdf/renderer` với Vite 8.
- Triển khai `notes.store.ts` sử dụng Zustand persist middleware.

## [1.9.1] - 2026-04-14

### Added
**ExamView UX Polish:**
- Visual Anchor 2.0: Kết hợp `dot + ring + STT` cho buổi thi tiếp theo, đồng bộ với DESIGN.md Visual Anchors.
- Completed Section Grouping: Phân nhóm buổi đã hoàn thành theo ngày (`Thứ, DD/MM/YYYY`) giúp quét timeline nhanh hơn.
- Collapsible Completed List: Tích hợp `<details>` với custom `ChevronDown`, auto-collapse khi ≥5 items để tiết kiệm không gian mobile.

### Changed
**ExamView Layout Refinement:**
- Two-Row Architecture: Chuyển `ExamRow` sang layout 2 hàng (Top: Môn + Giờ | Bottom: Chi tiết + Phòng) đảm bảo thẳng hàng tuyệt đối theo trục ngang.
- Alignment Tokens: Chuẩn hóa `TIME_COL_CLASS` (`w-[60px] font-mono tabular-nums`) + `RIGHT_COL_CLASS` để Time/Room luôn căn phải đồng bộ.
- Secondary Info Styling: Chuyển thông tin phụ (vai trò, loại thi) sang `text-[11px] text-slate-500 normal-case lowercase` + `whitespace-nowrap` để giảm visual noise.
- Long Course Name Handling: 
  - Chế độ `table`: `truncate` + `title` tooltip.
  - Chế độ `table-detailed`: `line-clamp-2` + `break-words` để cân bằng thông tin/không gian.

**Performance:**
- React.memo Optimization: Bọc `ExamRow` và `CompletedExamRow` trong `React.memo` để ngăn re-render không cần thiết khi viewMode thay đổi.
- Fixed Container Height: Dùng `min-h-[52px] + flex-col` để Row 2 luôn neo vị trí cố định, loại bỏ layout jump (đã fix lỗi cutoff nội dung ở 1.9.1-hotfix).

### Fixed
- Horizontal Misalignment: Khắc phục lỗi Time/Room bị lệch khi tên môn dài/ngắn khác nhau giữa các row.
- Completed Section Width: Đồng bộ `RIGHT_COL_CLASS` (`w-[60px]`) giữa Active và Completed rows, đảm bảo căn lề phải tuyệt đối.
- Dark Mode Contrast: Nâng cấp màu text phụ từ `slate-400` → `slate-500` để đạt WCAG AA contrast trong Completed section.
- Layout Cutoff: Sửa lỗi mất nội dung hàng khi layout có chiều cao cố định quá thấp, chuyển sang `min-h-[52px]`.

### Technical
- Extracted `RIGHT_COL_CLASS` token vào đầu file `ExamView.tsx` để reuse giữa `ExamRow` và `CompletedExamRow`.
- Removed nested divs in Time/Room column → giảm 2 level DOM depth per row.
- Centralized mock-aware time calculation via `useCalculatedTime` hook.

## [1.9.0] - 2026-04-13

### Added

- **Lịch coi thi (Exam Invigilation Module)**:
    - **Module độc lập**: Kiến trúc tách biệt hoàn toàn (`src/core/exam/`, `exam.store.ts`) đảm bảo Zero Regression Risk cho logic lịch giảng chính.
    - **Parser đa năng**: Hỗ trợ paste dữ liệu TSV (Mã học phần, Phòng, Giờ thi...) ngay từ WelcomeView.
- **UI Dual Mode**:
    - **Card View**: Nhóm theo ngày, layout 3 dòng chuẩn mobile.
    - **Table View (Mới)**: Thiết kế lại bằng Flexbox (thay thế HTML Table), bỏ Header row, nhóm thông minh theo Ngày/Buổi (Sáng/Chiều/Tối). Layout 2 cột (Môn | Giờ/Phòng) tối ưu Mobile-first.
- **Smart Entry Points**:
    - **TodayHeader**: Pill Badge động hiển thị số buổi thi trong tuần (tự động ẩn nếu không có thi trong 14 ngày).
    - **StatisticsView**: Thêm điều hướng nhanh xuống cuối màn hình.
- **Live Status**: Indicator "Đang diễn ra" (Chấm Pulse Accent) tại chế độ Bảng giúp nhận biết ca thi hiện tại.

### Changed

- **Table View Architecture**: Chuyển từ `<table>` sang Flexbox 2 cột giúp tiết kiệm không gian, loại bỏ cuộn ngang, cải thiện tốc độ quét thông tin.
- **Navigation & UX**:
    - Cải thiện luồng điều hướng sau khi Xóa lịch (tự động về Today hoặc Welcome).
    - Thêm Toast xác nhận khi xóa.
    - Ẩn tự động các buổi (Sáng/Chiều/Tối) không có lịch tại chế độ Bảng.

### Performance

- **Zero-Jank**: Sử dụng lazy-loading cho ExamView và precomputed time strings.
- **Mobile Optimization**: Giao diện Bảng đảm bảo không gây Horizontal Scroll trên thiết bị màn hình hẹp.

## [1.8.0] - 2026-04-12

### Added

- **Flat Index Architecture**: Chuyển toàn bộ truy vấn dữ liệu sang mảng phẳng $O(1)$ thông qua `sessionsIndex`, loại bỏ nested traversal.
- **Semester Boundary Detection**: Bổ sung `semesterBounds` & `maxWeekIdx` lưu trữ làm Single Source of Truth tập trung, quản lý trạng thái kết thúc Học kỳ một cách tinh tế.
- **Today View Semester Banner**: Hiển thị banner "🎉 Học kỳ đã hoàn thành!" ngay khi tiết cuối kết thúc, trong khi vẫn giữ danh sách session để review. Banner xuất hiện với animation bounce nhẹ, tự ẩn khi sang ngày mới.
- **Performance Budget CI**: Automated Lighthouse checks với thresholds TBT < 50ms, CLS = 0, FCP < 1s.

### Changed

- **Native Rendering Optimization**: Cấu trúc lại thẻ Xem Học kỳ sang Native Rendering thuần + `scrollIntoView()`. Xử lý dứt điểm các rủi ro đo đạc sai lệch layout và "mất tuần" mà cơ chế render ảo mang lại, code gọn và nhẹ hơn rất nhiều (tốn < 1ms rendering cho ~200 tiết).
- **Semester End Boundary**: Chuyển điều kiện "Semester Ended" từ "ngay khi session cuối kết thúc" sang "sau 23:59 UTC của ngày chứa session cuối". Giúp giảng viên vẫn xem lại được lịch tuần cuối để tổng kết trong buổi tối/cuối tuần. Navigation logic ("Current" button) ưu tiên tìm tuần hiện tại trước khi check semester end state.
- **SessionCard**: Giờ chỉ bind precomputed strings, loại bỏ hoàn toàn các hàm chuyển đổi thời gian (zero runtime date logic).
- **useWeeklyData/useSemesterData**: Tái cấu trúc hooks để trả về grouped `FlatSession[]`, giúp engine filter hoạt động cực nhanh $O(N)$ trên mảng tuyến tính.
- **PWA Update UX**: Tinh giản thẻ thông báo nâng cấp phiên bản thành 2 dòng, đồng bộ màu sắc nhẹ nhàng và tự nhiên theo Theme.

### Fixed

- **Semester Context Sync**: Giải quyết triệt để lỗi View Tuần bị kẹt và tự động xoá trắng lịch giảng dạy khi người dùng đang xem lại lịch học ở phiên bản mà Học kỳ đã qua đi.
- **WeekCardLayout Vertical View**: Khắc phục lỗi SessionCard bị cắt chiều cao ở chế độ xem dọc. Loại bỏ `overflow-hidden`, `h-full`, và `flex-1` wrapper gây ép layout sai. Bổ sung `min-w-0` + `shrink-0` để ổn định grid trên mọi viewport.

### Performance

- **Scroll FPS**: Duy trì ngưỡng khung hình đỉnh kim 60fps stable trên thiết bị di động (kể cả tệp 17+ weeks đầy đủ tiết).
- **Total Blocking Time**: < 50ms cho mọi giao diện (Lighthouse CI enforced).
- **First Contentful Paint**: < 1.0s nhờ Critical CSS + precomputed data.

## [1.7.2] - 2026-04-09

### Added

- **Zustand Sessions Indexing**: Triển khai hệ thống index phẳng (`sessionsIndex`) trong store, cho phép truy vấn tiết học hiện tại/kế tiếp chỉ trong $O(1)$ thay vì scan toàn bộ dữ liệu thô mỗi lần render.
- **Event-based Timing Framework**: Thay thế cơ chế polling "mỗi phút" bằng hệ thống lập lịch dựa trên sự kiện (`setTimeout`). Ứng dụng giờ đây "ngủ" hoàn toàn khi ở trạng thái idle, chỉ tỉnh dậy khi có sự thay đổi trạng thái tiết học thực tế.
- **Resilient Time Synchronization**: Bổ sung cơ chế tự động đồng bộ lại thời gian thông qua `visibilitychange` và `focus` events, đảm bảo Dashboard luôn chính xác ngay khi người dùng quay lại tab sau khi máy tính sleep.

### Changed

- **Today View Execution Surgery**: Tái cấu trúc toàn diện hook `useTodayData`, tách biệt logic tính toán thời gian khỏi render path của React.
- **Stable Component Context**: Tối ưu hóa `SessionCard` và `SessionList` để sử dụng tham chiếu props ổn định và precomputed time strings, giảm thiểu tối đa chi phí render thừa.

### Fixed

- **Main-thread CPU Spikes**: Loại bỏ hiện tượng CPU spike định kỳ mỗi 60 giây, đạt mức tiêu thụ tài nguyên gần như bằng 0 khi Dashboard ở trạng thái tĩnh.

## [1.7.1] - 2026-04-09

### Added

- **Instant Offline-First Architecture**: Chuyển đổi Service Worker sang chiến lược `CacheFirst` cho tài nguyên điều hướng (HTML shell). Ứng dụng giờ đây khởi động gần như tức thì (~100ms) từ lần mở thứ hai, ngay cả khi không có kết nối mạng.
- **Critical CSS Inlining**: Trích xuất và nhúng trực tiếp CSS khung xương (app shell) vào `index.html`, loại bỏ hiện tượng giật cục giao diện khi bắt đầu tải và cải thiện điểm FCP.
- **SEO & Search Hygiene**: Bổ sung file `robots.txt` chuẩn hóa để ngăn chặn các máy chủ (như Vercel) phục vụ nhầm file HTML cho các trình thu thập dữ liệu, cải thiện khả năng chỉ mục.

### Changed

- **Granular Bundle Splitting v2**: Tái cấu trúc mạnh mẽ quy trình phân mảnh bundle (`manualChunks`). 
    - Cô lập React Core vào `vendor-react` (giảm file chính từ 341KB xuống **187KB**, ~45% size).
    - Tách biệt `i18n`, `router` và `utils` thành các chunk độc lập để tối ưu song song hóa.
- **Non-Blocking Resource Loading**: 
    - Chuyển Google Fonts sang chế độ tải bất đồng bộ (Async preload) để không chặn tiến trình render.
    - Trì hoãn việc tải và khởi tạo Vercel Analytics/Speed Insights thông qua `requestIdleCallback` (defer 2-3 giây), giải phóng luồng chính cho trải nghiệm người dùng mượt mà nhất.
- **WCAG Accessibility Polish**:
    - Nâng cấp độ tương phản màu chữ từ `slate-400` lên `slate-500` tại các vị trí quan trọng để đạt chuẩn WCAG AA.
    - Bổ sung `aria-label` cho các nút đóng và tương tác trong PWA Update Handler.

### Fixed

- **CSP Inline Script Security**: Khắc phục lỗi bảo mật CSP bằng cách cung cấp SHA-256 hash cho script Dark Mode nội bộ, thay thế cho chính sách `unsafe-inline` kém an toàn.
- **PWA Precache Manifest**: Đồng bộ hóa `index.html` vào danh sách precache một cách chính xác để hỗ trợ chiến lược `CacheFirst` hoạt động ổn định 100%.

## [1.7.0] - 2026-04-06

### Added

- **Vite 8 & Rolldown Migration**: Nâng cấp toàn diện hạ tầng build lên Vite 8.0.5, tích hợp **Rolldown** (Rust-based bundler) và **Oxc** để tối ưu hóa tốc độ và độ tin cậy.
- **Immortal Infrastructure**: Triển khai `vercel.json` với chính sách `Cache-Control: public, max-age=31536000, immutable` cho toàn bộ hashed assets, đạt mốc **0.0 KB JS transfer** (Warm Load).

- **Build Performance Boost**: Giảm thời gian build từ 7.0s xuống còn **1.6s** (nhanh hơn ~77%) nhờ sức mạnh của Rolldown.
- **Granular Splitting Protocol**: Tái cấu trúc chiến lược chunking (`manualChunks`) và modulePreload để tối ưu hóa song song hóa trên HTTP/2.
- **Prompt-based Update UX**: Chuyển đổi từ `autoUpdate` sang `prompt-based` cho PWA, mang lại quyền kiểm soát phiên bản cho người dùng và tránh ngắt quãng trải nghiệm đột ngột.

### Fixed

- **PWA Lifecycle Breakthrough**: Giải quyết triệt để lỗi "Kẹt phiên bản" bằng cách loại bỏ `index.html` khỏi danh sách Precache và áp dụng chiến lược `NetworkFirst` (với networkTimeout 3s) cho Navigation requests.
- **Update Handler Refactor**: Tái cấu trúc logic Service Worker để xử lý dứt điểm các lỗi Stale closures (via Refs), Memory leaks (Cleanup timeouts), và xung đột giao diện (Toast overlap).
- **Silent Update Hygiene**: Bổ sung cơ chế bảo vệ Navigator và làm sạch mảng Timeout, đảm bảo ứng dụng vận hành ổn định 100% trong môi trường Production.

### Changed

- **lucide-react v1.7.0**: Nâng cấp từ v0.x lên v1.x — brand icons (Github, Facebook...) đã bị loại bỏ theo chính sách bản quyền, thay thế bằng inline SVG.
- **@vercel/speed-insights v2.0.0**: Chuyển sang MIT license, tích hợp Resilient Intake giúp thu thập dữ liệu hiệu năng ổn định hơn.
- **react-i18next v17.0.2**: Patch update — cải thiện độ ổn định.

## [1.6.0] - 2026-04-03

### Added

- **TypeBadge System**: Ra mắt component `TypeBadge` tập trung (configuration-driven) thay thế toàn bộ logic rẽ nhánh rời rạc, đảm bảo hiển thị Loại học phần (LT/TH) nhất quán và an toàn.
- **Auto-Practice Detection**: Nâng cấp Parser tự động nhận diện tiền tố "TT " (Thực tập) trong tên môn để phân loại chính xác là học phần Thực hành (TH).

### Changed

- **Unified Column Widths**: Tối ưu hóa `WeekTableLayout` với độ rộng cột T2-T7 bằng nhau tuyệt đối (table-fixed). Cột Chủ Nhật tự động thu nhỏ khi không có lịch để tiết kiệm không gian.
- **Session Card Normalization**: Triển khai chiến lược "Strictly 3-Line" cho `WeeklyCard`, ép vùng tên môn chiếm 2 dòng (`min-h-[2.4em]`) giúp các thẻ luôn đồng nhất về chiều cao.
- **Layout Stabilization**: Xử lý triệt để lỗi chồng lấn card trong view Học kỳ bằng cơ chế "Overflow Containment" (min-w-0, w-0, overflow-hidden) tại cấp độ ô bảng.
- **Room Truncation**: Tên phòng quá dài hiện được cắt ngắn thông minh kèm thuộc tính `title` để xem đầy đủ khi hover trên Desktop.

## [1.5.0] - 2026-03-30

### Added

- **Theme Picker Pro**: Ra mắt giao diện menu chọn màu chọn lọc, thay thế cơ chế xoay vòng ngẫu nhiên. Bổ sung 7 bảng màu Accent (Blue, Green, Pink, Violet, Red, Yellow, Grey).
- **Sticky Navigation**: Bảng dữ liệu ở màn hình Học kỳ (Semester) hiện được trang bị tính năng neo cố định tiêu đề bảng (sticky headers) giúp cuộn trang dễ dàng hơn.
- **Responsive Sidebar**: Thanh điều hướng tự động tối ưu và đồng bộ hiển thị hoàn hảo trên các thiết bị di động.

### Changed

- **Architecture Refactoring**: Tách bạch hoàn toàn logic nghiệp vụ (Domain Logic) ra khỏi hệ thống lớp UI gốc (Generic UI).
  - Di dời `SessionCard.tsx` từ `ui/composites/` sang thư mục chuyên gia `views/shared/`.
  - Tách lưới thời gian giảng dạy `PeriodStandardsCard` ra khỏi `AboutCard`, đảm bảo linh hoạt theo Single Responsibility.
- **Semester Alignment**: Chuẩn hóa độ rộng các cột (48px) trên màn hình Học kỳ, đảm bảo đồng bộ lưới (grid alignment) chính xác 100% với màn hình Lịch tuần để tạo ra chuẩn UI SaaS chuyên nghiệp.
- **Tech Stack Upgrade**: Nâng cấp TypeScript 6.0 và bumb up hàng loạt core dependencies như `React 19`, `TailwindCSS v4`, `Zustand v5`, `Vite v6` phiên bản ổn định nhất.

## [1.4.0] - 2026-03-27

### Added

- **Shared UI Architecture**: Tái cấu trúc giao diện Lịch tuần & Học kỳ sử dụng hệ thống Component dùng chung (`WeekTableLayout`, `WeekCardLayout`), đảm bảo sự đồng nhất 100% giữa các góc nhìn.
- **Performance Optimization**: Tối ưu hóa quá trình Render tại tab Học kỳ bằng cách tiền tính toán dữ liệu lọc (Pre-calculated filters) và áp dụng `React.memo`, cho phép mở hàng chục tuần mượt mà.

### Fixed

- **Unique Key Collisions**: Xử lý triệt để lỗi React warning "Unique Key" trong console bằng cách sửa lại `vi.json` (trùng phiên bản v0.5.0) và gán key duy nhất cho các danh sách.
- **Navigation Latency**: Tối ưu hóa logic nhận diện giảng viên (`isMainTeacher`) bằng `useMemo` và `useCallback`, loại bỏ độ trễ 1-2 giây khi chuyển sang tab Thống kê/Cài đặt.

## [1.3.0] - 2026-03-26

### Added

- **Performance Boost (Zero-Dep SVG)**: Loại bỏ hoàn toàn thư viện Recharts giúp giảm **374KB** bundle size.
- **Improved LCP**: Tốc độ tải trang cải thiện vượt bậc, LCP từ 7.0s xuống còn **1.8s** (nhanh hơn ~74%).
- **Heatmap Evolution**: Bản đồ phân bổ giảng dạy phong cách GitHub với lưới ô vuông đồng nhất.
- **Precision Rounding**: Tất cả số liệu phần trăm hiện hiển thị với 1 chữ số thập phân (e.g., `100.0%`, `0.0%`).
- **Shift Donut Chart**: Biểu đồ phân bổ Sáng/Chiều/Tối với dải màu nhạt-đậm mượt mà.

### Changed

- Replaced `recharts` with custom, lightweight SVG chart implementation.
- Updated heatmap day labels to abbreviated format (T2-CN) for better space utilization.
- Center-aligned heatmap for small screens and left-aligned with scroll for overflow.
- Improved remainder-balancing algorithm to ensure chart totals are always exactly `100.0%`.

## [1.2.0] - 2026-03-25

### Added

- **Theme Picker UI**: Thay thế cơ chế xoay vòng theme bằng Menu chọn màu chuyên nghiệp giúp cá nhân hóa không gian làm việc tức thì.
- **Accent Palettes+**: Bổ sung bộ 7 bảng màu cao cấp (Blue, Green, Pink, Violet, Red, Yellow, Grey) với hệ thống CSS token đồng bộ.
- **StatsHeader Evolution**: Tinh chỉnh thanh tiêu đề thống kê, tích hợp khả năng thu gọn/mở rộng và căn lề lưới hoàn hảo.
- **Multilingual Chart Support**: Nâng cấp toàn bộ các biểu đồ SVG với khả năng hỗ trợ đa ngôn ngữ hoàn diện cho nhãn và chú giải.
- **Theme Migration Engine**: Hệ thống ánh xạ thông minh giúp chuyển đổi an toàn từ các ID giao diện cũ sang quy trình đặt tên thống nhất mới.

### Changed

- **StatsHeader Refinement**: Nhất quán bố cục tiêu đề KPI với thông tin giảng viên, đơn giản hóa các chỉ số và thêm nút gạt phản hồi responsive.
- **GitHub-Style Heatmap**: Thiết kế lại biểu đồ phân bổ giảng dạy thành lưới chuyên nghiệp, nhỏ gọn với khả năng căn chỉnh và xử lý tràn thông minh.
- **Optimized Shift Palette**: Cập nhật biểu đồ Donut Sáng/Chiều/Tối với dải màu nhạt-đến-đậm mượt mà dựa trên sắc độ theme.
- **UI Flow Refinement**: Sắp xếp lại thứ tự điều hướng (Hôm nay, Tuần, Học kỳ, Thống kê, Cài đặt) phù hợp hơn với thói quen sử dụng thực tế.

### Fixed

- **UI Grid Alignment**: Hoàn thiện căn lề `border-l` giữa dải KPI và các cột Dashboard cho luồng thị giác liền mạch.
- **Zero-Sum Logic**: Đảm bảo tổng phần trăm biểu đồ đa phân đoạn luôn đạt chính xác 100.0% bằng thuật toán điều chỉnh số dư thông minh.
- **Sidebar UX**: Loại bỏ hiện tượng nhấp nháy và trượt bố cục trong quá trình thu gọn hoặc mở rộng thanh bên.

## [1.1.0] - 2026-03-23

### Added

- **E2E Testing Sandbox:** Introduced a secret `/#/demo` route hidden on the Welcome view (triggered by tapping the version number 5 times).
- **Time Bending Mock Engine:** Added global `mockState` infrastructure in Zustand to safely isolate and run time-accelerated simulation tests.
- **Unified Empty State:** A dedicated "No Schedule" view dynamically merging empty daily spaces with future context.
- **Demo Data Fixtures:** Sample UMS source HTML templates now stored gracefully inside `public/mocks/` for seamless QA automation.

### Changed

- **UI Typography Sync:** Unified metric fonts to ensure identical visual alignment between the Instructor's Avatar icon and the Master Card component per structural guidelines.
- **File System Refactoring:** Consolidated `src/store/` into `src/core/stores/` and `src/components/` into structured atomic `src/ui/` directories to better accommodate composability. 

### Fixed

- **Resume-From-Sleep Syncing:** Implemented robust `visibilitychange` lifecycle triggers in `TodayView` and `StatisticsView` to strictly reset component timers and evaluate schedule phase instantly when devices exit idle/sleep mode.
- **Phase Transition Accuracy:** Fine-tuned `getSessionStatus` loop matching with rigid strict `< endMin` bounds rather than `<=`, ensuring periods correctly classify exactly the moment a lesson crosses end-boundary thresholds.
- **Component Imports:** Addressed missing dynamic imports referencing `SessionCardSkeleton` and `AppLayout` causing Vite routing failures during lazy suspensions.

## [1.0.0] - 2026-02-26

### Added / Changed

- **Official Release v1.0.0**: Hoàn diện hệ thống PWA với tính năng kiểm tra cập nhật chủ động.
- **Improved PWA Experience**: Thêm nút kiểm tra cập nhật trong Cài đặt và thông báo cài đặt ứng dụng.
- **Brand Identity**: Đồng bộ hóa logo SVG trên toàn bộ các màn hình Chào mừng và Cài đặt.
- **UI Optimization**: Tinh chỉnh khoảng cách và kích thước logo giúp giao diện thoáng đãng và hiện đại hơn.

## [0.9.0] - 2026-02-05

### Added / Changed

- **Lightning Fast Performance**: Tối ưu hóa toàn diện giúp ứng dụng tải tức thì (Load Time ~176ms) và đạt điểm hiệu năng tuyệt đối.
- **Smart Bundle Split**: Tách thông minh các thư viện nặng (Biểu đồ) khỏi luồng chính, giúp trải nghiệm mượt mà ngay từ lần chạm đầu tiên.
- **Dynamic Layout Loading**: Cơ chế tải giao diện theo nhu cầu (Lazy Loading) giúp tiết kiệm dữ liệu và tăng tốc độ hiển thị.

## [0.8.2] - 2026-02-04

### Added / Changed

- **Header UI Evolution**: Đưa nút chuyển Dark Mode lên Header với phong cách tối giản (Minimalist icon), giúp thao tác nhanh và là chỉ báo trực quan cho việc cập nhật bản mới.
- **Hard Refresh Signal**: Thay đổi cấu trúc Header để ép trình duyệt di động nhận diện sự thay đổi giao diện, giúp thoát khỏi tình trạng kẹt Cache cũ.

## [0.8.1] - 2026-02-04

### Added / Changed

- **PWA Self-Healing**: Cơ chế ép buộc làm mới Cache để xử lý triệt để lỗi lời chào bị kẹt trên thiết bị di động.
- **Timezone Reactive**: Tối ưu hóa việc nhận diện múi giờ hệ thống giúp lời chào nhảy đúng Sáng/Chiều/Tối tức thì.

## [0.8.0] - 2026-02-04

### Added / Changed

- **Smart Countdown**: Hệ thống đếm ngược học kỳ mới trực quan với số đếm 2 chữ số và tiêu đề đổi màu theo tiến độ thời gian.
- **Today View Optimized**: Đồng nhất thiết kế thẻ bài giảng LIVE/Pending và thu gọn danh sách đã hoàn thành một cách tinh tế.
- **Multi-Teacher Footer**: Tự động hiển thị tên GV trên dải màu Footer Strip khi tắt bộ lọc, hỗ trợ theo dõi lịch dạy đa giảng viên.
- **Minimalist UI Refinement**: Rút gọn định dạng ngày tuần với ký tự mũi tên (→) và tối ưu hóa không gian hiển thị (pb-7/pb-10).
- **Scroll & Layout Fix**: Loại bỏ các thanh chỉ báo cuộn không hoạt động và xử lý triệt để lỗi cuộn dư thừa trên tab Hôm nay.

## [0.7.0] - 2026-02-03

### Added / Changed

- **PageSpeed 90+**: Tối ưu hóa hiệu năng đạt chuẩn Core Web Vitals (LCP < 2.5s).
- **Accessibility Verified**: Đạt chuẩn tương phản màu sắc (WCAG AA) và hỗ trợ điều hướng ARIA toàn diện.
- **Smart Cache**: Cơ chế lưu trữ đệm thông minh giúp ứng dụng tải tức thì.
- **PWA Pro**: Nâng cấp biểu tượng maskable và hiệu chuẩn manifest cho trải nghiệm App native.

## [0.6.0] - 2026-02-02

### Added / Changed

- **Premium Refinement**: Tinh chỉnh toàn bộ tab Cài đặt và Thống kê để đạt độ nén thông tin và thẩm mỹ cao nhất.
- **Auto-Logic**: Tích hợp khả năng tự động bóc tách loại hình giảng dạy và rút gọn tên môn học thông minh trên toàn ứng dụng.
- **Stability Pro**: Xử lý triệt để các lỗi điều hướng và nâng cao độ ổn định nền tảng (v0.6.0).

## [0.5.1] - 2026-02-02

### Added / Changed

- **Data-Centric Today**: Thiết kế lại hoàn toàn thẻ Hôm nay với triết lý dữ liệu là trung tâm, phù hợp giảng viên và người dùng lớn tuổi.
- **Session Status System**: Hệ thống trạng thái buổi giảng 3 cấp (Chưa đến giờ / Đang giảng dạy / Hoàn thành) với phân biệt thị giác rõ ràng.
- **Semester Intelligence**: Logic nhận diện ranh giới học kỳ thông minh với 4 trạng thái empty states chuyên biệt.
- **Mobile-First Cards**: Layout 3 cột tối ưu cho mobile (Thời gian | Thông tin | Phòng) với độ ưu tiên hiển thị chuẩn hóa.

## [0.5.0] - 2026-02-01

### Added / Changed

- **System Refactor**: Kiểm kê (Audit) và tái cấu trúc toàn diện mã nguồn, nâng cao sự ổn định và an toàn logic 100%.
- **Performance Core**: Tối ưu hóa hiệu suất render với công nghệ Memoization, loại bỏ hoàn toàn các điểm nghẽn tính toán.
- **Clean Utilities**: Chuẩn hóa bộ công cụ xử lý ngày tháng (ScheduleUtils), giảm thiểu 30% mã lặp và tăng độ tin cậy.

## [0.4.0] - 2026-01-31

### Added / Changed

- **Smart Filtering**: Hệ thống bộ lọc thông minh tự động ẩn để tối ưu không gian, đi kèm chỉ báo hoạt động trực quan.
- **Privacy Mode**: Tính năng bảo mật linh hoạt tại trang Thống kê giúp che giấu thông tin chi tiết khi cần thiết.
- **Mobile Horizontal Scrolling**: Chuẩn hóa trải nghiệm cuộn ngang cho bảng lịch trình tuần trên di động.
- **Visual Unification**: Đồng bộ hóa giao diện toàn ứng dụng.

## [0.3.0] - 2026-01-31

### Added / Changed

- **Premium Minimal Language**: Triết lý thiết kế tinh giản, sang trọng với hiệu ứng Glassmorphism và layout tập trung tối đa vào dữ liệu.
- **Semester Timeline**: Trải nghiệm dòng thời gian học kỳ hoàn toàn mới, tự động điều hướng thông minh và tối ưu không gian hiển thị.
- **Insights Card**: Hệ thống thẻ phân tích thế hệ mới, biến dữ liệu thô thành những nhận định trực quan, sống động.
- **Visual Performance**: Tối ưu hóa các hiệu ứng chuyển cảnh mượt động, tạo cảm giác như ứng dụng Native cao cấp.

## [0.2.0] - 2026-01-29

### Added / Changed
- **Welcome Center**: Không gian khởi đầu được thiết kế lại theo tiêu chuẩn App chuyên nghiệp với bộ nhận diện TdyTime duy mỹ.
- **Conflict Intelligence**: Trí tuệ phân tích tự động phát hiện xung đột thời gian và không gian, đảm bảo lịch trình chuẩn xác 100%.
- **Smart History**: Khả năng ghi nhớ và truy cập tức thì các lịch trình gần đây, loại bỏ hoàn toàn thao tác nạp lại dữ liệu.
- **Interface Polish**: Tinh chỉnh các thành phần giao diện nhỏ (Tabs, Toasts, Badges) đạt độ hoàn thiện đồng nhất.

## [0.1.0] - 2026-01-27

### Added / Changed
- **Mobile Prowess**: Tái định nghĩa trải nghiệm di động với hệ thống Tab Bar và cử chỉ Swipe (vuốt) tự nhiên để điều hướng tuần.
- **Identity Refresh**: Cập nhật hệ thống Icon và Splash screen theo tiêu chuẩn PWA hiện đại.
- **Dashboard Insights**: Nâng cấp biểu đồ phân bổ và thẻ tóm tắt giúp GV nắm bắt lịch dạy trong 3 giây.

## [0.015] - 2026-01-26

### Added / Changed
- **Executive Dashboard**: Thiết kế lại toàn bộ màn hình Thống kê theo phong cách quản trị tinh gọn.
- **Color-Coded Alerts**: Hệ thống cảnh báo trực quan bằng màu sắc giúp nhận diện các điểm nóng và tuần quá tải tức thì.

## [0.012] - 2026-01-22

### Added / Changed
- **The Blue Revolution**: Chuẩn hóa bảng màu Blue/Teal chuyên nghiệp, loại bỏ hoàn toàn các lỗi thiết kế cũ.
- **Skeleton Shimmer**: Ứng dụng hiệu ứng tải dữ liệu hiện đại, đảm bảo trải nghiệm không bao giờ bị ngắt quãng.

## [0.011] - 2026-01-15

### Added / Changed
- **Analytics Launch**: Ra mắt hệ thống phân tích mật độ giảng dạy đầu tiên với biểu đồ Heatmap trực quan.
- **Parser Engine**: Nâng cấp bộ máy xử lý dữ liệu từ hệ thống UMS đạt độ chính xác cao.

## [0.0.10] - 2026-01-10

### Added / Changed
- **Genesis**: Khởi tạo kiến trúc nền tảng, tập trung vào khả năng bóc tách lịch giảng thô sang định dạng kỹ thuật số.
