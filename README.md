<div align="center">
  <br />
  <img src="./public/favicon.svg" alt="TdyTime Logo" width="100">
  <h1>TdyTime</h1>
  <p><strong><i>Your Today, Your Time</i></strong></p>
  <p>Phân tích và Quản lý Lịch giảng thông minh.</p>

  <div>
    <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Frinaheart%2Ftdytime%2Fmain%2Fpackage.json&query=%24.version&prefix=v&label=version&color=blue&style=flat-square" alt="Version">
	<img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="License">
	<img src="https://img.shields.io/badge/PWA-Ready-blue?style=flat-square&logo=pwa&logoColor=white" alt="PWA">
  </div>
  <div style="margin-top: 5px;">
    <img src="https://img.shields.io/badge/React-v19-blue?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
    <img src="https://img.shields.io/badge/TS-v6-blue?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Tailwind-v4-blue?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind CSS">
    <img src="https://img.shields.io/badge/Vite-v8-blue?style=flat-square&logo=vite&logoColor=FFD62E" alt="Vite 8">
  </div>
</div>

---

<details open>
  <summary><b>Mục lục</b></summary>
  <ol>
    <li><a href="#-giới-thiệu">Giới thiệu</a></li>
    <li><a href="#-cách-dùng">Cách dùng</a></li>
    <li><a href="#-cài-app-pwa">Cài app (PWA)</a></li>
    <li><a href="#-chạy-cục-bộ-local-development">Chạy cục bộ (Local Development)</a></li>
    <li><a href="#-lộ-trình--công-nghệ">Lộ trình & Công nghệ</a></li>
    <li><a href="#-tài-liệu-hệ-thống">Tài liệu hệ thống</a></li>
    <li><a href="#-changelog">Changelog</a></li>
    <li><a href="#-liên-hệ--hỗ-trợ">Liên hệ & Hỗ trợ</a></li>
  </ol>
</details>

---

<h2 id="-giới-thiệu">🌟 Giới thiệu</h2>

### 💡 Vì sao tôi build TdyTime?

TdyTime bắt đầu từ một câu hỏi quen thuộc: “Hôm nay dạy gì, mấy giờ, ở đâu?”.
Ứng dụng biến dữ liệu thời khóa biểu trên web tín chỉ thành lịch trực quan, gọn gàng — xem nhanh mỗi ngày trên điện thoại.

### ✨ Tính năng chính

- 📱 **Trải nghiệm như App thật (PWA)**: Cài trực tiếp lên màn hình chính, cập nhật an toàn do người dùng chủ động xác nhận.
- 📶 **Instant Offline-First**: Hoạt động hoàn toàn ngoại tuyến (100% client-side), khởi động tức thì (~100ms) nhờ Zero-Dependency Service Worker & CacheFirst.
- ⚡ **Nạp lịch nhanh từ UMS**: Hỗ trợ tải/dán HTML trực tiếp, **Bookmarklet đa nền tảng** (Android/iOS/Desktop), **Apple Shortcuts (iOS)**, **PWA Web Share Target** và mở file trực tiếp (`launchQueue`).
- 🔍 **So sánh thay đổi lịch (Schedule Diff)**: Tự động đối chiếu khi nạp lịch mới cùng giảng viên & học kỳ, gom nhóm Đổi phòng/giờ/ngày · Thêm mới · Đã hủy và lưu lịch sử thay đổi gần nhất.
- 🔔 **Cảnh báo lớp học phần sắp kết thúc**: Tùy chỉnh ngưỡng cảnh báo (`Tắt / 1 / 2 / 3` buổi), hiển thị nhãn `Buổi cuối` / `Còn X buổi` theo ngữ cảnh buổi dạy, banner nhắc nhanh tại màn hình Hôm nay và theo dõi số buổi còn lại kèm ngày buổi cuối trong Thống kê.
- 📊 **Dashboard thống kê trực quan**: Theo dõi tiến độ theo tiết và theo buổi của từng lớp học phần, phân bổ LT/TH, lịch coi thi và đồng giảng viên.
- 🏷️ **Tự động nhận diện & Tùy chỉnh**: Phân loại LT/TH thông minh, từ điển viết tắt tên môn và Sao lưu/Khôi phục dữ liệu JSON toàn vẹn.
- 🌐 **Đa ngôn ngữ & Chủ đề**: Hỗ trợ Tiếng Việt / English, Light/Dark Mode với bản sắc đơn nhất **Sapphire Ink (`#113377`)** đạt chuẩn tương phản WCAG 2.2 AA.

---

<h2 id="-cách-dùng">🎯 Cách dùng</h2>

