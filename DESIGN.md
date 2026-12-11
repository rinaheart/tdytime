# TdyTime Design & Architecture Entry Point

Tài liệu này là **cổng điều hướng gốc (Root Entry Point)** cho nhà phát triển và AI coding agents làm việc trên **TdyTime** (`v2026.12.11` — **Design System vNext**).

Để đảm bảo không trùng lặp quy chuẩn giữa các tài liệu, hệ thống tài liệu của TdyTime được phân quyền thành **2 nguồn chuẩn (Canonical Sources)** độc lập và kiểm chứng trực tiếp bằng CI:

1. **Canonical Design System Index (`docs/design-system/README.md`)**: Nguồn chuẩn duy nhất (SSOT) cho **Design DNA (`Minimal Academic Utility`)**, Design Tokens (`#113377` Sapphire Ink), Component Specifications, Layout/Responsive, Accessibility, Screen Specifications và Migration Guide.
2. **Technical Architecture (`ARCHITECTURE.md`)**: Nguồn chuẩn duy nhất cho kiến trúc kỹ thuật, Offline-First Service Worker, Enforced Atomic Zustand Stores, Bundle Splitting và Performance Guardrails.

---

## 🎯 Định danh Thiết kế: Minimal Academic Utility (Design System vNext)

TdyTime mang bản sắc **Minimal Academic Utility** — giao diện công cụ lịch giảng dạy và coi thi học thuật tinh gọn, phẳng, đơn sắc có chủ đích, tối ưu tốc độ quét thông tin:

- **Information-first**: Ưu tiên hiển thị tức thì *Tiết học → Thời gian → Phòng học → Môn học → Giảng viên*.
- **Single Brand Identity — TdyTime Sapphire Ink (`#113377`)**:
  - **Light Mode (Mặc định)**: Nút hành động chính (`bg-brand-action`: `#113377`, hover `#0B2457`), chữ/icon active (`text-brand`: `#113377`), thanh tiến độ & biểu đồ (`bg-brand-chart`: `#2B529E`), vòng tiêu điểm (`ring-focus`: `#113377`).
  - **Dark Mode (`.dark`)**: Nút hành động chính (`bg-brand-action`: `#2B529E`, hover `#113377`), chữ/icon active & biểu đồ (`text-brand` / `bg-brand-chart`: `#7A9CE0`), vòng tiêu điểm (`ring-focus`: `#7A9CE0`). Tuyệt đối không dùng `#113377` trực tiếp cho chữ/icon trên nền tối.
- **Two Appearance Modes Only (Light & Dark)**:
  - **Light Mode**: `background: #F8FAFC`, `surface: #FFFFFF`, `surface-subtle: #F1F5F9`, `border: #E2E8F0`.
  - **Dark Mode**: `background: #0B1220`, `surface: #111C2E`, `surface-subtle: #162235`, `border: #29364A`.
  - Loại bỏ hoàn toàn 7 accent themes (`ThemePicker`, `[data-accent]`, `THEME_PALETTES`) nhưng bảo toàn 100% tương thích ngược với `localStorage` và file JSON backup cũ.
- **Flat-First & Structured Surfaces**: Bề mặt phẳng tách lớp bằng đường viền mảnh `1px solid var(--border)` (`--tdy-shadow-card: none`), bo góc chức năng (`--tdy-radius-badge: 6px`, `--tdy-radius-control: 8px`, `--tdy-radius-container: 10px`, `--tdy-radius-dialog: 12px` đấu nối qua `@theme inline`).
- **Academic Restraint**: Loại bỏ hệ màu ca học Sáng/Chiều/Tối (`Cyan`/`Orange`/`Indigo`); ẩn nhãn `LT` mặc định và hiển thị nhãn mảnh không khung `· TH` cho ca Thực hành; hỗ trợ `line-clamp-2` + tên viết tắt + `title` tooltip cho tên học phần dài trên màn hình di động `360px`.
- **Clear Typographic Hierarchy**: `Be Vietnam Pro` (`--font-body`) cho văn bản tiếng Việt + `Montserrat` (`--font-heading`, `--font-num` kèm `tabular-nums`) cho tiêu đề và toàn bộ con số thời gian/thống kê.