1. **Truy cập**: [time.tdy.io.vn](https://time.tdy.io.vn) *(hoặc [tdytime.vercel.app](https://tdytime.vercel.app))*
2. **Nạp lịch**: Nạp nhanh trực tiếp từ UMS bằng **Bookmarklet / Apple Shortcuts / Share Target**, hoặc tải/dán file lịch giảng (HTML) từ hệ thống UMS.
   *(Nguồn: [https://cd.huemed-univ.edu.vn/giangvien/Teaching/TimeTable](https://cd.huemed-univ.edu.vn/giangvien/Teaching/TimeTable))*
3. **Theo dõi**: Xem lịch theo Ngày/Tuần/Học kỳ, theo dõi cảnh báo lớp sắp kết thúc và tùy chỉnh giao diện trong Cài đặt.

---

<h2 id="-cài-app-pwa">📱 Cài app (PWA)</h2>

Cài trực tiếp lên thiết bị, mở nhanh và dùng offline.

- **PC / Laptop (Chrome, Edge, Safari)**

  Mở ứng dụng → Nhấn biểu tượng Install App trên thanh địa chỉ.

- **Android (Chrome)**

  Menu ⋮ → Add to Home Screen (Thêm vào màn hình chính).

- **iPhone / iPad (Safari)**

  Share → Add to Home Screen (Thêm vào màn hình chính).

---

<h2 id="-chạy-cục-bộ-local-development">💻 Chạy cục bộ (Local Development)</h2>

Yêu cầu môi trường: **Node.js >= 22** (không cần API key hay biến môi trường).

```bash
# Cài đặt dependencies
npm install

# Khởi chạy dev server
npm run dev

# Chạy bộ kiểm thử (Vitest)
npm test

# Kiểm tra Design System, TypeScript và build production
npm run build

# Kiểm thử trợ năng tự động (Playwright + axe-core WCAG 2.2 AA)
npm run test:a11y:smoke
npm run test:a11y
```

---

<h2 id="-lộ-trình--công-nghệ">📍 Lộ trình & Công nghệ</h2>

### Roadmap

**✅ Đã hoàn thành**
- Theo dõi lịch giảng theo Ngày / Tuần / Học kỳ và Lịch coi thi
- Nạp lịch nhanh từ UMS (Bookmarklet / Apple Shortcuts / PWA Share Target / File Handlers)
- So sánh thay đổi lịch giảng tự động (Schedule Diff Preview & Review)
- Cảnh báo lớp học phần sắp kết thúc (`Tắt / 1 / 2 / 3` buổi) kèm theo dõi số buổi & ngày buổi cuối
- Thống kê tiến độ giảng dạy & tự động nhận diện loại học phần (LT/TH)
- Sao lưu & Khôi phục nguyên tử toàn bộ dữ liệu (JSON Backup/Restore)

**🚀 Sắp tới**
- Đồng bộ dữ liệu đa thiết bị (backend tùy chọn)
- Các tính năng mở rộng đang lưu trữ chờ triển khai lại tại [`archive/future-features/`](./archive/future-features/README.md)

### Tech Stack

- **Core**: React 19, TypeScript 6, React Router 7, Zustand 5, i18next.
- **Build & Test**: Vite 8, Rolldown, Vitest, ESLint.
- **UI**: Tailwind CSS v4, Lucide Icons (*Minimal Academic Utility* — Design System vNext).
- **PWA**: Zero-Dependency Service Worker (`public/sw.js`, CacheFirst App Shell + Atomic Precache + Share Target).

---

<h2 id="-tài-liệu-hệ-thống">📚 Tài liệu hệ thống</h2>

- **Kiến trúc kỹ thuật**: [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Design System (Root Entry)**: [`DESIGN.md`](./DESIGN.md) & [`docs/design-system/`](./docs/design-system/README.md)
- **Đặc tả sản phẩm (SPEC)**: [`docs/SPEC.md`](./docs/SPEC.md)
- **Báo cáo Kiểm toán Hệ thống**: [`docs/reports/AUDIT_REPORT.md`](./docs/reports/AUDIT_REPORT.md)
- **Vòng đời PWA**: [`docs/pwa-lifecycle.md`](./docs/pwa-lifecycle.md)

---

<h2 id="-liên-hệ--hỗ-trợ">💌 Liên hệ & Hỗ trợ</h2>

Nếu bạn gặp vấn đề hoặc có đề xuất gì, hãy mở một Issue hoặc nhắn tin với tôi qua:
- **GitHub**: [@rinaheart](https://github.com/rinaheart/tdytime) / [@TdyPhan](https://github.com/TdyPhan)
- **Email**: tdyphan@gmail.com

---

<h2 id="-changelog">📝 Changelog</h2>

Xem chi tiết các thay đổi của từng phiên bản tại [CHANGELOG.md](./CHANGELOG.md).

---
<div align="center">
  <p>Made with ❤️ by TdyPhan</p>
</div>