> **Nguyên tắc nền tảng**: *Design System phải phản ánh chính xác sản phẩm đang vận hành, không phải một hình mẫu lý tưởng được mô tả trong tài liệu. Không duy trì token, component, pattern hoặc quy tắc nếu chúng không có giá trị sử dụng thực tế. Mọi quy chuẩn bắt buộc phải có bằng chứng triển khai hoặc cơ chế kiểm chứng tương ứng.*

---

## 📚 Bản đồ 9 Tài liệu Chuẩn (`docs/design-system/`)

| Tài liệu | Vai trò trong SSOT |
| :--- | :--- |
| **[`docs/design-system/README.md`](./docs/design-system/README.md)** | **Canonical Design System Index** — Cổng điều hướng chính thức của Design System vNext. |
| **[`docs/design-system/DESIGN_DNA.md`](./docs/design-system/DESIGN_DNA.md)** | Bản sắc **Minimal Academic Utility** và các nguyên tắc thiết kế thị giác bắt buộc. |
| **[`docs/design-system/DESIGN_TOKENS.md`](./docs/design-system/DESIGN_TOKENS.md)** | Giá trị thiết kế chuẩn: Bảng màu Sapphire Ink (`#113377`), Light/Dark neutral & semantic tokens, WCAG 2.2 AA contrast, typography, radii, shadows. |
| **[`docs/design-system/COMPONENT_GUIDELINES.md`](./docs/design-system/COMPONENT_GUIDELINES.md)** | Đặc tả chính xác theo code cho `Button`, `Card`, `Badge`, `TypeBadge`, `Skeleton`, `ConfirmModal`, `SessionCard`, `ScheduleDiffModal` & DO/DON'T. |
| **[`docs/design-system/LAYOUT_AND_RESPONSIVE.md`](./docs/design-system/LAYOUT_AND_RESPONSIVE.md)** | Cấu trúc App Shell phẳng, thích ứng theo tác vụ (`WeekTableLayout` ↔ `WeekCardLayout`), và quy chuẩn `360px` mobile. |
| **[`docs/design-system/INTERACTION_AND_ACCESSIBILITY.md`](./docs/design-system/INTERACTION_AND_ACCESSIBILITY.md)** | Trạng thái tương tác, motion budget, xác nhận 2 bước, điều hướng bàn phím và kiểm chứng WCAG 2.2 AA / SC 1.4.11. |
| **[`docs/design-system/SCREEN_SPECIFICATIONS.md`](./docs/design-system/SCREEN_SPECIFICATIONS.md)** | Đặc tả chi tiết từng màn hình chính (`Welcome`, `Today`, `Weekly`, `Semester`, `Statistics`, `Exam`, `Settings`, `Diff`). |
| **[`docs/design-system/DESIGN_AUDIT_REPORT.md`](./docs/design-system/DESIGN_AUDIT_REPORT.md)** | Báo cáo kiểm toán tính toàn vẹn, biên bản triển khai 5 Phase vNext và danh mục `27/27` `SEMANTIC_COLOR_EXCEPTIONS`. |
| **[`docs/design-system/MIGRATION_GUIDE.md`](./docs/design-system/MIGRATION_GUIDE.md)** | Hướng dẫn chuyển đổi từ 7 Accent Themes sang vNext Sapphire Ink (`#113377`) kèm bảng ánh xạ token và đảm bảo tương thích ngược. |
| **[`ARCHITECTURE.md`](./ARCHITECTURE.md)** | Kiến trúc kỹ thuật: Offline-First PWA, Native IndexedDB (`idb.ts`), Atomic Zustand Stores, No-Barrel Startup Guardrails. |

---

## 🛡️ Kiểm chứng Tự động (CI Quality Gate)

Mọi thay đổi đối với token, component hoặc tài liệu phải vượt qua bộ kiểm tra toàn vẹn được tích hợp trong GitHub Actions (`.github/workflows/ci.yml`) và `npm run build`:

```bash
npm run check:design-system
node scripts/check-i18n-parity.mjs
npm test
npm run build
npm run test:a11y:smoke
```

*Cập nhật lần cuối: 11/12/2026 (`Design System vNext — Minimal Academic Utility`)*
