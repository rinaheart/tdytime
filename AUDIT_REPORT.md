# BÁO CÁO KIỂM TOÁN MÃ NGUỒN TOÀN DIỆN (COMPREHENSIVE CODEBASE AUDIT REPORT)

> **Lưu ý Baseline**: Phần 1–9 là kết quả audit ban đầu (giữ nguyên để bảo toàn lịch sử kiểm toán); sử dụng **[Section 10 — Audit Review & Revalidation](#10-audit-review--revalidation)** làm baseline hiện hành có thẩm quyền cho mọi quyết định triển khai và nghiệm thu.

- **Dự án**: **TdyTime** (*Your Today, Your Time* — v2026.11.24)
- **Kiến trúc mục tiêu**: Client-side Offline-First PWA (React 19, Vite 8, TypeScript 6.0 [`^6.0.3` theo `package.json`], Tailwind CSS v4, Zustand 5, React Router 7, i18next, Custom Service Worker, IndexedDB + localStorage)
- **Vai trò đánh giá**: Principal Software Architect, Senior Application Security Engineer & Performance Auditor
- **Chế độ kiểm toán**: 100% Read-Only (không chỉnh sửa mã nguồn, không thay đổi trạng thái hệ thống)
- **Phạm vi**: Toàn bộ repository ngoại trừ `node_modules/`, `.git/`, `dist/`, `build/`

---

## 1. Executive Summary

### Điểm sức khỏe tổng thể (Overall Health Score): **6.4 / 10** *(đánh giá định tính — không áp dụng rubric chấm điểm chuẩn hóa)*
### Mức độ rủi ro tổng thể: **HIGH (Cao)**

**TdyTime** là một ứng dụng PWA chạy hoàn toàn phía trình duyệt (zero-backend, offline-first) phục vụ giảng viên tra cứu lịch giảng dạy và lịch coi thi từ dữ liệu UMS. Điểm mạnh nổi bật của dự án bao gồm:
- **Kiến trúc tách lớp rõ ràng, không có phụ thuộc vòng tròn (0 circular dependencies)** trong toàn bộ 123 tệp TypeScript/TSX thuộc `src/`.
- **Kỷ luật hiệu năng khởi động tốt**: Zero external dependency bloat (chỉ 15 production dependencies, `npm audit` ghi nhận **0 lỗ hổng bảo mật** trên toàn bộ 590 gói), có cơ chế `FlatSession` index, atomic store selectors (`createAtomicStore`), và hệ thống Design System guardrail tự động (`scripts/check-design-system.mjs`).
- **Tư duy phòng thủ XSS cơ bản tốt**: Sử dụng `DOMParser().parseFromString(..., 'text/html')` trên document tách rời thay vì chèn trực tiếp HTML thô vào DOM; mọi đường dẫn hiển thị đều đi qua React JSX escaping; không có secret thật bị rò rỉ trong repository.

Tuy nhiên, quá trình kiểm toán chuyên sâu (deep code inspection & cross-module data flow tracing) đã phát hiện **30 vấn đề xác thực (0 Critical, 7 High, 18 Medium, 5 Low)**. Các rủi ro nghiêm trọng nhất tập trung vào 4 nhóm chính:
1. **Hỏng toàn vẹn dữ liệu ở luồng Backup/Restore, Reset & Upload (`BUG-01`, `BUG-02`, `BUG-03`, `BUG-04`)**: Toàn bộ lỗi sao lưu/khôi phục bị nuốt im lặng trên UI (`onError` không được truyền); cơ chế *Atomic Rollback* bị vô hiệu hóa hoàn toàn vì `historyService` nuốt mọi exception của IndexedDB; backup bỏ sót hoàn toàn dữ liệu lịch coi thi và ngôn ngữ; chức năng "Xóa toàn bộ dữ liệu" (`resetAll`) bỏ sót lịch coi thi, viết tắt toàn cục và lịch sử analytics; upload lại file bị lỗi vẫn tự động chuyển hướng sang `/today` làm ẩn thông báo lỗi.
2. **Lỗ hổng cấu hình hạ tầng & Deserialize không kiểm soát (`SEC-01`, `SEC-02`)**: Triển khai trên Cloudflare Workers (`wrangler.jsonc`) **không có bất kỳ Security Header nào** (thiếu hoàn toàn CSP, HSTS, X-Frame-Options, X-Content-Type-Options); CSP trên Vercel còn lỏng (`wasm-unsafe-eval`, thiếu `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`); dữ liệu JSON nhập vào không kiểm tra schema sâu, không chặn key gây Prototype Pollution (`__proto__`, `constructor`, `prototype`) và textarea dán nội dung trên `WelcomeView` không giới hạn kích thước.
3. **Lỗi cấu hình Cache phá hủy hoàn toàn Immutable Caching trên Vercel (`PERF-01`)**: Trong `vercel.json`, rule `/(.*)` với `Cache-Control: public, max-age=0, must-revalidate` được đặt **sau** rule `/assets/:path*` (`max-age=31536000, immutable`), khiến Vercel ghi đè header và vô hiệu hóa cơ chế cache dài hạn cho toàn bộ bundle JS/CSS đã gắn hash.
4. **Sai lệch nghiệp vụ thời gian/lọc & Test tạo cảm giác an toàn giả (`BUG-05`–`BUG-13`, `DEBT-02`)**: Trộn lẫn `setUTCHours` với giờ địa phương làm lệch ranh giới kết thúc học kỳ tới 7 giờ tại múi giờ UTC+7; thiếu Tiết 10 trong cấu hình chuẩn giờ; trùng khóa `"cancel"` trong `vi.json`/`en.json` làm ghi đè nhãn nút `"Hủy"` thành `"Quay lại"`; và một số test quan trọng (`full-backup-restore.test.ts`, `multi-tab-sw-update.test.ts`) kiểm thử dựa trên mock rời rạc, vô tình che khuất các lỗi thật đang tồn tại trong production.

---

## 2. Audit Coverage

### Thống kê phạm vi kiểm toán
- **Tổng số tệp trong repository (ngoài các thư mục loại trừ)**: **186 tệp** thuộc **55 thư mục con** (bao gồm 64 `.ts`, 59 `.tsx`, 20 `.md`, 11 `.json`, 8 `.png`, 5 `.html`, 2 `.yml`, 2 `.mjs`, 2 `.js`, 2 `.css`, 2 `.ttf`, 1 `.svg`, 1 `.webmanifest`, 1 `.txt`, 1 `.jsonc`, 1 `.lock`, 1 `.example`, 1 `.gitignore`, 1 `.node-version`, 1 `.nvmrc`).
- **Tổng số tệp mã nguồn, cấu hình, script, test & tài liệu chính đã đọc và kiểm tra trực tiếp**: **148 tệp** (100% mã nguồn production `src/`, 100% file cấu hình & CI/CD, 100% script, 100% unit/integration/release tests, 100% mã nguồn trong `archive/future-features/`, toàn bộ tệp văn bản trong `public/`).
- **Tệp nhị phân/tài sản tĩnh chỉ kiểm tra sự hiện diện & metadata (không inspect nội dung nhị phân)**: 11 tệp ảnh/font (`public/*.png`, `public/screenshots/*.png`, `public/favicon.svg`, `archive/future-features/pdf-export/fonts/*.ttf`) và 2 tệp lockfile tự sinh (`package-lock.json` — kiểm tra qua `npm audit`, `bun.lock`) cùng 4 fixture HTML giả lập lớn trong `tests/mocks/*.html` và một số tài liệu changelog/design-system tĩnh trong `docs/`.

### Danh sách thư mục đã kiểm tra
| Thư mục / Phạm vi | Nội dung kiểm tra | Trạng thái |
| :--- | :--- | :--- |
| `/` (Root) | `package.json`, `vite.config.ts`, `index.html`, `tsconfig.json`, `vercel.json`, `wrangler.jsonc`, `.eslintrc.json`, `.env.example`, `metadata.json`, `postcss.config.js`, `lighthouserc.json`, `vite-env.d.ts`, `.gitignore`, `.node-version`, `.nvmrc`, `ARCHITECTURE.md`, `SPEC.md`, `DESIGN.md`, `README.md` | Đã kiểm tra đầy đủ |
| `.github/workflows/` | `ci.yml`, `audit.yml` | Đã kiểm tra đầy đủ |
| `public/` | `sw.js`, `manifest.webmanifest`, `version.json`, `robots.txt` (+ xác nhận sự hiện diện icons/screenshots) | Đã kiểm tra đầy đủ |
| `scripts/` | `check-design-system.mjs`, `check-i18n-parity.mjs` | Đã kiểm tra đầy đủ |
| `src/app/` | `App.tsx`, `router.tsx`, `Monitoring.tsx`, `PWAUpdateHandler.tsx`, `layout/AppLayout.tsx`, `router.smoke.test.tsx` | Đã kiểm tra đầy đủ |
| `src/core/` | `backup/`, `config/`, `constants.ts`, `exam/`, `hooks/`, `schedule/`, `stores/`, `themes/`, `utils/` | Đã kiểm tra đầy đủ |
| `src/i18n/` | `config.ts`, `locales/vi.json`, `locales/en.json` | Đã kiểm tra đầy đủ |
| `src/styles/` & `src/ui/` | `global.css`, `tokens.css`, `LazyRender.tsx`, `primitives/*`, `composites/*`, `ui.types.ts` | Đã kiểm tra đầy đủ |
| `src/utils/` | `timezone.ts`, `mockGenerator.ts` | Đã kiểm tra đầy đủ |
| `src/views/` | `welcome/`, `today/`, `weekly/`, `semester/`, `exam/`, `statistics/` (gồm `cards/` & `charts/`), `settings/`, `shared/` | Đã kiểm tra đầy đủ |
| `tests/` | `release-validation/*.test.ts`, `ui-audit/stats-performance.test.ts`, `mocks/htmlScheduleBuilder.test.ts`, `mocks/manifest.json` | Đã kiểm tra đầy đủ |
| `archive/future-features/` | `csv-export/`, `devtools/`, `notes/`, `pdf-export/`, `thresholds/`, `README.md` | Đã kiểm tra đầy đủ |
| `docs/` | `pwa-lifecycle.md` (+ rà soát cấu trúc `docs/design-system/`, `docs/changelogs/`) | Đã kiểm tra có chọn lọc |

### Thư mục bị bỏ qua & Lý do
- `node_modules/`, `.git/`, `dist/`, `build/`: Bỏ qua theo quy tắc phạm vi kiểm toán bắt buộc (mã bên thứ ba / dữ liệu git nội bộ / artifact build).
- `.aistudio/`: Thư mục hệ thống chứa ảnh tạm của môi trường chạy, không thuộc mã nguồn repository.

---

## 3. Findings Summary

| Danh mục (Category) | CRITICAL | HIGH | MEDIUM | LOW | Tổng cộng |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Security** | 0 | 2 | 1 | 1 | **4** |
| **2. Bugs & Logic** | 0 | 4 | 9 | 0 | **13** |
| **3. Performance** | 0 | 1 | 3 | 1 | **5** |
| **4. Tech Debt & Code Quality** | 0 | 0 | 2 | 2 | **4** |
| **5. Architecture & Scalability** | 0 | 0 | 3 | 1 | **4** |
| **TỔNG CỘNG** | **0** | **7** | **18** | **5** | **30** |

---

## 4. Detailed Findings

---

### CATEGORY 1: SECURITY

#### [SEC-01] Thiếu hoàn toàn Security Headers trên Cloudflare Workers và cấu hình CSP chưa siết chặt trên Vercel
- **Severity**: `HIGH`
- **Category**: Security
- **Location**:
  - `wrangler.jsonc:1-13` (không tồn tại `public/_headers`)
  - `vercel.json:20-34`
  - `index.html:34-82`
- **Evidence**:
  - `wrangler.jsonc` chỉ khai báo static assets SPA (`"directory": "./dist"`, `"not_found_handling": "single-page-application"`) và không đi kèm tệp `public/_headers` hay Worker middleware để gắn HTTP security headers.
  - `vercel.json:21`:
    ```json
    "value": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'sha256-yflXydKkaYwhCLZBCHxBc0S3IaVycjv35HZaZryNUIE=' 'sha256-MkOMS4RiUEEbSZxGeXWDyOrBG3SwOVx49EyJd6GUK64=' https://va.vercel-scripts.com; connect-src 'self' data: blob: https://vitals.vercel-insights.com https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:;"
    ```
  - Kiểm chứng SHA-256 trực tiếp trên inline script duy nhất trong `index.html:34-82` khớp với hash đầu tiên (`sha256-yflXydKkaYwhCLZBCHxBc0S3IaVycjv35HZaZryNUIE=`), trong khi hash thứ hai (`sha256-MkOMS4RiUEEbSZxGeXWDyOrBG3SwOVx49EyJd6GUK64=`) là hash mồ côi không còn tồn tại trong HTML.
- **Problem**:
  1. Toàn bộ bản triển khai Cloudflare (`time.tdy.io.vn` theo `src/core/config/constants.ts`) không gửi bất kỳ header bảo mật nào (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
  2. CSP trên Vercel thiếu các chỉ thị phòng thủ quan trọng: `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`; bật `'wasm-unsafe-eval'` dù ứng dụng không sử dụng WebAssembly; cho phép `img-src https:` quá rộng (rò rỉ dữ liệu qua image beacon nếu bị injection CSS/HTML) và tồn dư hash script cũ. Thiếu `Strict-Transport-Security` và `Permissions-Policy`.
- **Impact**: Trên môi trường Cloudflare, trình duyệt không có lớp phòng vệ chiều sâu chống Clickjacking, MIME-sniffing, hoặc thực thi script ngoài ý muốn nếu phát sinh lỗ hổng XSS trong tương lai. Trên Vercel, thiếu `base-uri 'self'` và `object-src 'none'` làm giảm đáng kể hiệu quả phòng thủ của CSP.
- **Reproduction / Trigger Conditions**: Truy cập ứng dụng triển khai qua Cloudflare Workers Assets (`wrangler.jsonc`) và kiểm tra response headers HTTP — toàn bộ security headers đều vắng mặt.
- **Recommendation**:
  1. Bổ sung tệp `public/_headers` (chuẩn Cloudflare Pages/Workers Static Assets) với bộ security headers đồng bộ hoàn toàn với `vercel.json`.
  2. Siết chặt CSP: xóa `'wasm-unsafe-eval'` và hash mồ côi, thêm `object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests;`, giới hạn `img-src 'self' data: blob:;`, đồng thời bổ sung `Strict-Transport-Security` và `Permissions-Policy`.
- **Code Example**:
  ```text
  # public/_headers (áp dụng cho Cloudflare Workers Static Assets)
  /*
    Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-yflXydKkaYwhCLZBCHxBc0S3IaVycjv35HZaZryNUIE=' https://va.vercel-scripts.com; connect-src 'self' data: blob: https://vitals.vercel-insights.com https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self';
    Strict-Transport-Security: max-age=31536000; includeSubDomains
    X-Content-Type-Options: nosniff
    X-Frame-Options: DENY
    Referrer-Policy: strict-origin-when-cross-origin
    Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
    Cache-Control: public, max-age=0, must-revalidate

  /assets/*
    Cache-Control: public, max-age=31536000, immutable
  ```
- **Confidence**: `Confirmed`

---

#### [SEC-02] Deserialize dữ liệu JSON không tin cậy thiếu Schema Validation, Prototype Pollution Guard & Giới hạn kích thước Paste
- **Severity**: `HIGH`
- **Category**: Security
- **Location**:
  - `src/core/backup/backup.service.ts:197-303, 319-348`
  - `src/core/stores/schedule.store.ts:232-239, 131, 201`
  - `src/views/welcome/WelcomeView.tsx:198-221`
- **Evidence**:
  - `backup.service.ts:276-285`:
    ```ts
    if (dataPayload.abbreviations && (typeof dataPayload.abbreviations !== 'object' || Array.isArray(dataPayload.abbreviations))) {
        return { isValid: false, ... };
    }
    const backup = parsed as BackupFile;
    ```
  - `backup.service.ts:284-286` ép kiểu thẳng `parsed as BackupFile` mà **không kiểm tra**: cấu trúc `activeSchedule.weeks`, phần tử trong `history[]`, giá trị `preferences.theme`/`accentTheme`, hay các key nguy hiểm (`__proto__`, `constructor`, `prototype`) trong `abbreviations`, `notes`, `overrides`.
  - `schedule.store.ts:233-236`:
    ```ts
    const parsedJson = JSON.parse(content) as ScheduleData;
    if (parsedJson.weeks && parsedJson.metadata) {
        get().processLoadedData(parsedJson, t, lang);
    ```
    Không kiểm tra `Array.isArray(parsedJson.weeks)` hay `parsedJson.weeks.length > 0`, cũng không kiểm tra kiểu của từng tuần/buổi học.
  - `WelcomeView.tsx:227,246` chặn file upload > 2MB, nhưng đường dẫn dán văn bản (Paste modal → `processContent`) hoàn toàn không kiểm tra độ dài chuỗi `content.length`.
- **Problem**: Ứng dụng xử lý trực tiếp tệp backup JSON hoặc nội dung dán từ nguồn bên ngoài mà không có lớp xác thực schema nghiêm ngặt (strict structural validation) và không lọc khóa prototype trong object map. Khi object chứa cấu trúc sai lệch hoặc chuỗi cực lớn được lưu xuống `localStorage`/`IndexedDB`, ứng dụng có thể bị treo Main Thread (Client-side DoS), hỏng toàn bộ trạng thái lưu trữ bền vững (persistent crash loop mỗi lần mở lại app), hoặc ghi đè giá trị tùy ý vào các khóa `localStorage` (`accentTheme`, `theme`).
- **Impact**: Người dùng mở tệp `.json` bị lỗi cấu trúc hoặc bị chỉnh sửa độc hại có thể gặp tình trạng crash liên tục hoặc treo trình duyệt; dữ liệu `abbreviations`/`overrides` chứa kiểu không phải `string` gây runtime exception tại các view hiển thị (`toLowerCase`, `.trim()`).
- **Reproduction / Trigger Conditions**:
  1. Tải tệp JSON `{ "metadata": {}, "weeks": [] }` hoặc `{ "metadata": {}, "weeks": "invalid" }` tại `WelcomeView` → vượt qua kiểm tra ở `schedule.store.ts:234` và gây lỗi runtime trong `processLoadedData` (`sanitizedData.weeks[0].dateRange`).
  2. Khôi phục tệp backup chứa `abbreviations: { "CS101": { "nested": true } }` hoặc `activeSchedule: { "weeks": "broken" }` → vượt qua `validateBackupContent()` và được ghi thẳng vào `localStorage`.
- **Recommendation**:
  1. Xây dựng hàm xác thực schema chặt chẽ (hoặc dùng validator gọn nhẹ) cho `ScheduleData`, `BackupFile`, `HistoryItem` và `BackupPreferences` (whitelist giá trị hợp lệ cho `theme`, `accentTheme`).
  2. Loại bỏ toàn bộ khóa nguy hiểm (`__proto__`, `constructor`, `prototype`) và ép kiểu kiểm tra mọi value trong `abbreviations`/`notes`/`overrides` phải là `string` hợp lệ trước khi lưu.
  3. Áp dụng giới hạn kích thước thống nhất (ví dụ 2MB cho schedule/paste, 10MB cho full backup) ngay đầu `processContent()` và `validateBackupContent()`.
- **Code Example**:
  ```ts
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_PASTE_BYTES = 2 * 1024 * 1024;

  function sanitizeStringRecord(input: unknown, maxEntries = 500): Record<string, string> | null {
      if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
      const entries = Object.entries(input as Record<string, unknown>);
      if (entries.length > maxEntries) return null;

      const clean: Record<string, string> = Object.create(null);
      for (const [key, value] of entries) {
          if (FORBIDDEN_KEYS.has(key) || typeof value !== 'string') return null;
          if (key.length > 200 || value.length > 500) return null;
          clean[key] = value;
      }
      return { ...clean };
  }

  function isValidScheduleData(input: unknown): input is ScheduleData {
      if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
      const obj = input as Record<string, unknown>;
      if (!obj.metadata || typeof obj.metadata !== 'object' || Array.isArray(obj.metadata)) return false;
      if (!Array.isArray(obj.weeks) || obj.weeks.length === 0) return false;
      return obj.weeks.every(
          (w) => w && typeof w === 'object' && typeof (w as Record<string, unknown>).dateRange === 'string'
              && (w as Record<string, unknown>).days && typeof (w as Record<string, unknown>).days === 'object'
      );
  }
  ```
- **Confidence**: `Confirmed`

---

#### [SEC-03] Điểm yếu chuỗi cung ứng trong CI/CD Workflows (`npm ci || npm install`, thiếu `permissions`, Action không pin SHA)
- **Severity**: `MEDIUM`
- **Category**: Security
- **Location**:
  - `.github/workflows/ci.yml:10-23`
  - `.github/workflows/audit.yml:10-26, 49`
- **Evidence**:
  - `.github/workflows/ci.yml:23` và `.github/workflows/audit.yml:26`: `run: npm ci || npm install`
  - `.github/workflows/audit.yml:49`: `uses: treosh/lighthouse-ci-action@v12`
  - Cả hai workflow đều không khai báo block `permissions:` cấp workflow/job.
- **Problem**:
  1. `npm ci || npm install` âm thầm rơi về `npm install` nếu `package-lock.json` sai lệch, vô hiệu hóa kiểm tra tính toàn vẹn lockfile (`integrity` SHA-512) và cho phép tải gói mới chưa được duyệt.
  2. `treosh/lighthouse-ci-action@v12` là action bên thứ ba được tham chiếu bằng tag mutable `@v12` thay vì full commit SHA 40 ký tự — dễ bị ảnh hưởng nếu tag bị chiếm quyền (supply chain compromise).
  3. Không khai báo `permissions: { contents: read }` khiến `GITHUB_TOKEN` nhận quyền mặc định rộng hơn cần thiết tùy cài đặt repository.
- **Impact**: Gia tăng rủi ro tấn công chuỗi cung ứng (dependency confusion / compromised GitHub Action) trong quá trình build và kiểm thử tự động.
- **Reproduction / Trigger Conditions**: Xảy ra trên mọi lượt push/PR kích hoạt `ci.yml` và `audit.yml`.
- **Recommendation**: Thay `npm ci || npm install` bằng `npm ci` thuần túy; thêm `permissions: contents: read` ở đầu cả 2 workflow; pin `treosh/lighthouse-ci-action` (và tốt nhất cả `actions/*`) theo commit SHA cụ thể kèm comment phiên bản.
- **Confidence**: `Confirmed`

---

#### [SEC-04] Tồn dư khai báo biến môi trường/capability AI không dùng & Rủi ro CSV Formula Injection trong mã lưu trữ
- **Severity**: `LOW`
- **Category**: Security
- **Location**:
  - `.env.example:1-10`
  - `metadata.json:1-9`
  - `archive/future-features/csv-export/export-csv.ts:45-53`
- **Evidence**:
  - `.env.example` khai báo `GEMINI_API_KEY="MY_GEMINI_API_KEY"` và `metadata.json` khai báo `"MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"` dù toàn bộ ứng dụng không có backend và không gọi bất kỳ Gemini/LLM API nào.
  - `archive/future-features/csv-export/export-csv.ts:47` escape dấu ngoặc kép nhưng không trung hòa các ký tự đầu công thức Excel (`=`, `+`, `-`, `@`, `\t`, `\r`) trước khi xuất CSV.
- **Problem**: Cấu hình môi trường/capability thừa gây nhầm lẫn về ranh giới bảo mật khi triển khai (có thể dẫn đến việc cấp phát API key không cần thiết). Với `export-csv.ts`, hiện tệp đang nằm trong `archive/` (không chạy ở production), nhưng nếu được khôi phục mà không sửa sẽ dễ phát sinh lỗi CSV Formula Injection khi tên môn học/phòng chứa ký tự đặc biệt.
- **Impact**: Rủi ro thấp ở thời điểm hiện tại (không khai thác trực tiếp trên production), nhưng là điểm mù vận hành và rủi ro tiềm ẩn khi kích hoạt lại tính năng xuất CSV.
- **Reproduction / Trigger Conditions**: Xem trực tiếp `.env.example`, `metadata.json` và hàm `escapeCSV` trong `archive/future-features/csv-export/export-csv.ts:45-53`.
- **Recommendation**: Loại bỏ cấu hình `GEMINI_API_KEY` nếu không có kế hoạch tích hợp AI server-side; ghi chú cảnh báo bảo mật (hoặc bổ sung prefix `'` cho chuỗi bắt đầu bằng `=`, `+`, `-`, `@`) trước khi tái sử dụng `export-csv.ts`.
- **Confidence**: `Confirmed`

---

### CATEGORY 2: BUGS & LOGIC

#### [BUG-01] Toàn bộ lỗi Backup & Restore bị nuốt im lặng do `SettingsView` không truyền prop `onError`
- **Severity**: `HIGH`
- **Category**: Bugs & Logic
- **Location**:
  - `src/views/settings/SettingsView.tsx:362`
  - `src/views/settings/BackupRestoreCard.tsx:11-14, 52-55, 67-70, 78-81, 101-107`
- **Evidence**:
  - `SettingsView.tsx:362`:
    ```tsx
    <BackupRestoreCard onSuccess={showSuccessToast} />
    ```
  - `BackupRestoreCard.tsx:54, 68, 79, 102, 106`:
    ```ts
    onError?.(msg);
    onError?.('File sao lưu quá lớn (>10MB).');
    onError?.(validation.errorMessage || t('settings.backup.invalidFile'));
    onError?.(t('settings.backup.restoreError', { error: result.error || 'Unknown' }));
    ```
- **Problem**: `BackupRestoreCard` định nghĩa `onError?: (message: string) => void` là optional và dùng optional chaining `onError?.(...)` ở tất cả 5 nhánh xử lý lỗi. Tuy nhiên component cha duy nhất là `SettingsView` lại **không hề truyền `onError`**.
- **Impact**: Khi người dùng chọn file backup sai định dạng, file JSON hỏng, file > 10MB, hoặc gặp lỗi trong quá trình xuất/khôi phục dữ liệu, giao diện **không hiển thị bất kỳ thông báo lỗi nào** — hành động chỉ im lặng không xảy ra gì, gây trải nghiệm hỏng hoàn toàn và khiến người dùng nghĩ nút bị liệt.
- **Reproduction / Trigger Conditions**: Mở `Settings` → tab `Dữ liệu` (`data`) → nhấn `Khôi phục` → chọn bất kỳ tệp `.json` không hợp lệ hoặc tệp văn bản bất kỳ → không có toast hay cảnh báo nào xuất hiện.
- **Recommendation**: Truyền handler `onError={(msg) => setToast(msg, 'error')}` từ `SettingsView` vào `BackupRestoreCard`, đồng thời chuyển `onError` thành prop bắt buộc trong `BackupRestoreCardProps` để TypeScript ngăn tái diễn.
- **Code Example**:
  ```tsx
  // src/views/settings/SettingsView.tsx
  const showErrorToast = useCallback((msg: string) => {
      useUIStore.getState().setToast(msg, 'error');
  }, []);

  // Tại vị trí render BackupRestoreCard:
  <BackupRestoreCard onSuccess={showSuccessToast} onError={showErrorToast} />
  ```
- **Confidence**: `Confirmed`

---

#### [BUG-02] Backup/Restore hỏng đồng bộ Theme, bỏ sót Lịch coi thi & Ngôn ngữ, và vô hiệu hóa hoàn toàn cơ chế Atomic Rollback
- **Severity**: `HIGH`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/backup/backup.service.ts:146-150, 306-426`
  - `src/core/schedule/history.service.ts:45-75, 99-105`
  - `src/core/stores/ui.store.ts:54, 64, 78, 85`
  - `src/core/stores/exam.store.ts:38`
- **Evidence**:
  - **Sai khóa Preferences** (`backup.service.ts:146-150` & `362-369`):
    ```ts
    const preferences: BackupPreferences = {
        theme: localStorage.getItem(STORAGE_KEYS.legacyTheme) || localStorage.getItem(STORAGE_KEYS.legacyThemeAlt),
        accentTheme: localStorage.getItem(STORAGE_KEYS.accentTheme) || localStorage.getItem(STORAGE_KEYS.colorTheme),
        fontSize: localStorage.getItem(STORAGE_KEYS.legacyFontSize),
    };
    ```
    Trong khi `ui.store.ts` lưu dark/light mode tại `STORAGE_KEYS.colorTheme` (`'color-theme'`) và accent tại `STORAGE_KEYS.accentTheme` (`'accent-theme'`). Do đó:
    - `exportFullBackup()` đọc sai khóa `theme` (luôn `null` ở người dùng mới) và gán nhầm `'dark'`/`'light'` từ `colorTheme` sang `accentTheme` nếu `accent-theme` chưa được đặt!
    - `restoreFromBackup()` ghi lại vào `STORAGE_KEYS.legacyTheme` (`'tdytime_theme'`) thay vì `STORAGE_KEYS.colorTheme` và **không cập nhật `useUIStore` hay DOM (`document.documentElement`)**, nên giao diện không thay đổi kể cả sau khi tải lại trang.
  - **Thiếu dữ liệu quan trọng**: `backup.service.ts` không sao lưu hay khôi phục dữ liệu **Lịch coi thi** (`useExamStore` / `'tdytime_exam_v1'`) và **Ngôn ngữ** (`STORAGE_KEYS.language`), dù vẫn sao lưu `tdy_session_notes` của tính năng đã bị loại bỏ.
  - **Atomic Rollback bị vô hiệu hóa** (`history.service.ts:72-74, 102-104` ↔ `backup.service.ts:333-342, 383-412`):
    ```ts
    // history.service.ts:72-74
    } catch (error) {
        log.error('Failed to save history', error);
    }
    ```
    Cả `historyService.clear()` và `historyService.save()` đều bắt và **nuốt mọi ngoại lệ** thay vì `throw` lại. Do đó, nếu IndexedDB ghi thất bại giữa chừng trong `restoreFromBackup()` (dòng 333–341), block `catch` rollback ở dòng 383 **không bao giờ được kích hoạt**, dẫn đến trạng thái dữ liệu bị phá vỡ một nửa (localStorage đã bị ghi đè nhưng lịch sử IndexedDB bị xóa trắng/mất). Ngoài ra, ngay cả khi rollback chạy:
    - Dòng 405 gọi `rollbackSnapshot.historyItems.reverse()` mutate trực tiếp mảng snapshot và tái tạo mới `id`/`savedAt` qua `historyService.save()`.
    - Dòng 400–402 thiếu nhánh `else { localStorage.removeItem(STORAGE_KEYS.abbreviations); }` khi ban đầu không có viết tắt.
    - Không rollback `preferences` và không rollback `examData`.
- **Problem**: Hai cam kết cốt lõi của tính năng Backup/Restore ("Full User Data Backup" và "Atomic Rollback") đều không hoạt động đúng trong thực tế.
- **Impact**: Người dùng chuyển thiết bị hoặc khôi phục bản sao lưu bị mất toàn bộ lịch coi thi và thiết lập giao diện (Dark/Light, Accent, Ngôn ngữ); trường hợp lỗi IndexedDB (hết quota / private browsing / DB blocked) gây mất lịch sử vĩnh viễn mà hệ thống vẫn báo khôi phục thành công.
- **Reproduction / Trigger Conditions**:
  1. Bật Dark Mode + chọn ngôn ngữ English + nạp lịch coi thi → nhấn `Sao lưu` → kiểm tra JSON tải xuống: `preferences.theme` là `null`, `preferences.accentTheme` bị gán `'dark'` (nếu chưa đổi accent), không có trường `examData` hay `language`.
  2. Chặn quyền ghi IndexedDB (hoặc giả lập IDB `QuotaExceededError`) rồi gọi `backupService.restoreFromBackup(backup)` → hàm trả về `{ success: true }` dù lịch sử không được lưu vào IDB.
- **Recommendation**:
  1. Đọc/ghi đúng `STORAGE_KEYS.colorTheme` cho `theme`, `STORAGE_KEYS.accentTheme` cho `accentTheme`, bổ sung `language` và `examData` vào `BackupDataPayload`, đồng thời gọi action của `useUIStore` và `useExamStore` sau khi restore để đồng bộ state tức thì.
  2. Tách/cung cấp phương thức `historyService.replaceAllStrict(items)` không nuốt lỗi (ghi đè trực tiếp mảng `HistoryItem[]` giữ nguyên `id` và `savedAt`) để `restoreFromBackup` bắt được lỗi IDB thật và thực hiện rollback đầy đủ.
- **Code Example**:
  ```ts
  // src/core/schedule/history.service.ts — phương thức strict cho Backup/Restore
  replaceAllStrict: async (items: HistoryItem[]): Promise<void> => {
      await set(STORAGE_KEY, items.slice(0, MAX_ITEMS));
  },

  // src/core/backup/backup.service.ts — đọc đúng khóa & đồng bộ UI/Exam
  const preferences: BackupPreferences = {
      theme: localStorage.getItem(STORAGE_KEYS.colorTheme),
      accentTheme: localStorage.getItem(STORAGE_KEYS.accentTheme),
      language: localStorage.getItem(STORAGE_KEYS.language),
  };

  // Trong restoreFromBackup:
  await historyService.replaceAllStrict(backup.data.history ?? []);
  if (backup.data.preferences?.theme === 'dark' || backup.data.preferences?.theme === 'light') {
      useUIStore.getState().setDarkMode(backup.data.preferences.theme === 'dark');
  }
  if (backup.data.preferences?.accentTheme) {
      useUIStore.getState().setAccentTheme(backup.data.preferences.accentTheme as AccentThemeId);
  }
  ```
- **Confidence**: `Confirmed`

---

#### [BUG-03] Race condition bất đồng bộ khi Upload, Crash + Kẹt `isProcessing: true`, Chuyển hướng che lỗi và `<Toast />` vô hình trên `WelcomeView`
- **Severity**: `HIGH`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/stores/schedule.store.ts:168-254`
  - `src/views/welcome/WelcomeView.tsx:217-220, 228, 247`
  - `src/app/layout/AppLayout.tsx:228`
- **Evidence**:
  - `schedule.store.ts:228-246`: `handleFileUpload` là hàm đồng bộ nhưng gọi `get().processLoadedData(...)` (hàm `async`) mà **không `await` hay gắn `.catch()`**:
    ```ts
    if (parsedJson.weeks && parsedJson.metadata) {
        get().processLoadedData(parsedJson, t, lang);
        return;
    }
    ```
  - `schedule.store.ts:168-206`: `processLoadedData` đặt `set({ isProcessing: true })` (dòng 169), sau đó không có `try/catch/finally` bao bọc:
    - Dòng 178: `sanitizedData.weeks[0].dateRange` ném `TypeError` nếu `weeks` rỗng (`[]`).
    - Dòng 205: `localStorage.setItem(...)` ném `QuotaExceededError` nếu bộ nhớ đầy.
    - Khi lỗi xảy ra, promise bị reject không xử lý và `isProcessing` **kẹt vĩnh viễn ở `true`**.
  - `WelcomeView.tsx:217-220`:
    ```ts
    handleFileUpload(content, t, i18n.language);
    if (useScheduleStore.getState().data) {
        navigate('/today', { replace: true });
    }
    ```
    Vì `handleFileUpload` không `await` `processLoadedData`:
    - **Trường hợp upload mới hoàn toàn** (`data === null`): tại dòng 218 `data` vẫn là `null` (vì `processLoadedData` còn đang `await historyService.save`), nên điều kiện `if` không chạy — trang chỉ điều hướng nhờ `useEffect` (dòng 194) khi `isForceUpload === false`. Nếu người dùng vào từ nút "Tải lịch mới" (`forceUpload: true`) khi `data === null`, trang sẽ không bao giờ điều hướng.
    - **Trường hợp tải lại file khi đã có lịch cũ (`isForceUpload === true` và `data !== null`)**: ngay cả khi file mới **bị lỗi parse**, `useScheduleStore.getState().data` vẫn giữ lịch cũ nên dòng 218 lập tức `navigate('/today')`, **che giấu hoàn toàn thông báo lỗi vừa đặt trong `store.error`**!
  - `AppLayout.tsx:228` là nơi duy nhất mount `<Toast />`, còn `WelcomeView` (route `/`) nằm ngoài `AppLayout` (`router.tsx:100`). Do đó mọi `useUIStore.getState().setToast(...)` gọi tại `WelcomeView.tsx:228, 247` (cảnh báo file > 2MB) hoàn toàn **không được render ra màn hình**.
- **Problem**: Chuỗi luồng nhập liệu chính (entrypoint quan trọng nhất của ứng dụng) mắc cùng lúc 4 lỗi phối hợp giữa store bất đồng bộ và UI feedback.
- **Impact**: Người dùng tải file sai/lỗi khi đã có lịch bị đẩy thẳng về `/today` mà không hiểu vì sao lịch mới không cập nhật; chọn file > 2MB trên màn hình chào mừng không thấy phản hồi nào; upload file JSON có `weeks: []` hoặc hết dung lượng `localStorage` làm treo giao diện ở trạng thái đang xử lý mãi mãi.
- **Reproduction / Trigger Conditions**:
  1. Nạp một lịch hợp lệ → bấm đổi/tải lịch mới (`forceUpload: true`) → chọn tệp HTML/text lỗi → ứng dụng tự nhảy về `/today` không hiện lỗi.
  2. Ở màn hình Welcome (`/`), chọn tệp lớn hơn 2MB → không có toast nào xuất hiện.
  3. Upload tệp JSON `{"metadata":{"teacher":"A"},"weeks":[]}` → ném `Unhandled Rejection (TypeError)` và kẹt `isProcessing: true`.
- **Recommendation**:
  1. Chuyển `handleFileUpload` thành `async (content, t, lang): Promise<boolean>`, `await get().processLoadedData(...)` và bọc toàn bộ `processLoadedData` trong `try / catch / finally` (luôn reset `isProcessing: false`, xử lý `QuotaExceededError` và kiểm tra `sanitizedData.weeks.length > 0`).
  2. Trong `WelcomeView.processContent`, chỉ điều hướng khi `const ok = await handleFileUpload(...)` trả về `true`.
  3. Mount `<Toast />` ở cấp root (`App.tsx` hoặc `Router`) thay vì chỉ trong `AppLayout` để mọi route (bao gồm `/`) đều hiển thị toast.
- **Code Example**:
  ```ts
  // src/core/stores/schedule.store.ts
  handleFileUpload: async (content, t, lang): Promise<boolean> => {
      try {
          if (!content || content.trim().length === 0) throw new Error(t('error.noData'));

          let parsedData: ScheduleData | null = null;
          if (content.trim().startsWith('{')) {
              const parsedJson = JSON.parse(content) as ScheduleData;
              if (!Array.isArray(parsedJson?.weeks) || parsedJson.weeks.length === 0 || !parsedJson.metadata) {
                  throw new Error(t('error.invalidStructure'));
              }
              parsedData = parsedJson;
          } else {
              parsedData = parseScheduleHTML(content);
          }

          if (!parsedData || parsedData.weeks.length === 0) {
              throw new Error(t('error.noData'));
          }

          await get().processLoadedData(parsedData, t, lang);
          return true;
      } catch (err: unknown) {
          const message = err instanceof Error ? t(err.message) : t('error.noData');
          set({ error: message, isProcessing: false });
          return false;
      }
  },
  ```
- **Confidence**: `Confirmed`

---

#### [BUG-04] Lệch khóa lưu trữ Lịch coi thi (`tdytime_exam_v1` vs `exam-storage`) và `resetAll()` bỏ sót dữ liệu khi "Xóa toàn bộ dữ liệu"
- **Severity**: `HIGH`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/stores/exam.store.ts:38`
  - `src/core/config/constants.ts:36`
  - `src/i18n/config.ts:221`
  - `src/core/stores/schedule.store.ts:396-419`
- **Evidence**:
  - `exam.store.ts:38`: `name: 'tdytime_exam_v1'` (hardcoded)
  - `constants.ts:36`: `examStorage: 'exam-storage'`
  - `i18n/config.ts:221`:
    ```ts
    const hasData = Boolean(
        localStorage.getItem(STORAGE_KEYS.activeSchedule) ||
        localStorage.getItem(STORAGE_KEYS.examStorage)
    );
    ```
  - `schedule.store.ts:396-401`:
    ```ts
    resetAll: async () => {
        localStorage.removeItem(STORAGE_KEYS.activeSchedule);
        localStorage.removeItem(STORAGE_KEYS.language);
        await historyService.clear();
        useUIStore.getState().resetAll();
    ```
- **Problem**:
  1. `exam.store.ts` lưu dữ liệu dưới khóa `'tdytime_exam_v1'`, khác hoàn toàn hằng số `STORAGE_KEYS.examStorage` (`'exam-storage'`). Vì vậy `i18n/config.ts:221` **không bao giờ phát hiện** người dùng chỉ có dữ liệu lịch coi thi để pre-load gói ngôn ngữ đầy đủ.
  2. Hành động `resetAll()` (được gắn vào nút nguy hiểm "Đặt lại ứng dụng / Xóa toàn bộ dữ liệu" trong `DangerZoneCard.tsx`) **không xóa**:
     - Dữ liệu lịch coi thi (`useExamStore.getState().clearExamData()` / `'tdytime_exam_v1'`)
     - Từ điển viết tắt toàn cục (`STORAGE_KEYS.abbreviations` = `'global_abbreviations'`)
     - Dữ liệu đo lường (`STORAGE_KEYS.analytics` = `'tdytime_analytics_v1'`)
     - Ngày sao lưu gần nhất (`STORAGE_KEYS.lastBackupDate`)
     - Ghi chú cũ (`STORAGE_KEYS.legacySessionNotes`)
- **Impact**: Vi phạm trực tiếp quyền riêng tư/kỳ vọng của người dùng dùng máy tính dùng chung (phòng giáo vụ/phòng máy): sau khi bấm "Xóa toàn bộ dữ liệu", lịch coi thi và các viết tắt môn học của giảng viên vẫn còn nguyên trong trình duyệt. Ngoài ra, người dùng chỉ nạp lịch coi thi bị thiếu bản dịch đầy đủ lúc khởi động.
- **Reproduction / Trigger Conditions**: Nạp lịch coi thi và thêm viết tắt môn học → vào `Settings` → `Dữ liệu` → `Danger Zone` → xác nhận `Reset App` → mở lại `/exam` hoặc `localStorage`: toàn bộ lịch coi thi và `global_abbreviations` vẫn tồn tại.
- **Recommendation**: Hợp nhất khóa lưu trữ lịch coi thi về một hằng số duy nhất trong `STORAGE_KEYS` (kèm bước di chuyển dữ liệu một lần nếu đổi tên, hoặc cập nhật `STORAGE_KEYS.examStorage = 'tdytime_exam_v1'` để tương thích ngược người dùng hiện tại). Cập nhật `resetAll()` để gọi `useExamStore.getState().clearExamData()`, `useAnalyticsStore.getState().clearAnalytics()`, và xóa tất cả các khóa trong `STORAGE_KEYS`.
- **Code Example**:
  ```ts
  // src/core/config/constants.ts — tương thích ngược với dữ liệu đang lưu trên máy người dùng
  export const STORAGE_KEYS = {
      ...
      examStorage: 'tdytime_exam_v1',
  } as const;

  // src/core/stores/schedule.store.ts — resetAll đầy đủ
  resetAll: async () => {
      localStorage.removeItem(STORAGE_KEYS.activeSchedule);
      localStorage.removeItem(STORAGE_KEYS.abbreviations);
      localStorage.removeItem(STORAGE_KEYS.language);
      localStorage.removeItem(STORAGE_KEYS.lastBackupDate);
      localStorage.removeItem(STORAGE_KEYS.legacySessionNotes);
      localStorage.removeItem(STORAGE_KEYS.legacyTheme);
      await historyService.clear();
      useExamStore.getState().clearExamData();
      useAnalyticsStore.getState().clearAnalytics();
      useUIStore.getState().resetAll();
      // ... reset state của scheduleStore
  },
  ```
- **Confidence**: `Confirmed`

---

#### [BUG-05] `scrollToCurrentWeek` và `autoExpandWeek` trong `SemesterView` thất bại im lặng do `LazyRender`
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/views/semester/SemesterView.tsx:74-82, 116-122, 269-280`
  - `src/ui/LazyRender.tsx`
- **Evidence**: Mỗi `<WeekAccordion>` (thành phần gắn `id="week-card-${wIdx}"`) đều được bọc bên trong `<LazyRender rootMargin="1000px">`. Khi tuần mục tiêu nằm ngoài vùng `IntersectionObserver` (ví dụ tuần 12–16 khi đang ở đầu trang), `LazyRender` chỉ render một `<div style={{ minHeight }}>` trống **không có thuộc tính `id`**. Do đó `document.getElementById('week-card-' + wIdx)` tại dòng 75 và 116 trả về `null` và không làm gì cả.
- **Problem**: Nút "Tuần hiện tại" trên `SemesterView` và luồng nhảy từ trang khác qua `location.state.autoExpandWeek` chỉ hoạt động với vài tuần đầu tiên đã được mount.
- **Impact**: Người dùng giữa/cuối học kỳ nhấn nút "Hiện tại" trên màn hình Học kỳ nhưng trang đứng yên không cuộn tới tuần hiện tại.
- **Reproduction / Trigger Conditions**: Nạp lịch 15+ tuần khi đang ở tuần 10 trở đi → mở `/semester` → bấm nút "Hiện tại" ngay khi vào trang → không cuộn.
- **Recommendation**: Gắn `id={`week-card-${wIdx}`}` trực tiếp lên phần tử wrapper ngoài cùng (bên ngoài `LazyRender`) và thêm prop `forceRender={isExpanded}` cho `LazyRender` khi tuần đang được mở rộng.
- **Confidence**: `Confirmed`

---

#### [BUG-06] `WeeklyView` khóa cứng (dead-end trap) không có thanh điều hướng khi rơi vào tuần trống giữa học kỳ
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/views/weekly/WeeklyView.tsx:42-44`
  - `src/core/stores/schedule.store.ts:440-455`
- **Evidence**:
  ```tsx
  // WeeklyView.tsx:42-44
  if (currentWeekIndex === -1 && !hasSessions) {
      return <h1 className="p-8 text-center text-base font-bold text-slate-600 dark:text-slate-400">{t('weekly.noData')}</h1>;
  }
  ```
  Trong khi `findCurrentWeekIndex` (`schedule.store.ts:454`) chủ đích trả về `-1` khi ngày hiện tại nằm giữa 2 tuần có lịch (ví dụ tuần nghỉ Tết / tuần thi giữa kỳ không xuất hiện trong bảng UMS).
- **Problem**: Nhánh `early return` trên trả về duy nhất thẻ `<h1>`, bỏ qua hoàn toàn `<WeekNavigation />`. Người dùng không có bất kỳ nút Trước/Sau hay chọn tuần nào để thoát ra khỏi màn hình trống này.
- **Impact**: Trong suốt các tuần nghỉ xen giữa học kỳ, tab "Tuần" (`WeeklyView`) trở nên vô dụng hoàn toàn (không thể xem tuần trước hoặc tuần sau).
- **Reproduction / Trigger Conditions**: Nạp lịch có khoảng trống giữa tuần 5 và tuần 6, đặt thời gian hệ thống rơi vào tuần trống đó → mở `/weekly` → chỉ hiện chữ "Không có dữ liệu" và không có nút chuyển tuần.
- **Recommendation**: Không return sớm trước `<WeekNavigation />` khi `data.weeks.length > 0`; thay vào đó chọn tuần gần nhất phía sau (hoặc giữ `WeekNavigation` luôn hiển thị kèm `EmptyState` và nút nhảy tới tuần dạy tiếp theo).
- **Confidence**: `Confirmed`

---

#### [BUG-07] Sai lệch múi giờ (`setUTCHours` trộn giờ cục bộ), thiếu Tiết 10 trong bảng giờ chuẩn và lệch timezone trong `schedule.index.ts`
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/views/today/useTodayData.ts:178-180`
  - `src/core/hooks/useScheduleFilter.ts:66-68`
  - `src/core/config/constants.ts:368-406`
  - `src/views/settings/PeriodStandardsCard.tsx:35-45`
  - `src/core/schedule/schedule.index.ts:116-155`
- **Evidence**:
  - `useTodayData.ts:178-180` và `useScheduleFilter.ts:66-68`:
    ```ts
    const endOfDay = new Date(semesterBounds.end);
    endOfDay.setUTCHours(23, 59, 59, 999);
    if (nowTs > endOfDay.getTime()) return 'AFTER_SEMESTER';
    ```
    Toàn bộ các mốc khác (`startOfDay`, `todayEnd`, `parseDateFromRange`) đều dùng local `setHours(...)`, riêng `endOfDay` dùng `setUTCHours(23, 59, 59, 999)`. Tại múi giờ UTC+7 (Việt Nam), `23:59:59 UTC` tương đương `06:59:59` sáng **hôm sau**; thậm chí với buổi học tối (`18:00-21:00` ngày cuối kỳ = `11:00-14:00 UTC`), mốc chuyển `AFTER_SEMESTER` bị dịch sai 7 giờ.
  - `constants.ts:368-406`: `PERIOD_TIMES` và `PERIOD_TIMES_TH` định nghĩa tiết `1..9` rồi nhảy cóc thẳng sang `11..15`, **bỏ sót hoàn toàn Tiết 10**. Đồng thời `PeriodStandardsCard.tsx:35-45` chỉ hiển thị cố định tiết `1-4, 6-9, 11-13` (bỏ qua tiết 5, 10, 14, 15).
  - `schedule.index.ts:116-155`: `startTs`/`endTs` được tính qua `new Date(y, m - 1, d, h, min)` theo múi giờ trình duyệt, nhưng `timeRangeStr` lại format theo `config.timezone` (`userTimezone`), gây sai lệch giờ hiển thị với trạng thái LIVE/COMPLETED nếu giảng viên công tác ở múi giờ khác Việt Nam.
- **Problem**: Các giả định không nhất quán giữa giờ UTC và giờ địa phương cùng lỗ hổng bảng tiết học tạo ra sai số hiển thị và phân loại buổi học.
- **Impact**: Bất kỳ buổi học nào bắt đầu hoặc kết thúc ở Tiết 10 đều rơi vào fallback `00:00 - 23:59` (`hasValidEndTime: false`), luôn hiển thị sai trạng thái `LIVE` cả ngày; trạng thái kết thúc học kỳ chuyển trễ 7 tiếng.
- **Reproduction / Trigger Conditions**: Nạp lịch có buổi học `Tiết 7-10` hoặc `Tiết 10-12` → kiểm tra giờ hiển thị bị fallback; kiểm tra ngày cuối học kỳ lúc 01:00 sáng hôm sau tại UTC+7 → vẫn chưa chuyển `AFTER_SEMESTER`.
- **Recommendation**: Thay `setUTCHours(23, 59, 59, 999)` bằng `setHours(23, 59, 59, 999)` cho đồng bộ; bổ sung định nghĩa Tiết 10 vào `PERIOD_TIMES` / `PERIOD_TIMES_TH` và render bảng `PeriodStandardsCard` động từ hằng số chuẩn.
- **Confidence**: `Confirmed`

---

#### [BUG-08] Bỏ qua cờ `isMockEnabled`, lọc thiếu giảng viên ở `nextTeaching`/`isWeekEmpty` và trạng thái lịch thi trên `TodayHeader` bị đóng băng
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/views/today/useTodayData.ts:27, 37, 77, 146, 155-159`
  - `src/core/hooks/useCalculatedTime.ts:25`
  - `src/views/today/TodayHeader.tsx:25-27`
- **Evidence**:
  - `useTodayData.ts:37` kiểm tra `if (mockState)` mà không đọc `isMockEnabled` (tương tự ở `useCalculatedTime.ts:25`), nên khi tắt mock (`isMockEnabled: false`) nhưng còn `mockState`, đồng hồ vẫn chạy thời gian giả.
  - `useTodayData.ts:155-159`:
    ```ts
    const next = sessionsIndex.find(s => s.startTs > endOfTodayTs);
    const nextSessions = sessionsIndex.filter(s => s.weekIdx === next.weekIdx && s.dayIdx === next.dayIdx);
    ```
    Không lọc `isMainTeacher(s.teacher, teacherName)` như ở `todaySessions` (dòng 126). Dòng 146 (`isWeekEmpty`) lại dùng `.toLowerCase().includes(...)` thô thay vì `isMainTeacher` (bỏ qua chuẩn hóa dấu/học hàm `ThS.`, `TS.`).
  - `TodayHeader.tsx:25-27`:
    ```ts
    const proximity = useMemo(() => getExamProximity(examSessions), [examSessions]);
    const upcomingCount = useMemo(() => getUpcomingExamCount(examSessions, 7), [examSessions]);
    const isOngoing = useMemo(() => hasOngoingExam(examSessions), [examSessions]);
    ```
    Ba hàm này gọi `Date.now()` bên trong nhưng `useMemo` chỉ phụ thuộc vào `[examSessions]`, nên nếu người dùng giữ tab mở qua nửa đêm hoặc đến giờ thi, nút lịch thi không bao giờ cập nhật độ ưu tiên/trạng thái `isOngoing`.
- **Problem**: Logic đồng bộ thời gian thực và phân tách giảng viên chính/đồng giảng không nhất quán giữa các phần trong cùng trang `TodayView`.
- **Impact**: Khu vực "Buổi giảng tiếp theo" (`NextTeachingSection`) hiển thị nhầm lịch của giảng viên đồng giảng; badge "Đang diễn ra" của lịch coi thi không tự sáng lên khi đến giờ thi nếu không F5 trang.
- **Reproduction / Trigger Conditions**: Nạp lịch có giảng viên đồng giảng dạy vào ngày mai trong khi giảng viên chính nghỉ → mở `/today` → `NextTeachingSection` hiện buổi của đồng giảng.
- **Recommendation**: Áp dụng `isMainTeacher(s.teacher, teacherName)` đồng nhất cho `isWeekEmpty` và `nextTeaching`; truyền `now.getTime()` từ `TodayView` xuống `TodayHeader` làm dependency cho 3 `useMemo`; kiểm tra `isMockEnabled && mockState` nhất quán.
- **Confidence**: `Confirmed`

---

#### [BUG-09] Chia cho 0 (`NaN%`), mutate trực tiếp dữ liệu trong `analyzer.ts`, trùng lặp ID và `NaN` exam status
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/schedule/analyzer.ts:53-88, 227, 249-259`
  - `src/core/exam/exam.parser.ts:18-26, 49-53, 84`
  - `src/core/schedule/schedule.index.ts:159`
  - `src/core/schedule/parser.ts:125-127`
- **Evidence**:
  - `analyzer.ts:249-259`: Khi lịch chỉ toàn giảng viên đồng giảng hoặc không có tiết chính (`totalHours === 0`), phép tính `Math.round((typeDistribution[CourseType.LT] / totalHours) * 100)` cho ra **`NaN`**, hiển thị `NaN%` trên `StatisticsView`.
  - `analyzer.ts:58, 84`: `s.hasConflict = false / true` ghi đè trực tiếp lên object `CourseSession` bên trong `ScheduleData` truyền vào (phá vỡ tính thuần khiết/immutability của state). Ngoài ra dòng 227 tính số xung đột bằng `Math.round(totalConflictsCount / 2)` sẽ sai lệch khi có xung đột 3 buổi cùng lúc (3 buổi → báo 2 xung đột thay vì 1 cụm hoặc 3 cặp).
  - `exam.parser.ts:84`: `id: `${courseCode}_${dateStr.replace(SLASH_GLOBAL_REGEX, '')}`` bị trùng lặp hoàn toàn khi giảng viên coi thi cùng một mã học phần ở 2 ca thi hoặc 2 phòng trong cùng một ngày (gây cảnh báo duplicate React key và lỗi render).
  - `exam.parser.ts:49-53 & 23-25`: `toTimestamp` không kiểm tra `Number.isNaN(ts)` khi dòng TSV có ngày/giờ sai định dạng; sau đó `getExamStatus` so sánh `now < NaN` (`false`) và `now > NaN` (`false`) nên rơi vào **`return 'ongoing'`** (báo đang thi sai!).
  - `schedule.index.ts:159`: `id` không bao gồm `group`/`className`/`room`/`teacher`, nên hai buổi trùng giờ cùng mã học phần (hoặc xung đột) sinh trùng React key; `parser.ts:125-127` tính `periodCount = endPeriod - startPeriod + 1` cho ra `1` (`0 - 0 + 1`) ngay cả khi không parse được tiết (`slotMatch` null).
- **Problem**: Các edge-case dữ liệu thực tế (lịch trống giảng viên chính, coi thi 2 ca cùng môn trong ngày, dòng ngày sai định dạng) không được chặn ở tầng core logic.
- **Impact**: Hiển thị `NaN%` trên trang Thống kê, đánh dấu nhầm buổi thi lỗi định dạng là "Đang diễn ra", và lỗi đối chiếu DOM của React do trùng `key`.
- **Reproduction / Trigger Conditions**: Nạp TSV coi thi có 2 dòng cùng `courseCode` và cùng ngày (khác giờ/phòng), hoặc 1 dòng có cột giờ là `TBD` → kiểm tra danh sách thi trên `/exam`.
- **Recommendation**: Guard `totalHours > 0` trước khi chia trong `analyzer.ts`; tránh mutate input trực tiếp; tạo ID duy nhất bao gồm `timeStr` + `room` + `rowIndex` trong `exam.parser.ts` và kiểm tra `!Number.isFinite(startTime)` để bỏ qua dòng lỗi; thêm phân biệt `room`/`group`/`index` vào ID trong `schedule.index.ts`.
- **Confidence**: `Confirmed`

---

#### [BUG-10] `analytics.store` không bao giờ nạp lại hàng đợi offline từ `localStorage`, thiếu khóa chống gửi trùng và dùng snapshot cũ
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/stores/analytics.store.ts:114-121, 155-160, 193-215`
- **Evidence**:
  - `analytics.store.ts:114-120`: Khởi tạo cứng `events: [], pendingQueue: [], performance: {}, routeViews: {}, interactionCount: 0` mà **không bao giờ đọc lại** `STORAGE_KEY` từ `localStorage`.
  - Khi người dùng mở lại app sau phiên offline, sự kiện đầu tiên gọi `recordEvent()` sẽ chạy `persistSnapshotToStorage(...)` ở dòng 155 và **ghi đè xóa sạch toàn bộ `pendingQueue` offline của phiên trước**.
  - `flushQueue` (dòng 193–215) không có cờ `isFlushing`: nếu 2 sự kiện xảy ra liên tiếp khi online (`recordEvent` dòng 167 gọi `void get().flushQueue()`), cả 2 lệnh gửi cùng một mảng `batch` đồng thời (nhân đôi dữ liệu gửi lên endpoint). Hơn nữa dòng 195 destructure `performance, routeViews, interactionCount` **trước** `await sendPayloadToEndpoint`, rồi dùng chính các giá trị cũ đó ghi đè lại `localStorage` tại dòng 205–210 sau khi `await` hoàn tất.
- **Problem**: Toàn bộ cơ chế "offline queue persistence" trong `analytics.store` bị hỏng vòng đời khôi phục và gặp race condition khi flush.
- **Impact**: Mất toàn bộ sự kiện analytics thu thập lúc offline sau khi tải lại trang; nếu cấu hình `VITE_ANALYTICS_ENDPOINT`, endpoint sẽ nhận trùng lặp sự kiện.
- **Reproduction / Trigger Conditions**: Tắt mạng → thao tác sinh sự kiện → kiểm tra `localStorage['tdytime_analytics_v1']` thấy có `pendingQueue` → reload trang và thao tác 1 lần → toàn bộ queue cũ bị xóa trắng.
- **Recommendation**: Đọc và kiểm tra schema `STORAGE_KEY` trong hàm khởi tạo store (hydrate `pendingQueue` an toàn); thêm biến module-level `let isFlushing = false` chống gọi song song; trong `set((state) => ...)` sau `await`, lấy `state.performance`, `state.routeViews`, `state.interactionCount` mới nhất thay vì biến closure cũ.
- **Confidence**: `Confirmed`

---

#### [BUG-11] Lỗi logic lọc (`isMainTeacher`, `sessionTime` bị bỏ qua) và nút Reset ở Settings không đồng bộ store / sai Toast key
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/core/schedule/schedule.utils.ts:29-34, 132-154`
  - `src/core/hooks/useScheduleFilter.ts:29-36`
  - `src/views/settings/AbbreviationsCard.tsx:60-63`
  - `src/views/settings/CourseTypeCard.tsx:85`
- **Evidence**:
  - `schedule.utils.ts:29-34`:
    ```ts
    export const isMainTeacher = (tName: string, mainTeacherName: string) => {
        if (!tName || tName === CHUA_RO || tName === 'Unknown') return true;
        const main = normalizeTeacherName(mainTeacherName);
        const target = normalizeTeacherName(tName);
        return target.includes(main) || main.includes(target);
    };
    ```
    Nếu `main` hoặc `target` sau chuẩn hóa là chuỗi rỗng `""` (ví dụ `mainTeacherName` chỉ là `"GV."` hoặc trống), `target.includes("")` luôn trả về `true` → mọi giảng viên đồng giảng đều bị nhận nhầm thành giảng viên chính.
  - `schedule.utils.ts:141-154`: `FilterState` định nghĩa trường `sessionTime: string` nhưng `createSessionFilter` và `useScheduleFilter.hasActiveFilters` (dòng 32) **hoàn toàn không kiểm tra `filters.sessionTime`**.
  - `AbbreviationsCard.tsx:60-63`: `suggestAbbreviations` ghi thẳng vào store (`setAbbreviations(next)`), nhưng `handleReset` chỉ xóa `tempAbbr` cục bộ (không gọi `setAbbreviations({})`) trong khi hiện thông báo thành công; `CourseTypeCard.tsx:85` tương tự và còn gọi sai khóa i18n `t('settings.toast.thresholdsReset')` (của tính năng Thresholds đã gỡ bỏ).
- **Problem**: Sai lệch giữa hợp đồng dữ liệu (interface/hành vi người dùng kỳ vọng) và logic thực thi.
- **Impact**: Bộ lọc theo ca học không hoạt động nếu được truyền vào; lọc tên giảng viên rỗng khớp sai tất cả; người dùng bấm Reset ở trang Cài đặt rồi rời trang thì dữ liệu vẫn giữ nguyên bản cũ.
- **Reproduction / Trigger Conditions**: Vào `Settings` → `Phân loại môn` → nhấn nút `Đặt lại` → xem thông báo hiện sai ngữ cảnh (`thresholdsReset`) và khi chuyển tab không bấm Lưu thì thay đổi biến mất.
- **Recommendation**: Kiểm tra `if (!main || !target) return false;` trong `isMainTeacher`; bổ sung điều kiện lọc `filters.sessionTime` vào `createSessionFilter` & `hasActiveFilters` (hoặc loại bỏ trường chết khỏi `FilterState`); tách rõ khóa i18n riêng cho `CourseTypeCard` và đồng bộ hành vi lưu/reset trong `AbbreviationsCard`.
- **Confidence**: `Confirmed`

---

#### [BUG-12] Rò rỉ Timer, bỏ lỡ `beforeinstallprompt` do trễ 5.5s và xử lý IndexedDB transaction chưa an toàn
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/app/PWAUpdateHandler.tsx:53-81`
  - `src/app/App.tsx:34-48`
  - `src/core/utils/idb.ts:10-55`
  - `src/ui/primitives/Toast.tsx:12-24`
  - `src/views/semester/SemesterView.tsx:74, 126, 148, 154`
  - `src/views/settings/SettingsView.tsx:139`
- **Evidence**:
  - `PWAUpdateHandler.tsx:77-80`: Cleanup lấy bản sao tham chiếu `const timeouts = timeoutIds.current;` tại thời điểm mount, trong khi `addTimeout` (dòng 56) **gán lại mảng mới** (`timeoutIds.current = timeoutIds.current.filter(...)`). Khi unmount, cleanup chỉ xóa mảng cũ rỗng hoặc đã lỗi thời, làm rò rỉ các timeout mới.
  - `App.tsx:34-48`: Hoãn mount `<PWAUpdateHandler />` tới **5.5 giây** sau khi tải trang. Sự kiện `beforeinstallprompt` thường được trình duyệt bắn ra trong 1–2 giây đầu tiên sau khi load manifest/SW, nên bị bỏ lỡ hoàn toàn; ngoài ra nếu người dùng mở Settings trước giây thứ 5.5 và bấm nút "Cài đặt ứng dụng", `window.triggerPWAInstall` là `undefined`.
  - `idb.ts:10-55`: Mở mới một kết nối `indexedDB.open()` cho **mỗi** thao tác `get`/`set`/`remove` mà không cache singleton và không gọi `db.close()` (có thể gây chặn `onversionchange` khi nâng cấp schema sau này). Quan trọng hơn, `set()` (dòng 40) và `remove()` (dòng 51) resolve ở `request.onsuccess` thay vì `transaction.oncomplete` — trong IndexedDB, `request.onsuccess` bắn ra **trước khi transaction commit xong xuống đĩa** (nếu tab đóng hoặc quota lỗi lúc commit, dữ liệu mất nhưng Promise đã resolve thành công).
  - `Toast.tsx:19-21`: `setTimeout(() => setToast(null), 300)` nằm lồng trong timer 3000ms không được dọn khi unmount hoặc khi toast mới xuất hiện, gây tắt sớm toast mới; nhấn nút đóng X chỉ set `isVisible(false)` mà không dọn `toast` trong `useUIStore`. `SemesterView` và `SettingsView` cũng có 5 `setTimeout` không được lưu ref để cleanup khi unmount.
- **Problem**: Quản lý vòng đời tài nguyên trình duyệt (event listener sớm, timers, IDB connection/transaction) chưa chặt chẽ.
- **Impact**: Nút cài đặt PWA hoạt động chập chờn trên desktop/Android; có nguy cơ mất dữ liệu ghi IndexedDB khi người dùng đóng tab ngay sau thao tác; toast thông báo biến mất đột ngột khi có 2 hành động liên tiếp.
- **Reproduction / Trigger Conditions**: Truy cập trang web mới mở trên Chrome hỗ trợ PWA → vào nhanh `Settings` → `Dữ liệu` trong 5 giây đầu → bấm `Cài đặt ứng dụng` → không có phản hồi.
- **Recommendation**:
  1. Bắt `beforeinstallprompt` ở module cấp cao (hoặc trong `main.tsx`) ngay khi khởi động và lưu vào store/controller thay vì chờ `PWAUpdateHandler` mount sau 5.5s.
  2. Trong `PWAUpdateHandler`, dùng `Set<number>` trong `useRef` (hoặc đọc `timeoutIds.current` bên trong hàm cleanup).
  3. Cache kết nối `IDBDatabase` singleton (kèm xử lý `onversionchange` để `db.close()`), và resolve `set()`/`remove()` tại `transaction.oncomplete` (kèm `transaction.onerror` / `transaction.onabort`).
- **Confidence**: `Confirmed`

---

#### [BUG-13] Trùng lặp khóa JSON `"cancel"` ghi đè bản dịch và các lỗi runtime nhỏ lẻ (`router.tsx`, `index.html`, `history.service.ts`, `TeachingStructureCard`)
- **Severity**: `MEDIUM`
- **Category**: Bugs & Logic
- **Location**:
  - `src/i18n/locales/vi.json:21, 56` & `src/i18n/locales/en.json:21, 56`
  - `src/app/router.tsx:72`
  - `index.html:77`
  - `src/core/schedule/history.service.ts:50`
  - `src/views/statistics/cards/TeachingStructureCard.tsx:48-51`
- **Evidence**:
  - Trong cả `vi.json` và `en.json`, object `"common"` định nghĩa **hai lần** khóa `"cancel"`:
    - `vi.json:21`: `"cancel": "Hủy"` → bị ghi đè im lặng bởi `vi.json:56`: `"cancel": "Quay lại"`! (Tương tự `en.json:21` `"Cancel"` bị ghi đè bởi `en.json:56` `"Go back"`).
  - `router.tsx:72`: `void loadLanguage(i18n.language)` được gọi trực tiếp trong thân hàm render của `RouteGuard` thay vì trong `useEffect`, vi phạm tính thuần khiết của React render (gọi lặp trên mỗi lần re-render).
  - `index.html:77`: Gọi `localStorage.getItem('accent-theme')` trực tiếp không có `try/catch` (dù dòng 35 ở ngay phía trên có bọc `try/catch` cho dark mode). Trong iframe bị sandbox hoặc trình duyệt chặn storage, script khởi động theme sẽ ném `SecurityError`.
  - `history.service.ts:50`: Gọi `crypto.randomUUID()` không có fallback — hàm này chỉ tồn tại trong **Secure Context (HTTPS / localhost)**, sẽ ném `TypeError` nếu chạy thử qua IP LAN HTTP (ví dụ `http://192.168.x.x:3000`).
  - `TeachingStructureCard.tsx:48-51`: Công thức cân bằng phần trăm `eveningPct = Number((100 - morningPct - afternoonPct).toFixed(1))` có thể sinh giá trị **`-0.1%` hoặc `+0.1%`** cho buổi Tối ngay cả khi `evening.sessions === 0` (do tổng `morningPct + afternoonPct` làm tròn thành `100.1%` hoặc `99.9%`).
- **Problem**: Tập hợp các lỗi phòng thủ và biên (edge-case) rải rác ở tầng khởi động, bản dịch và hiển thị số liệu.
- **Impact**: Toàn bộ hộp thoại xác nhận (`ConfirmModal`, `BackupRestoreCard`) dùng `common.cancel` bị hiển thị sai thành `"Quay lại"`/`"Go back"` thay vì `"Hủy"`/`"Cancel"`; thống kê cơ cấu buổi có thể hiện số âm `-0.1%` khi không có tiết tối; lỗi script khi mở trong môi trường hạn chế storage/HTTP LAN.
- **Reproduction / Trigger Conditions**: Mở bất kỳ hộp thoại xác nhận nào (ví dụ Xóa lịch thi / Reset App) → nút Hủy hiển thị chữ `"Quay lại"`.
- **Recommendation**: Đổi khóa dòng 56 thành `"back": "Quay lại"` / `"Go back"`; chuyển `loadLanguage` vào `useEffect`; gộp đọc `accent-theme` vào cùng khối `try/catch` trong `index.html`; bổ sung fallback tạo UUID khi `crypto.randomUUID` không khả dụng; chỉ áp dụng bù làm tròn cho ca có `sessions > 0` trong `TeachingStructureCard`.
- **Confidence**: `Confirmed`

---

### CATEGORY 3: PERFORMANCE

#### [PERF-01] Thứ tự quy tắc trong `vercel.json` ghi đè và phá hủy hoàn toàn cơ chế Immutable Caching cho `/assets/*`
- **Severity**: `HIGH`
- **Category**: Performance
- **Location**: `vercel.json:6-41`
- **Evidence**:
  ```json
  "headers": [
    {
      "source": "/assets/:path*",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(.*)",
      "headers": [
        ...,
        { "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }
      ]
    }
  ]
  ```
- **Problem**: Theo đặc tả đánh giá `headers` của Vercel (`vercel.json`), khi nhiều rule khớp cùng một URL và định nghĩa trùng tên header (`Cache-Control`), **rule đứng sau sẽ ghi đè giá trị của rule đứng trước**. Vì `/(.*)` khớp với mọi đường dẫn bao gồm `/assets/*.js` và `/assets/*.css` và lại nằm **sau** `/assets/:path*`, toàn bộ tệp bundle tĩnh đã gắn content-hash bị buộc gửi header `Cache-Control: public, max-age=0, must-revalidate` thay vì `max-age=31536000, immutable`.
- **Impact**: Mọi lượt truy cập lại (repeat visit) và thao tác chuyển đổi route lazy-loaded trên Vercel đều phải gửi request revalidation (304) lên CDN/edge cho từng chunk JS/CSS thay vì đọc tức thì từ Disk/Memory Cache, làm giảm tốc độ tải lại, tăng độ trễ mạng trên 3G/4G và lãng phí băng thông CDN.
- **Reproduction / Trigger Conditions**: Triển khai lên Vercel và kiểm tra `curl -I https://<domain>/assets/<any-chunk>.js` — header `Cache-Control` trả về là `public, max-age=0, must-revalidate`.
- **Recommendation**: Đảo thứ tự đặt rule tổng quát `/(.*)` lên **trước**, và đặt rule cụ thể `/assets/:path*` (và các tài sản tĩnh dài hạn khác) ở **sau** để `max-age=31536000, immutable` ghi đè đúng lên `/assets/*` mà vẫn giữ nguyên toàn bộ security headers từ `/(.*)`.
- **Code Example**:
  ```json
  {
    "headers": [
      {
        "source": "/(.*)",
        "headers": [
          { "key": "Content-Security-Policy", "value": "..." },
          { "key": "X-Content-Type-Options", "value": "nosniff" },
          { "key": "X-Frame-Options", "value": "DENY" },
          { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
          { "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }
        ]
      },
      {
        "source": "/assets/:path*",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
        ]
      }
    ]
  }
  ```
- **Confidence**: `Confirmed`

---

#### [PERF-02] Gọi `localStorage.setItem(JSON.stringify(...))` đồng bộ trên Main Thread ở mỗi sự kiện Analytics & PerformanceObserver
- **Severity**: `MEDIUM`
- **Category**: Performance
- **Location**: `src/core/stores/analytics.store.ts:55-68, 155-160, 187-190`
- **Evidence**: Mỗi khi `recordEvent` hoặc `recordPerformanceMetric` (được kích hoạt bởi `useAnalytics` trên mọi route change, sự kiện interaction và `PerformanceObserver` cho FCP/LCP/CLS/TBT) chạy, hàm `persistSnapshotToStorage` gọi `window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))` **đồng bộ** ngay trong Zustand `set()`, tuần tự hóa lại toàn bộ mảng `pendingQueue` (tối đa 200 sự kiện).
- **Problem**: `localStorage.setItem` là API đồng bộ có khóa I/O đĩa trên Main Thread. Gọi nó liên tục ngay trong giai đoạn tải trang (khi các `PerformanceObserver` bắn dồn dập) đi ngược lại chính mục tiêu ngân sách `TBT <= 150ms` của dự án.
- **Impact**: Tăng Total Blocking Time (TBT) và gây giật nhẹ (micro-stutter) trên thiết bị di động cấu hình trung bình/thấp khi `pendingQueue` đầy gần 200 phần tử.
- **Reproduction / Trigger Conditions**: Tương tác liên tục hoặc điều hướng nhiều route khi offline (queue tích lũy lên 200 sự kiện) và profile Main Thread trong Chrome DevTools.
- **Recommendation**: Debounce thao tác ghi `localStorage` (ví dụ 1000ms thông qua `requestIdleCallback` với fallback `setTimeout`) và flush một lần tại sự kiện `pagehide` / `visibilitychange === 'hidden'`.
- **Confidence**: `Confirmed`

---

#### [PERF-03] `ExamView` re-render toàn bộ mỗi 10 giây kèm gom nhóm `O(N×D)` không memo hóa
- **Severity**: `MEDIUM`
- **Category**: Performance
- **Location**: `src/views/exam/ExamView.tsx:175, 191-196, 212-257`
- **Evidence**:
  - Dòng 175: `const currentTimeTs = useCalculatedTime(10000).getTime();` buộc toàn bộ `ExamView` re-render mỗi 10 giây.
  - Dòng 212–257: `tableGroups` và `completedGroups` không được bọc `useMemo` và sử dụng `acc.find((g) => g.dateStr === session.dateStr)` bên trong `.reduce()`, tạo độ phức tạp $O(N \times D)$ trên mỗi chu kỳ 10 giây, đồng thời gọi `getDayName(session.dateStr)` và `t(...)` lặp lại.
  - Dòng 191–196: Thực hiện 4 vòng `.filter()` riêng biệt trên `sessionsWithStatus`.
- **Problem**: Thay vì áp dụng kỹ thuật event-based timer như `useTodayData` (chỉ hẹn giờ tới mốc bắt đầu/kết thúc ca thi tiếp theo), `ExamView` dùng polling 10 giây và tính toán lại toàn bộ cấu trúc bảng không memo hóa.
- **Impact**: Lãng phí CPU và pin trên thiết bị di động khi mở màn hình Lịch coi thi trong thời gian dài (đặc biệt khi lịch coi thi nhiều ca).
- **Reproduction / Trigger Conditions**: Mở `/exam` với React DevTools Profiler → quan sát toàn bộ component cây con re-render mỗi 10 giây kể cả khi không có ca thi nào đổi trạng thái.
- **Recommendation**: Bọc `tableGroups`, `completedGroups` và các bộ đếm trong `useMemo` sử dụng `Map<string, Group>` ($O(N)$) phụ thuộc vào `sessionsWithStatus`; nâng cấp timer từ polling 10 giây sang event-based timer theo mốc `startTime`/`endTime` kế tiếp (tương tự `useTodayData`).
- **Confidence**: `Confirmed`

---

#### [PERF-04] Gói bản dịch i18n phình to (~113 KB) do nhúng toàn bộ Changelog lịch sử và khóa tính năng đã lưu trữ
- **Severity**: `MEDIUM`
- **Category**: Performance
- **Location**:
  - `src/i18n/locales/vi.json` (60,443 bytes)
  - `src/i18n/locales/en.json` (52,598 bytes)
- **Evidence**: Đo trực tiếp trên 2 tệp JSON:
  - Riêng nhánh `"about"` (chủ yếu là toàn bộ changelog lịch sử từ các phiên bản cũ) chiếm **26,420 bytes (43.7%)** ở `vi.json` và **21,559 bytes (41.0%)** ở `en.json`.
  - Ngoài ra tồn tại hàng loạt nhánh khóa của các tính năng đã bị chuyển sang `archive/`: `notes` (357B), `report` (546B), `dev` (480B), `settings.thresholds` (245B), `settings.export` (326B), `weekly.exportICS` (354B), `semester.csv` (208B) — tất cả đều bị đóng gói và tải vào RAM khi gọi `loadLanguage()`.
- **Problem**: Nội dung tĩnh ít khi được mở (lịch sử phiên bản trong tab Thông tin của Settings) đang làm phình gấp đôi gói ngôn ngữ cốt lõi cần tải cho mọi phiên làm việc.
- **Impact**: Tăng kích thước chunk JSON cần tải và parse mỗi khi người dùng mở ứng dụng (đặc biệt ảnh hưởng trên mạng yếu và bộ nhớ thiết bị di động).
- **Reproduction / Trigger Conditions**: Chạy đo dung lượng `vi.json` / `en.json` và kiểm tra kích thước các namespace con.
- **Recommendation**: Tách dữ liệu `about.changelog` sang tệp JSON lazy-loaded riêng (chỉ `import()` khi người dùng mở tab `Info` trong `SettingsView`) và dọn dẹp các khóa i18n mồ côi của tính năng đã archive.
- **Confidence**: `Confirmed`

---

#### [PERF-05] Quét tuyến tính `sessionsIndex` nhiều lượt và vi phạm quy tắc chống barrel import trên Critical Path
- **Severity**: `LOW`
- **Category**: Performance
- **Location**:
  - `src/ui/primitives/Toast.tsx:3`
  - `src/app/layout/AppLayout.tsx:12`
  - `src/views/today/useTodayData.ts:60-63, 125, 145, 155`
- **Evidence**:
  - `AppLayout.tsx` (thuộc critical path mọi trang) import `Toast` từ `@/ui/primitives/Toast`, nhưng `Toast.tsx:3` lại dùng `import { useUIStore } from '@/core/stores';` — kéo toàn bộ barrel `src/core/stores/index.ts` (gồm `schedule.store`, `exam.store`, `analytics.store`, `createAtomicStore`) vào đồ thị phụ thuộc của layout.
  - `useTodayData.ts` tự mô tả "leverage FlatSession index for O(1) queries" nhưng thực tế quét toàn bộ mảng `sessionsIndex` qua 4 lượt `.flatMap`/`.filter`/`.find` riêng biệt.
- **Problem**: Tuy tập dữ liệu học kỳ điển hình nhỏ (<500 buổi) nên độ trễ quét tuyến tính chưa lớn, việc `Toast.tsx` kéo barrel `@/core/stores` làm giảm hiệu quả code-splitting giữa các route (ví dụ route `/exam` hoặc shell layout kéo sớm `schedule.store`).
- **Impact**: Tăng nhẹ kích thước chunk dùng chung ở initial load và làm tăng chi phí tính toán thừa nếu lịch mở rộng nhiều học kỳ.
- **Reproduction / Trigger Conditions**: Kiểm tra import tại `src/ui/primitives/Toast.tsx:3`.
- **Recommendation**: Đổi `Toast.tsx:3` sang import trực tiếp `@/core/stores/ui.store` và duy trì cấu trúc nhóm `Map<weekIdx, FlatSession[]>` nếu mở rộng hỗ trợ đa học kỳ.
- **Confidence**: `Confirmed`

---

### CATEGORY 4: TECH DEBT & CODE QUALITY

#### [DEBT-01] Tích tụ lượng lớn mã chết, trường Store thừa và hằng số từ các tính năng đã đưa vào `archive/`
- **Severity**: `MEDIUM`
- **Category**: Tech Debt & Code Quality
- **Location**:
  - `src/core/stores/schedule.store.ts:44, 67, 72, 75, 78, 85, 268, 277-292, 366-394`
  - `src/core/config/constants.ts:102-112, 339-343, 358`
  - `src/core/constants.ts`
  - `src/ui/ui.types.ts:7`
  - `src/i18n/locales/{vi,en}.json`
- **Evidence**: Kiểm tra tham chiếu chéo toàn bộ `src/`:
  - Các trường/action trong `schedule.store.ts` **không còn bất kỳ nơi nào gọi trong production**: `thresholds`, `setThresholds`, `toggleMockEnabled`, `goToUpload`, `setTimezone`.
  - `constants.ts:102-112` (`tierCOnDemandPrefixes`) vẫn liệt kê các prefix chunk đã xóa từ lâu (`vendor-pdf-`, `exceljs-`, `DevToolsView-`, `NoteModal-`, `ThresholdsCard-`); `SESSION_COLORS` (dòng 339) được đánh dấu deprecated và 0 nơi sử dụng; `src/core/constants.ts` là lớp re-export cũ không cần thiết; `ChangeLogEntry` trong `src/ui/ui.types.ts:7` không có nơi tham chiếu.
  - `vi.json` & `en.json` giữ lại 7 namespace lớn của tính năng đã gỡ bỏ (`notes`, `report`, `dev`, `settings.thresholds`, `settings.export`, `weekly.exportICS`, `semester.csv`).
- **Problem**: Khi di dời các tính năng (Notes, PDF Export, CSV Export, DevTools, Thresholds) sang `archive/future-features/`, phần dây nối còn sót lại trong core store, constants và locales chưa được dọn dẹp đồng bộ.
- **Impact**: Tăng độ nhiễu khi bảo trì, làm phình bộ nhớ trạng thái/bundle và trực tiếp gây ra lỗi `BUG-11` (dùng nhầm toast key `thresholdsReset`) và `BUG-02` (backup dữ liệu `tdy_session_notes` cũ nhưng quên backup `examData` mới).
- **Reproduction / Trigger Conditions**: Chạy `grep` kiểm tra tham chiếu các ký hiệu trên trong `src/`.
- **Recommendation**: Thực hiện một đợt dọn dẹp có kiểm soát: gỡ các trường/action không còn sử dụng trong `schedule.store.ts`, `constants.ts`, `ui.types.ts`, hợp nhất `src/core/constants.ts` về `src/core/config/constants.ts`, và cập nhật lại `tierCOnDemandPrefixes` khớp với cấu hình chunk thực tế của `vite.config.ts`.
- **Confidence**: `Confirmed`

---

#### [DEBT-02] Bộ test tạo cảm giác an toàn giả (False-Confidence Tests) & Tài liệu kỹ thuật lệch pha với hệ thống
- **Severity**: `MEDIUM`
- **Category**: Tech Debt & Code Quality
- **Location**:
  - `tests/release-validation/full-backup-restore.test.ts:92, 211, 223`
  - `tests/release-validation/multi-tab-sw-update.test.ts:27-58`
  - `docs/pwa-lifecycle.md`, `ARCHITECTURE.md`, `README.md`, `SPEC.md`
- **Evidence**:
  - `full-backup-restore.test.ts:92, 211` kiểm tra khóa cũ `tdytime_theme` thay vì khóa thật `color-theme` của `ui.store.ts`, và ở dòng 223 chủ động mock `vi.spyOn(historyService, 'save').mockRejectedValueOnce(...)` để test rollback — **vô tình che khuất 100% lỗi `BUG-02`** (ngoài đời thực `historyService.save` tự bắt và nuốt mọi lỗi IDB nên không bao giờ reject!).
  - `multi-tab-sw-update.test.ts:27-58` chỉ khởi tạo các mock function `vi.fn()` cục bộ và tự assert lẫn nhau mà **không import hay thực thi bất kỳ dòng mã nguồn production nào** (`PWAUpdateHandler.tsx` hay `public/sw.js`).
  - `docs/pwa-lifecycle.md`, `ARCHITECTURE.md`, `README.md`, `SPEC.md` vẫn mô tả các thư viện và module đã bị loại bỏ khỏi `package.json` (`vite-plugin-pwa`, `workbox-window`, `@react-pdf/renderer`, `file-saver`, `notes.store.ts`, `DevToolsView`, `ThresholdsCard`).
- **Problem**: Các bài test đánh dấu "Release Validation" xanh 100% dù hành vi production tương ứng đang hỏng; tài liệu kiến trúc không còn phản ánh sự thật (single source of truth).
- **Impact**: Đánh lừa quy trình review/CI trước khi release và làm tăng mạnh thời gian onboarding cho kỹ sư mới.
- **Reproduction / Trigger Conditions**: Đối chiếu nội dung `tests/release-validation/multi-tab-sw-update.test.ts` (không có lệnh `import` nào từ `src/` hay `public/`) và `full-backup-restore.test.ts:223`.
- **Recommendation**: Viết lại `full-backup-restore.test.ts` để test tích hợp thật với `ui.store`, `exam.store` và mock lỗi ở tầng `idb.ts` (chứng minh rollback hoạt động thật); thay thế `multi-tab-sw-update.test.ts` bằng test hành vi thật của `PWAUpdateHandler` / Service Worker; cập nhật tài liệu `ARCHITECTURE.md` và `docs/pwa-lifecycle.md` khớp với custom SW hiện tại.
- **Confidence**: `Confirmed`

---

#### [DEBT-03] Chuỗi giao diện và locale bị hardcode bỏ qua hệ thống i18n
- **Severity**: `LOW`
- **Category**: Tech Debt & Code Quality
- **Location**:
  - `src/views/shared/WeekCardLayout.tsx:41` (`"Today"`)
  - `src/views/statistics/StatisticsView.tsx:71, 154` (`T${w}`, `'vi-VN'`)
  - `src/views/settings/BackupRestoreCard.tsx:68` (`'File sao lưu quá lớn (>10MB).'`)
  - `src/views/settings/CourseTypeCard.tsx:145, 156` (nhãn tiếng Việt cố định)
  - `src/app/layout/AppLayout.tsx:149, 153, 202` (aria-label / chuỗi tiếng Việt cố định)
  - `src/views/exam/ExamView.tsx:67, 71` (nhãn/format cố định)
- **Evidence**: Nhiều component trộn lẫn `t(...)` với chuỗi tiếng Việt hoặc tiếng Anh hardcode (ví dụ `WeekCardLayout.tsx:41` luôn hiển thị chữ `"Today"` kể cả khi ngôn ngữ là Tiếng Việt; `StatisticsView.tsx:154` luôn format ngày bằng `'vi-VN'` kể cả khi chọn Tiếng Anh).
- **Problem**: Kiểm tra parity (`scripts/check-i18n-parity.mjs`) chỉ đối chiếu khóa giữa `vi.json` và `en.json`, không phát hiện các chuỗi hardcode trực tiếp trong JSX.
- **Impact**: Trải nghiệm đa ngôn ngữ (Việt/Anh) bị lẫn lộn ngôn ngữ trên cùng một màn hình.
- **Reproduction / Trigger Conditions**: Chuyển ngôn ngữ sang `English` → mở `StatisticsView` hoặc xem `BackupRestoreCard` → vẫn xuất hiện nhãn tiếng Việt và format ngày `vi-VN`; chuyển về `Tiếng Việt` → mở `WeeklyView` chế độ thẻ dọc → badge hôm nay hiện chữ `"Today"`.
- **Recommendation**: Đưa toàn bộ chuỗi hiển thị và `aria-label` vào `vi.json` / `en.json`, và dùng `i18n.language === 'vi' ? 'vi-VN' : 'en-US'` nhất quán cho mọi hàm `toLocaleDateString` / `toLocaleString`.
- **Confidence**: `Confirmed`

---

#### [DEBT-04] Tồn tại song song hai lockfile (`package-lock.json` & `bun.lock`) và bất nhất phiên bản Node.js
- **Severity**: `LOW`
- **Category**: Tech Debt & Code Quality
- **Location**:
  - `package-lock.json` & `bun.lock`
  - `.nvmrc`, `.node-version`, `.github/workflows/ci.yml:19`, `.github/workflows/audit.yml:22` (`26`)
  - `package.json` (`engines.node: ">=22.0.0"`)
- **Evidence**: Repository commit đồng thời cả `package-lock.json` (npm) và `bun.lock` (Bun). Trong khi đó CI và `.nvmrc` chỉ định Node `26` với nhãn comment `Setup Node.js (LTS)` (trong khi chu kỳ LTS chẵn và `package.json` ghi `>=22.0.0`).
- **Problem**: Duy trì song song hai lockfile dễ gây lệch cây phụ thuộc giữa môi trường local (nếu developer dùng `bun`) và CI (dùng `npm`).
- **Impact**: Tăng rủi ro "chạy được trên máy mình nhưng lỗi trên CI" và gây thừa thãi trong lịch sử git.
- **Reproduction / Trigger Conditions**: Kiểm tra tệp gốc repository và đối chiếu `.nvmrc` với `package.json`.
- **Recommendation**: Thống nhất duy nhất một package manager (`npm` kèm `package-lock.json` vì CI đang chạy `npm`), xóa `bun.lock` khỏi repository (và thêm vào `.gitignore`), đồng thời thống nhất phiên bản Node LTS rõ ràng giữa `.nvmrc`, CI và `package.json`.
- **Confidence**: `Confirmed`

---

### CATEGORY 5: ARCHITECTURE & SCALABILITY

#### [ARCH-01] Gắn kết chặt qua biến toàn cục không định kiểu trên `window` giữa `PWAUpdateHandler` và `SettingsView`
- **Severity**: `MEDIUM`
- **Category**: Architecture & Scalability
- **Location**:
  - `src/app/PWAUpdateHandler.tsx:402-409`
  - `src/views/settings/SettingsView.tsx:146-176`
  - `src/app/App.tsx:34-48`
- **Evidence**: `PWAUpdateHandler.tsx` gán trực tiếp các hàm điều khiển lên `window` (`window.clearPWACache`, `window.checkPWAUpdate`, `window.triggerPWAInstall`), còn `SettingsView.tsx` đọc và gọi trực tiếp từ `window` kèm kiểm tra tồn tại ngầm. Kết hợp với việc `App.tsx` hoãn mount `PWAUpdateHandler` 5.5 giây, giao tiếp giữa 2 module phụ thuộc hoàn toàn vào thứ tự thời gian (temporal coupling).
- **Problem**: Phá vỡ nguyên tắc quản lý trạng thái tập trung qua Zustand của toàn ứng dụng, khó kiểm thử đơn vị và tạo ra race condition giữa giao diện Cài đặt và tiến trình đăng ký PWA.
- **Impact**: Nút kiểm tra cập nhật / cài đặt / xóa cache trên Settings có thể im lặng không hoạt động nếu người dùng thao tác sớm; khó mở rộng theo dõi trạng thái đồng bộ PWA trên nhiều view khác nhau.
- **Reproduction / Trigger Conditions**: Kiểm tra cách gắn kết tại `PWAUpdateHandler.tsx:402-409` và `SettingsView.tsx:146-176`.
- **Recommendation**: Tạo một `pwa.store.ts` (Zustand) hoặc `pwa.controller.ts` singleton được định kiểu chặt chẽ (`deferredPrompt`, `isInstallable`, `updateAvailable`, `checkUpdate()`, `triggerInstall()`, `clearCache()`). Gắn listener `beforeinstallprompt` ngay tại entrypoint và cho cả `PWAUpdateHandler` lẫn `SettingsView` tiêu thụ chung controller/store này.
- **Confidence**: `Confirmed`

---

#### [ARCH-02] Phân mảnh lớp lưu trữ (Storage Abstraction Fragmentation) gây lệch khóa và không đồng nhất vòng đời dữ liệu
- **Severity**: `MEDIUM`
- **Category**: Architecture & Scalability
- **Location**:
  - `src/core/config/constants.ts:30-46`
  - `src/core/stores/exam.store.ts:38`
  - `src/core/stores/ui.store.ts:54-85`
  - `src/core/stores/schedule.store.ts:107-125, 205, 396-401`
  - `src/core/stores/analytics.store.ts:33, 55-68`
  - `src/core/backup/backup.service.ts:107-150, 310-370`
- **Evidence**: Toàn dự án hiện tồn tại **4 cơ chế lưu trữ rời rạc** tự quản lý khóa riêng:
  1. `schedule.store.ts` & `ui.store.ts`: tự gọi `localStorage.getItem/setItem` thủ công (nhiều chỗ không có `try/catch` chống `QuotaExceededError`).
  2. `exam.store.ts`: dùng middleware Zustand `persist` với tên khóa hardcode `'tdytime_exam_v1'` không liên kết `STORAGE_KEYS`.
  3. `history.service.ts`: dùng wrapper `idb.ts` (IndexedDB).
  4. `backup.service.ts`: truy cập trực tiếp vào raw `localStorage` của các module khác bằng các khóa cũ (`legacyTheme`, `legacySessionNotes`).
- **Problem**: Thiếu một lớp Storage Registry / Repository tập trung làm nguồn sự thật duy nhất (Single Source of Truth) về schema, phiên bản migration, sao lưu và xóa sạch dữ liệu.
- **Impact**: Chính là **nguyên nhân gốc rễ** sinh ra hàng loạt lỗi nghiêm trọng `BUG-02` (backup sai khóa theme, thiếu exam), `BUG-04` (lệch khóa `examStorage`, `resetAll` bỏ sót dữ liệu) và `BUG-10` (`analytics.store` không rehydrate). Mỗi khi thêm tính năng lưu trữ mới, các luồng Backup/Restore/Reset lại tiếp tục bị lệch.
- **Reproduction / Trigger Conditions**: Đối chiếu tất cả vị trí đọc/ghi `localStorage` và `indexedDB` giữa `constants.ts`, 4 stores và `backup.service.ts`.
- **Recommendation**: Xây dựng một `storage.service.ts` an toàn (bọc `try/catch`, quản lý quota, khai báo registry tập trung tất cả khóa dữ liệu đang hoạt động) và quy chuẩn mọi store phải đăng ký adapter `exportState / importState / resetState` để `BackupService` và `resetAll()` tự động bao phủ 100% dữ liệu.
- **Confidence**: `Confirmed`

---

#### [ARCH-03] Phân kỳ cấu hình hạ tầng triển khai đa nền tảng (Vercel vs Cloudflare Workers)
- **Severity**: `MEDIUM`
- **Category**: Architecture & Scalability
- **Location**:
  - `vercel.json`
  - `wrangler.jsonc`
- **Evidence**: Dự án đồng thời duy trì cấu hình triển khai cho Vercel (`vercel.json` có rewrites, CSP, security headers, cache headers) và Cloudflare Workers Static Assets (`wrangler.jsonc` chỉ có `not_found_handling: "single-page-application"`, hoàn toàn thiếu headers). Ngoài ra CSP trong `vercel.json` chỉ cho phép endpoint telemetry của Vercel (`va.vercel-scripts.com`, `vitals.vercel-insights.com`).
- **Problem**: Chính sách bảo mật và caching bị gắn chặt riêng vào cấu hình của một nhà cung cấp hosting (`vercel.json`) trong khi tên miền production (`time.tdy.io.vn`) lại có cấu hình Cloudflare đi kèm.
- **Impact**: Tạo ra độ lệch hành vi nghiêm trọng giữa môi trường preview/staging và production (mất hoàn toàn security headers và immutable cache trên Cloudflare).
- **Reproduction / Trigger Conditions**: So sánh trực tiếp `vercel.json` và `wrangler.jsonc` (không tồn tại `public/_headers`).
- **Recommendation**: Định nghĩa chuẩn hóa cấu hình headers đồng bộ cho cả hai đích triển khai (bổ sung `public/_headers` cho Cloudflare và sửa thứ tự rule trong `vercel.json`), kèm một bước kiểm tra tự động trong CI (`scripts/` hoặc `pwa-audit.test.ts`) xác minh tính đồng nhất của CSP và `Cache-Control` trên mọi cấu hình deploy.
- **Confidence**: `Confirmed`

---

#### [ARCH-04] Vượt rào quy chuẩn chống barrel import `@/core/stores` tại nhiều View & Component lõi
- **Severity**: `LOW`
- **Category**: Architecture & Scalability
- **Location**:
  - `src/ui/primitives/Toast.tsx:3`
  - `src/views/exam/ExamView.tsx`
  - `src/views/semester/SemesterView.tsx`
  - `src/views/settings/SettingsView.tsx`
  - `src/views/statistics/StatisticsView.tsx`
  - `src/views/today/SessionList.tsx`, `src/views/today/NextTeachingSection.tsx`
  - `src/views/weekly/WeekNavigation.tsx`
- **Evidence**: Mặc dù kiến trúc dự án (`ARCHITECTURE.md` và `scripts/check-design-system.mjs`) nhấn mạnh tránh barrel import nhằm bảo vệ tree-shaking và tách chunk theo route, ít nhất 8 component/view (bao gồm cả `Toast.tsx` nằm trong `AppLayout` critical path) vẫn import từ barrel `@/core/stores`.
- **Problem**: Quy tắc kiểm soát kiến trúc hiện tại chưa bao phủ đầy đủ đường dẫn `@/core/stores` trên toàn bộ `src/`.
- **Impact**: Làm giảm ranh giới tách module giữa các feature (`exam` kéo nhầm `schedule`/`analytics` qua barrel) và dễ phát sinh phụ thuộc vòng tròn về sau khi codebase mở rộng.
- **Reproduction / Trigger Conditions**: Chạy `grep -rn "from '@/core/stores'" src/`.
- **Recommendation**: Chuyển toàn bộ các import trên sang đường dẫn cụ thể (`@/core/stores/ui.store`, `@/core/stores/schedule.store`, `@/core/stores/exam.store`) và thêm quy tắc ESLint `no-restricted-imports` hoặc cập nhật `scripts/check-design-system.mjs` để ngăn chặn barrel import `@/core/stores`.
- **Confidence**: `Confirmed`

---

## 5. Cross-Cutting Risks

1. **Rủi ro mất/lệch toàn vẹn dữ liệu xuyên suốt vòng đời Lưu trữ → Sao lưu → Khôi phục → Xóa trắng (`ARCH-02` + `BUG-01` + `BUG-02` + `BUG-04` + `SEC-02`)**:
   Vì các store (`schedule`, `exam`, `ui`, `analytics`) và `backup.service` không dùng chung một Storage Registry có kiểm tra schema và xử lý lỗi nhất quán, dữ liệu của người dùng đang bị "đứt gãy" ở mọi điểm chuyển tiếp: xuất backup thiếu lịch thi và sai theme → khôi phục không áp dụng được theme, không rollback được khi IDB lỗi, lại nuốt sạch thông báo lỗi trên UI → bấm xóa toàn bộ dữ liệu thì lịch thi và viết tắt vẫn còn sót lại.
2. **Rủi ro lệch chuẩn bảo mật & hiệu năng giữa Build/Test và Production Deploy (`SEC-01` + `PERF-01` + `ARCH-03` + `DEBT-02`)**:
   Hệ thống CI (`ci.yml`, `audit.yml`) chạy Lighthouse trên static preview nội bộ và test bảo mật CSP chỉ đọc `vercel.json` cục bộ (`pwa-audit.test.ts`), nên **không phát hiện ra** việc `vercel.json` tự ghi đè mất `Cache-Control: immutable` khi triển khai thật và bản Cloudflare hoàn toàn trống security headers. Đồng thời các bài test release-validation đang mock rời rạc khiến CI xanh dù tính năng lõi hỏng.
3. **Rủi ro nhất quán thời gian thực trên toàn bộ giao diện lịch (`BUG-07` + `BUG-08` + `BUG-09` + `PERF-03`)**:
   Ba góc nhìn thời gian khác nhau đang cùng tồn tại: `useTodayData` (event-based timer + trộn `setUTCHours` + bỏ qua `isMockEnabled`), `TodayHeader` (`useMemo` đóng băng `Date.now()`), và `ExamView` (polling 10 giây + `getExamStatus` coi `NaN` là `ongoing`). Sự thiếu một "Clock / Time Engine" thống nhất khiến trải nghiệm chuyển giao trạng thái giữa các màn hình thiếu nhất quán.

---

## 6. Recommended Remediation Roadmap

### Phase 0 — Khắc phục khẩn cấp trước khi phát hành Production (P0 / 1–2 ngày)
Mục tiêu: Xử lý dứt điểm toàn bộ **7 lỗi mức HIGH** ảnh hưởng đến bảo mật hạ tầng, toàn vẹn dữ liệu người dùng và hiệu năng cache.
1. **`PERF-01` & `SEC-01`**: Đảo thứ tự rule trong `vercel.json` để khôi phục `immutable` cache cho `/assets/*`, siết chặt CSP (xóa `'wasm-unsafe-eval'`, xóa hash mồ côi, thêm `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, `HSTS`, `Permissions-Policy`), và tạo `public/_headers` đồng bộ cho Cloudflare Workers.
2. **`BUG-01`**: Truyền `onError` từ `SettingsView` vào `BackupRestoreCard` (bắt buộc prop ở TypeScript).
3. **`BUG-02` & `BUG-04`**: Sửa khóa `STORAGE_KEYS.examStorage` đồng bộ với `exam.store.ts`; đưa `examData` & `language` vào Backup/Restore; sửa đọc/ghi đúng `colorTheme` + đồng bộ `useUIStore`/`useExamStore`; thêm `historyService.replaceAllStrict` để Atomic Rollback hoạt động thật; bổ sung dọn sạch toàn bộ khóa và store trong `resetAll()`.
4. **`BUG-03`**: Chuyển `handleFileUpload` thành `async` trả về `Promise<boolean>`, bọc `try/catch/finally` đầy đủ trong `processLoadedData`, chỉ chuyển hướng `/today` khi thành công, và di chuyển `<Toast />` lên root để hiển thị trên `WelcomeView`.
5. **`SEC-02`**: Bổ sung schema validation chặt chẽ, prototype pollution guard (`__proto__`, `constructor`, `prototype`) cho JSON upload/backup, và giới hạn kích thước đầu vào cho Paste modal.

### Phase 1 — Sửa lỗi nghiệp vụ lõi & Độ tin cậy (P1 / 3–5 ngày)
Mục tiêu: Khắc phục các lỗi MEDIUM ảnh hưởng trực tiếp tới người dùng cuối.
1. **`BUG-05` & `BUG-06`**: Đưa `id="week-card-N"` ra ngoài `LazyRender` trên `SemesterView`; không ẩn `<WeekNavigation />` khi `WeeklyView` rơi vào tuần trống giữa kỳ.
2. **`BUG-07` & `BUG-08` & `BUG-09`**: Sửa `setUTCHours` → `setHours`; bổ sung Tiết 10; sửa `isMainTeacher` và lọc `nextTeaching`; truyền `nowTs` cho `TodayHeader`; chặn chia cho 0 (`NaN%`) & tránh mutate trong `analyzer.ts`; sửa trùng ID & `NaN` status trong `exam.parser.ts`.
3. **`BUG-13`**: Xóa khóa JSON trùng `"cancel"` dòng 56 trong `vi.json`/`en.json`, sửa `loadLanguage` vào `useEffect`, bọc `try/catch` trong `index.html`, thêm fallback UUID và sửa bù làm tròn `-0.1%` ở `TeachingStructureCard`.
4. **`BUG-10` & `BUG-12` & `ARCH-01`**: Khôi phục rehydrate + debounce + mutex cho `analytics.store` (`PERF-02`); tách `pwa.controller`/`pwa.store` thay biến `window` toàn cục và bắt `beforeinstallprompt` ngay khi khởi động; sửa `idb.ts` dùng kết nối singleton + `transaction.oncomplete`.

### Phase 2 — Tối ưu hiệu năng, Bảo mật CI & Kiểm thử thật (P2 / 1 tuần)
1. **`SEC-03` & `ARCH-03`**: Xóa fallback `|| npm install`, thêm `permissions: contents: read`, pin SHA cho `treosh/lighthouse-ci-action`, và thêm test CI xác minh đồng nhất headers giữa `vercel.json` và `public/_headers`.
2. **`PERF-03` & `PERF-04`**: Chuyển `ExamView` sang `useMemo` $O(N)$ + event-based timer; tách `about.changelog` khỏi `vi.json`/`en.json` sang lazy JSON chunk.
3. **`DEBT-02`**: Viết lại `full-backup-restore.test.ts` (không mock giả ở tầng `historyService.save`) và `multi-tab-sw-update.test.ts` để test mã production thật.

### Phase 3 — Tinh gọn kiến trúc & Dọn nợ kỹ thuật (P3 / Liên tục)
1. **`ARCH-02` & `ARCH-04`**: Xây dựng Storage Registry thống nhất; loại bỏ toàn bộ barrel import `@/core/stores` và bật kiểm tra tự động trong CI.
2. **`DEBT-01`, `DEBT-03`, `DEBT-04`, `SEC-04`, `BUG-11`**: Dọn dẹp dead code/dead i18n keys từ các tính năng đã archive, i18n hóa toàn bộ chuỗi hardcode, xóa `bun.lock` thừa, đồng bộ phiên bản Node LTS và cập nhật `ARCHITECTURE.md` / `docs/pwa-lifecycle.md`.

---

## 7. TOP 5 PRIORITIES

1. **Khôi phục tính toàn vẹn Backup/Restore, Atomic Rollback và Reset dữ liệu (`BUG-01`, `BUG-02`, `BUG-04`)** — Trực tiếp ngăn mất dữ liệu lịch coi thi/lịch sử, khắc phục lỗi nuốt thông báo trên UI và đảm bảo xóa sạch dữ liệu nhạy cảm khi Reset App.
2. **Sửa lỗi cấu hình Vercel Cache & Bổ sung Security Headers cho Cloudflare (`PERF-01`, `SEC-01`)** — Chỉ cần chỉnh sửa cấu hình ngắn gọn nhưng đem lại tác động tức thì lên cả bảo mật production (CSP/HSTS/Clickjacking) lẫn tốc độ tải lại cho 100% người dùng.
3. **Ổn định luồng Upload & Nhập liệu JSON an toàn (`BUG-03`, `SEC-02`)** — Chặn crash `weeks: []`, chặn kẹt `isProcessing`, không che lỗi parse bằng redirect sớm, hiển thị `<Toast />` trên `WelcomeView` và thêm schema validation + chặn Prototype Pollution.
4. **Khắc phục các lỗi nghiệp vụ thời gian & trải nghiệm cốt lõi (`BUG-05`, `BUG-06`, `BUG-07`, `BUG-09`, `BUG-13`)** — Sửa dead-end trên `WeeklyView`, nút "Hiện tại" trên `SemesterView`, thiếu Tiết 10, lệch 7 giờ cuối học kỳ, `NaN%` thống kê và lỗi ghi đè nút `"Hủy"` → `"Quay lại"`.
5. **Thay thế bộ test giả bằng Integration Test thật & Chuẩn hóa Storage/PWA Controller (`DEBT-02`, `ARCH-01`, `ARCH-02`, `BUG-12`)** — Ngăn lỗi tái diễn trong tương lai bằng kiểm thử thực chất và loại bỏ ghép nối qua biến `window` / khóa lưu trữ rời rạc.

---

## 8. Audit Limitations

Để đảm bảo tính minh bạch tuyệt đối của báo cáo kiểm toán:
1. **Không thực thi runtime/build trong chế độ Read-Only**: Do quy tắc bắt buộc không làm thay đổi trạng thái hệ thống hoặc ghi tệp mới (lệnh `npm run build` kích hoạt `tdyTimePwaPlugin` ghi đè `public/version.json` và `public/sw.js`), báo cáo không thực hiện chạy lại bộ test Vitest, ESLint, `tsc`, hay kiểm thử trình duyệt động (Playwright/Lighthouse runtime). Mọi kết luận đều dựa trên phân tích tĩnh mã nguồn thực tế, đối chiếu luồng thực thi xuyên module và kiểm chứng đọc-chỉ (`node -e` tính SHA-256 CSP, kiểm tra đồ thị import vòng, đo dung lượng JSON, và `npm audit --json`).
2. **Không kiểm tra hạ tầng Cloud trực tiếp**: Không có quyền truy cập vào dashboard Vercel, Cloudflare Workers/DNS, hoặc cài đặt bảo mật repository GitHub thực tế (ví dụ HTTP headers có thể đang được gắn bổ sung qua Cloudflare Transform Rules ở tầng edge ngoài repository — cần đội ngũ vận hành xác nhận nếu có).
3. **Tệp nhị phân & tài liệu phụ**: Các tệp ảnh PNG/SVG, phông chữ TTF lưu trữ và các tệp changelog/design-system tĩnh trong `docs/` không được kiểm tra từng byte; kết quả kiểm tra lỗ hổng phụ thuộc dựa trên cơ sở dữ liệu `npm audit` tại thời điểm chạy (ghi nhận 0 lỗ hổng đã biết).

---

## 9. Final Assessment

### Đánh giá sẵn sàng Production (Production Readiness Rating): **FAIL — NEEDS REMEDIATION BEFORE PRODUCTION**

*(Không đạt tiêu chuẩn phát hành trực tiếp do còn tồn tại **7 phát hiện mức HIGH**)*

Mặc dù **TdyTime** có nền tảng kiến trúc Frontend gọn nhẹ, tư duy tối ưu hiệu năng khởi động rõ nét và không tồn tại lỗ hổng nghiêm trọng mức CRITICAL hay lỗ hổng thư viện bên thứ ba (`0 vulnerabilities` từ `npm audit`), hệ thống **chưa đủ điều kiện phát hành production nguyên trạng** cho đến khi khắc phục xong nhóm lỗi mức **HIGH** tại **Phase 0**:
- Dữ liệu người dùng chưa được bảo vệ trọn vẹn qua chu kỳ Upload → Backup → Restore → Reset (`BUG-01`, `BUG-02`, `BUG-03`, `BUG-04`).
- Dữ liệu JSON đầu vào chưa có lớp xác thực schema và phòng thủ Prototype Pollution (`SEC-02`).
- Cấu hình triển khai thực tế đang làm mất hoàn toàn Security Headers trên Cloudflare (`SEC-01`) và phá vỡ cơ chế Immutable Caching trên Vercel (`PERF-01`).

Sau khi hoàn tất các hạng mục **Phase 0** (ước tính 1–2 ngày công) và xác minh lại bằng integration test thật, hệ thống có thể đạt ngưỡng **PASS (Sẵn sàng Production)** với nền tảng kiến trúc vững chắc để tiếp tục xử lý Phase 1–3.

---

## 10. AUDIT REVIEW & REVALIDATION

> **Mục đích**: Chốt baseline kiểm toán sau phản biện kỹ thuật (Peer Review & Codebase Revalidation đối chiếu trực tiếp mã nguồn `main` tại ngày 01/12/2026). Toàn bộ Phần 1–9 ở trên được **giữ nguyên để bảo toàn lịch sử kiểm toán**; mọi quyết định triển khai và nghiệm thu tiếp theo áp dụng theo baseline đã hiệu chỉnh tại Phần 10 này.

### 10.1. So sánh Kết luận: Audit Ban Đầu vs. Sau Revalidation

| Tiêu chí | Kết luận Audit Ban Đầu (Phần 1–9) | Kết luận Sau Revalidation (Baseline chính thức) |
| :--- | :--- | :--- |
| **Tổng số phát hiện** | 30 findings gốc | **35 findings** (30 gốc đã hiệu chỉnh + 5 bổ sung `ADD-01`..`ADD-05`) |
| **Phân bố Severity** | 0 Critical / 7 High / 18 Medium / 5 Low | **0 Critical / 5 High / 24 Medium / 6 Low** |
| **Phân bố Trạng thái xác minh** | Chưa tách trạng thái kiểm chứng runtime/deploy | **17 `Confirmed`**, **9 `Revised / Downgraded`**, **9 `Needs Verification`**, **0 `Rejected` toàn phần** *(5 tiểu luận điểm bị bác bỏ/đính chính một phần)* |
| **Nhóm chặn phát hành (Release Blockers)** | 7 HIGH trải rộng trên Data, Security Headers, JSON & Vercel Cache | Tập trung hoàn toàn vào **P0 — Data Integrity & Core Reliability**: 4 `Confirmed HIGH` (`BUG-02`, `BUG-03`, `BUG-04`, `ADD-01`) + 1 `Needs Verification HIGH` (`ADD-03`) cùng các mắt xích P0 đi kèm (`BUG-01`, `ADD-02`, `ADD-04`, `SEC-02`) |
| **Điều kiện đạt PASS (GO / NO-GO)** | Ước lượng thời gian (1–2 ngày công) | Tách rõ 2 cổng nghiệm thu (xem mục 10.6): **Release Gate P0 (7/7 PASS)** để mở khóa phát hành chức năng dữ liệu, và **Deployment Verification P2 (2/2 PASS)** để xác nhận trực tiếp trên môi trường triển khai |
| **Production Readiness** | **FAIL** (dựa trên 7 HIGH; điểm `6.4/10` mang tính định tính) | **NO-GO (BLOCKED BY RELEASE GATE P0)**: Chỉ chuyển sang **CONDITIONAL GO (Staging/Preview)** khi đạt **7/7 Release Gate P0 PASS**, và đạt **GO (Production Release)** khi hoàn tất cả **7/7 P0 PASS + 2/2 Deployment Verification P2 PASS** |

---

### 10.2. Bảng Tái Thẩm Định 30 Findings Ban Đầu

*(Quy ước trạng thái: **`Confirmed`** = xác nhận trực tiếp từ mã nguồn và luồng thực thi; **`Revised / Downgraded`** = giữ lõi vấn đề nhưng hiệu chỉnh phạm vi/thuật ngữ hoặc hạ severity; **`Needs Verification`** = có dấu hiệu rõ trong mã nguồn nhưng cần kiểm chứng runtime/deployment/quy ước nghiệp vụ trước khi chốt tác động thực tế; **`Rejected`** = bác bỏ.)*

| ID | Severity (Gốc → Mới) | Trạng thái | Evidence (Vị trí mã nguồn) | Impact tóm tắt | Remediation / Ghi chú hiệu chỉnh |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **SEC-01** | `HIGH` → **`MEDIUM`** | **Needs Verification** *(Downgraded)* | `wrangler.jsonc:1-13`, `vercel.json:20-34`, `index.html:34-82` | Thiếu header trong repository là có thật, nhưng **chưa xác minh response production** (Cloudflare có thể gắn header ở tầng edge; Vercel gửi HSTS mặc định). | Kiểm chứng bằng `curl -sSI` trên cả 2 deployment trước khi chốt mức độ rủi ro. Sửa lỗi code example `public/_headers` (xem mục 10.3). |
| **SEC-02** | `HIGH` → **`MEDIUM`** | **Revised / Downgraded** | `src/core/backup/backup.service.ts:197-303`, `src/core/stores/schedule.store.ts:232-239`, `src/views/welcome/WelcomeView.tsx:198-221` | Dữ liệu JSON sai cấu trúc (`weeks: []`, value sai kiểu) hoặc paste dung lượng lớn gây crash / persistent crash loop. **Chưa chứng minh được chuỗi khai thác Prototype Pollution.** | Đổi tên thành **`Untrusted JSON Deserialization & Missing Structural Validation`**. Bổ sung schema validation sâu toàn bộ cây dữ liệu và giới hạn kích thước Paste. |
| **SEC-03** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `.github/workflows/ci.yml:10-23`, `.github/workflows/audit.yml:10-26, 49` | `npm ci \|\| npm install` bỏ qua kiểm tra toàn vẹn lockfile; thiếu `permissions`; action bên thứ ba dùng tag mutable `@v12`. | Thay bằng `npm ci`, thêm `permissions: { contents: read }`, pin third-party GitHub Actions theo commit SHA 40 ký tự. |
| **SEC-04** | `LOW` → **`LOW`** | **Confirmed** | `.env.example:1-10`, `metadata.json:1-9`, `archive/future-features/csv-export/export-csv.ts:45-53` | Tồn dư cấu hình AI không dùng gây nhiễu vận hành; mã CSV lưu trữ chưa trung hòa công thức nếu khôi phục sau này. | Dọn khai báo AI thừa khi phù hợp; bắt buộc bổ sung phòng thủ CSV formula injection nếu tái kích hoạt `export-csv.ts`. |
| **BUG-01** | `HIGH` → **`MEDIUM`** | **Revised / Downgraded** | `src/views/settings/SettingsView.tsx:362`, `src/views/settings/BackupRestoreCard.tsx:11-14, 52-107` | Đánh giá độc lập là lỗi mất phản hồi UI khi backup/restore lỗi; **trở nên nghiêm trọng khi kết hợp với `BUG-02`** khiến người dùng không biết thao tác thất bại. | Giữ trong phạm vi triển khai **P0** cùng luồng Backup/Restore: bắt buộc truyền `onError` từ `SettingsView` vào `BackupRestoreCard`. |
| **BUG-02** | `HIGH` → **`HIGH`** | **Revised** | `src/core/backup/backup.service.ts:146-150, 306-426`, `src/core/schedule/history.service.ts:45-105`, `src/core/stores/ui.store.ts:54-85` | Xuất/nhập sai khóa Theme, bỏ sót Exam Data và Language; `historyService` nuốt lỗi IDB khiến cơ chế phục hồi khi lỗi bị vô hiệu. | Đổi thuật ngữ sang **`compensating rollback / rollback-on-failure`** (không cam kết ACID Atomic Restore giữa `localStorage` và IDB). **Phải sửa tầng `idb.ts` trước** khi tạo strict methods. |
| **BUG-03** | `HIGH` → **`HIGH`** | **Confirmed** | `src/core/stores/schedule.store.ts:168-254`, `src/views/welcome/WelcomeView.tsx:217-220, 228, 247`, `src/app/layout/AppLayout.tsx:228` | Không `await` `processLoadedData`, thiếu `try/catch/finally` gây kẹt `isProcessing: true`, redirect về `/today` che lỗi parse khi đã có lịch cũ, `<Toast />` vô hình trên `/`. | Chuyển `handleFileUpload` thành `async` trả về `Promise<boolean>`, đảm bảo reset `isProcessing` trong `finally`, chỉ redirect khi thành công và đặt `<Toast />` ở root. |
| **BUG-04** | `HIGH` → **`HIGH`** | **Confirmed** | `src/core/stores/exam.store.ts:38`, `src/core/config/constants.ts:36`, `src/i18n/config.ts:221`, `src/core/stores/schedule.store.ts:396-419` | Lệch khóa lưu lịch thi (`tdytime_exam_v1` vs `exam-storage`); `resetAll()` bỏ sót Exam, Analytics, global abbreviations, `lastBackupDate`, legacy notes. | Đồng nhất khóa qua registry kèm bảo toàn dữ liệu hiện có (không đổi key làm mất dữ liệu người dùng); xóa đầy đủ toàn bộ store & key đã đăng ký trong `resetAll()`. |
| **BUG-05** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/views/semester/SemesterView.tsx:74-82, 116-122, 269-280`, `src/ui/LazyRender.tsx` | `document.getElementById('week-card-N')` trả `null` cho tuần ngoài vùng observer của `LazyRender`, làm nút "Hiện tại" / `autoExpandWeek` đứng yên. | Đưa `id="week-card-${wIdx}"` ra wrapper ngoài `LazyRender` và hỗ trợ `forceRender={isExpanded}`. |
| **BUG-06** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/views/weekly/WeeklyView.tsx:42-44`, `src/core/stores/schedule.store.ts:440-455` | Early return chỉ render `<h1>` không có `<WeekNavigation />` khi rơi vào tuần trống giữa học kỳ (`currentWeekIndex === -1`). | Luôn giữ `<WeekNavigation />` khi `data.weeks.length > 0`, hiển thị `EmptyState` kèm điều hướng sang tuần gần nhất. |
| **BUG-07** | `MEDIUM` → **`MEDIUM`** | **Revised** | `src/views/today/useTodayData.ts:178-180`, `src/core/hooks/useScheduleFilter.ts:66-68`, `src/core/config/constants.ts:368-406`, `src/views/settings/PeriodStandardsCard.tsx:35-45`, `src/core/schedule/schedule.index.ts:116-155` | `setUTCHours` lệch ranh giới cuối kỳ 7 giờ tại UTC+7; **`PeriodStandardsCard.tsx` bỏ sót Tiết 5** (đã có trong `constants.ts`); sai lệch TZ ở `schedule.index.ts`. | **Đính chính**: `constants.ts` chỉ định nghĩa `1–5, 6–9, 11–13` (không có 14–15). Việc nhảy `9 → 11` (Tiết 10) cần **xác minh quy ước UMS**, không tự ý thêm. Lưu ý: thay `setUTCHours()` bằng `setHours()` chỉ phù hợp với **timezone trình duyệt**; nếu tiếp tục hỗ trợ timezone tùy chọn (`userTimezone`), cần thống nhất một **timezone contract** dùng chung. Render UI từ 1 nguồn cấu hình duy nhất. |
| **BUG-08** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/views/today/useTodayData.ts:27, 37, 77, 146, 155-159`, `src/core/hooks/useCalculatedTime.ts:25`, `src/views/today/TodayHeader.tsx:25-27` | Bỏ qua `isMockEnabled`; `nextTeaching`/`isWeekEmpty` không dùng `isMainTeacher`; `TodayHeader` đóng băng trạng thái lịch thi do `useMemo` thiếu mốc thời gian. | Chuẩn hóa điều kiện `isMockEnabled && mockState`, áp dụng `isMainTeacher` đồng nhất và truyền mốc thời gian từ clock dùng chung vào `TodayHeader`. |
| **BUG-09** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/core/schedule/analyzer.ts:53-88, 227, 249-259`, `src/core/exam/exam.parser.ts:18-26, 49-53, 84`, `src/core/schedule/schedule.index.ts:159`, `src/core/schedule/parser.ts:125-127` | Chia cho 0 (`NaN%`) và mutate trực tiếp input trong `analyzer.ts`; trùng ID khi coi thi nhiều ca cùng môn trong ngày; `NaN` timestamp trả về `'ongoing'`. | Guard `totalHours > 0`, bỏ mutation tại chỗ, sinh ID gồm `timeStr`/`room`/index và loại bỏ dòng có timestamp không hữu hạn (`!Number.isFinite`). |
| **BUG-10** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/core/stores/analytics.store.ts:114-121, 155-160, 193-215` | Không nạp lại `pendingQueue` từ `localStorage` khi khởi tạo (xóa mất queue offline sau reload); thiếu mutex `flushQueue`; dùng snapshot cũ sau `await`. | Rehydrate an toàn khi khởi tạo, bổ sung cờ chống gọi `flushQueue` song song và đọc state mới nhất trong `set((state) => ...)`. |
| **BUG-11** | `MEDIUM` → **`MEDIUM`** | **Revised** | `src/core/schedule/schedule.utils.ts:29-34, 132-154`, `src/core/hooks/useScheduleFilter.ts:29-36`, `src/views/settings/AbbreviationsCard.tsx:60-63`, `src/views/settings/CourseTypeCard.tsx:85` | `isMainTeacher` trả `true` khi tên rỗng; `FilterState.sessionTime` bị bỏ qua; phần Reset ở Settings gây hiểu nhầm UX/toast (`thresholdsReset` sai ngữ cảnh, `suggestAbbreviations` lưu thẳng store còn Reset chỉ sửa bản nháp). | Sửa guard rỗng trong `isMainTeacher` và xử lý/dọn `sessionTime`; **phân loại lại phần Settings Reset thành nhất quán UX, draft state và toast notification** (không tự đổi kiến trúc lưu nếu chưa chốt hành vi bản nháp). |
| **BUG-12** | `MEDIUM` → **`MEDIUM`** | **Revised** | `src/app/PWAUpdateHandler.tsx:53-81`, `src/app/App.tsx:34-48`, `src/core/utils/idb.ts:10-55`, `src/ui/primitives/Toast.tsx:12-24`, `src/views/semester/SemesterView.tsx:74,126,148,154`, `src/views/settings/SettingsView.tsx:139` | Rò rỉ timer khi unmount; `idb.ts` resolve ở `request.onsuccess` thay vì `transaction.oncomplete` và không quản lý kết nối; **delayed listener registration có nguy cơ bỏ lỡ sự kiện `beforeinstallprompt` sớm**. | **Hiệu chỉnh**: `App.tsx:39-41` mount theo `5500ms` **hoặc** tương tác `pointerdown`/`keydown` đầu tiên (không phải luôn đợi 5.5s). Sửa `idb.ts` ở **P0.1**; chuyển listener `beforeinstallprompt` ra cấp khởi động ở P1/P2. |
| **BUG-13** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/i18n/locales/{vi,en}.json:21, 56`, `src/app/router.tsx:72`, `index.html:77`, `src/core/schedule/history.service.ts:50`, `src/views/statistics/cards/TeachingStructureCard.tsx:48-51` | Khóa trùng `"cancel"` ghi đè `"Hủy"` → `"Quay lại"`; gọi `loadLanguage` trong render; thiếu `try/catch` `localStorage` ở `index.html:77`; thiếu fallback UUID; làm tròn `-0.1%` khi không có tiết tối. | Đổi khóa dòng 56 thành `"back"`, đưa `loadLanguage` vào `useEffect`, gộp `try/catch` trong `index.html`, thêm fallback UUID và chỉ bù phần trăm cho ca có tiết. |
| **PERF-01** | `HIGH` → **`MEDIUM`** | **Needs Verification** *(Downgraded)* | `vercel.json:6-41` | Hai rule `/assets/:path*` và `/(.*)` cùng khai báo `Cache-Control` gây chồng lấn đáng nghi ngờ, nhưng **chưa xác minh response header thực tế** từ Vercel edge. | Chạy `curl -sSI` kiểm chứng trên deployment Vercel; tách sạch để `/(.*)` chỉ giữ security headers còn `/assets/:path*` giữ `Cache-Control: immutable`. |
| **PERF-02** | `MEDIUM` → **`MEDIUM`** | **Needs Verification** | `src/core/stores/analytics.store.ts:55-68, 155-160` | Ghi đồng bộ `localStorage.setItem(JSON.stringify(...))` trên mỗi sự kiện có nguy cơ ảnh hưởng TBT, cần đo đạc runtime thực tế. | Profile Main Thread thực tế trước khi tối ưu; debounce ghi storage qua `requestIdleCallback` / `pagehide` ở P3. |
| **PERF-03** | `MEDIUM` → **`MEDIUM`** | **Needs Verification** | `src/views/exam/ExamView.tsx:175, 191-196, 212-257` | Re-render chu kỳ 10s với gom nhóm `O(N×D)` chưa memo hóa; mức ảnh hưởng thực tế phụ thuộc số lượng ca thi và cần đo trước khi tối ưu. | Đo hiệu năng thực tế trên tập dữ liệu điển hình (P3); memo hóa bằng `Map` và cân nhắc event-based timer. |
| **PERF-04** | `MEDIUM` → **`LOW`** | **Needs Verification** *(Downgraded)* | `src/i18n/locales/vi.json` (60.4 KB raw), `en.json` (52.6 KB raw) | Changelog chiếm ~43% dung lượng raw JSON, nhưng **chưa đo kích thước gzip thực tế** và tác động tải mạng thực. | Đo kích thước gzip trước khi quyết định tách lazy chunk `about.changelog` (P3). |
| **PERF-05** | `LOW` → **`LOW`** | **Needs Verification** | `src/ui/primitives/Toast.tsx:3`, `src/app/layout/AppLayout.tsx:12`, `src/views/today/useTodayData.ts:60-63, 125` | `Toast.tsx` import barrel `@/core/stores`; mức ảnh hưởng lên chunk khởi động cần xác nhận qua bundle stats. | Kiểm chứng bằng Vite build stats ở P3 trước khi tái cấu trúc; ưu tiên sửa import trực tiếp `@/core/stores/ui.store`. |
| **DEBT-01** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/core/stores/schedule.store.ts:44,67,72,75,78`, `src/core/config/constants.ts:102-112,339-343`, `src/core/constants.ts`, `src/ui/ui.types.ts:7`, `src/i18n/locales/{vi,en}.json` | Tích tụ mã chết, trường store thừa và khóa i18n mồ côi từ tính năng đã chuyển vào `archive/`. | Dọn dẹp có kiểm soát ở P3 sau khi hoàn tất P0–P2 và đảm bảo không ảnh hưởng migration dữ liệu cũ. |
| **DEBT-02** | `MEDIUM` → **`MEDIUM`** | **Revised** | `tests/release-validation/full-backup-restore.test.ts:92,211,223`, `tests/release-validation/multi-tab-sw-update.test.ts:14,20,27-58`, `docs/pwa-lifecycle.md`, `ARCHITECTURE.md` | Test rollback mock `historyService.save` bỏ qua logic nuốt lỗi thật; tài liệu kiến trúc lỗi thời. **Đính chính**: `multi-tab-sw-update.test.ts` có import `useExamStore` (chỉ dùng dọn `beforeEach`), nhưng **không kiểm thử thực chất Service Worker lifecycle đa tab** (`PWAUpdateHandler.tsx` / `public/sw.js`). | Viết lại integration test thật ở tầng `idb.ts` cho backup/restore/rollback (P0.6) và test thực sự cho PWA/SW lifecycle (P2); đồng bộ tài liệu (P3). |
| **DEBT-03** | `LOW` → **`LOW`** | **Confirmed** | `src/views/shared/WeekCardLayout.tsx:41`, `src/views/statistics/StatisticsView.tsx:71,154`, `src/views/settings/BackupRestoreCard.tsx:68`, `src/views/settings/CourseTypeCard.tsx:145,156`, `src/app/layout/AppLayout.tsx:149,153,202`, `src/views/exam/ExamView.tsx:67,71` | Chuỗi UI và định dạng `'vi-VN'` bị hardcode gây lẫn ngôn ngữ trên giao diện Anh/Việt. | Chuyển toàn bộ chuỗi và locale formatting sang i18n nhất quán (P3). |
| **DEBT-04** | `LOW` → **`LOW`** | **Revised** | `package-lock.json`, `bun.lock`, `package.json:6-9`, `.github/workflows/ci.yml` | **Bác bỏ nhận định Node.js 26 bất nhất** (Node 26 là Active LTS từ 28/10/2026 và khớp `>=22.0.0`). Vấn đề thực sự là **hai lockfile (`package-lock.json`, `bun.lock`) và khai báo `engines.pnpm` chưa thống nhất với workflow `npm`**. | Chốt 1 package manager chính thức, khai báo `packageManager` trong `package.json` và đồng bộ lockfile + CI theo lựa chọn đó (không tự ý xóa `bun.lock` trước khi chốt quy ước). |
| **ARCH-01** | `MEDIUM` → **`MEDIUM`** | **Confirmed** | `src/app/PWAUpdateHandler.tsx:402-409`, `src/views/settings/SettingsView.tsx:146-176`, `src/app/App.tsx:34-48` | Giao tiếp qua biến toàn cục không định kiểu trên `window` kèm phụ thuộc thứ tự thời gian mount. | Chuyển sang controller/store PWA có định kiểu rõ ràng và gắn listener sớm (P2/P3). |
| **ARCH-02** | `MEDIUM` → **`MEDIUM`** | **Revised** | `src/core/config/constants.ts:30-46`, `src/core/stores/{exam,ui,schedule,analytics}.store.ts`, `src/core/backup/backup.service.ts` | Phân mảnh lưu trữ là nguyên nhân gốc rễ của nhóm lỗi `BUG-02`, `BUG-04`, `BUG-10`. | **Tránh over-engineering**: chỉ dùng cấu trúc tối giản `src/core/storage/{storage.keys,storage.types,storage.migrations,storage.registry}.ts` với `exportState/importState/resetState` trên từng store; không xây generic storage framework cồng kềnh. |
| **ARCH-03** | `MEDIUM` → **`MEDIUM`** | **Needs Verification** | `vercel.json`, `wrangler.jsonc` | Cấu hình header/caching giữa Vercel và Cloudflare phân kỳ trong repository; cần đối chiếu thêm cấu hình thực tế trên dashboard hạ tầng. | Kiểm chứng response cả 2 nền tảng rồi đồng bộ hóa cấu hình và bổ sung smoke test deployment (P2). |
| **ARCH-04** | `LOW` → **`LOW`** | **Needs Verification** | `src/ui/primitives/Toast.tsx:3` và 7 view import `@/core/stores` | Vi phạm quy ước tránh barrel import trong mã nguồn; cần xác minh ảnh hưởng thực lên bundle trước khi ưu tiên dọn rộng. | Đo bằng Vite build stats rồi chuẩn hóa dần + thêm rule ESLint nếu có tác động bundle đáng kể (P3). |

---

### 10.3. Chi Tiết Hiệu Chỉnh Kỹ Thuật Quan Trọng

1. **Đính chính Code Example `public/_headers` & Phân định phạm vi Header (`SEC-01`)**:
   - Ví dụ tại mục `SEC-01` gốc đặt `Cache-Control` trên cả `/*` và `/assets/*` (trên Cloudflare Workers Static Assets, nhiều rule khớp cùng header có thể nối giá trị bằng dấu phẩy gây xung đột `max-age`) và gắn sẵn `Strict-Transport-Security: ...; includeSubDomains` dù chưa xác minh phạm vi HTTPS trên toàn bộ subdomain.
   - Cần **phân biệt rõ nguồn cung cấp header**:
     - *Header khai báo tại repository (`public/_headers`, `vercel.json`)*: `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, và `Cache-Control` riêng cho `/assets/*`.
     - *Header có thể do tầng Edge/nền tảng cung cấp*: `Strict-Transport-Security` (Vercel gửi mặc định; Cloudflare cấu hình qua SSL/TLS Edge hoặc khai báo bổ sung nếu cần). Nếu cấu hình HSTS thủ công, **không áp dụng `includeSubDomains` hoặc `preload`** khi chưa xác minh đầy đủ phạm vi HTTPS trên mọi subdomain.
   - Cấu hình `public/_headers` chuẩn hóa (khớp đồng bộ với Scenario 9 tại mục 10.6):
   ```text
   /*
     Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-yflXydKkaYwhCLZBCHxBc0S3IaVycjv35HZaZryNUIE=' https://va.vercel-scripts.com; connect-src 'self' data: blob: https://vitals.vercel-insights.com https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self';
     X-Content-Type-Options: nosniff
     X-Frame-Options: DENY
     Referrer-Policy: strict-origin-when-cross-origin
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()

   /assets/*
     Cache-Control: public, max-age=31536000, immutable
   ```
   *(Tương tự với `vercel.json` ở `PERF-01`: không khai báo trùng `Cache-Control` trên 2 rule chồng lấn, và luôn xác minh cả header từ repository lẫn header tầng Edge bằng `curl -sSI` trên deployment thực tế.)*
2. **Đính chính `BUG-02` & `idb.ts`**: Chỉ tạo `historyService.replaceAllStrict()` gọi lại `idb.set()` hiện tại là **chưa đủ**, vì `idb.ts:40` đang resolve ở `request.onsuccess` (trước khi transaction commit xong xuống đĩa). Phải sửa `idb.ts` (`transaction.oncomplete` / `onerror` / `onabort`) làm bước đầu tiên (**P0.1**), và gọi đúng bản chất cơ chế khôi phục là **compensating rollback / rollback-on-failure** thay vì cam kết ACID Atomic Restore xuyên `localStorage` + IndexedDB.
3. **5 tiểu luận điểm bị bác bỏ / đính chính một phần** *(không có finding bị bác bỏ toàn phần)*:
   - `SEC-02`: Chưa chứng minh được Prototype Pollution ở mức `HIGH`.
   - `SEC-01`: Không thể kết luận thiếu HSTS trên Vercel chỉ từ `vercel.json`, và ví dụ `public/_headers` cũ bị xung đột `Cache-Control`.
   - `BUG-07`: `constants.ts` không định nghĩa Tiết 14–15; việc không có Tiết 10 chưa đủ căn cứ kết luận là lỗi nếu chưa đối chiếu quy ước UMS.
   - `DEBT-04`: Node.js 26 là Active LTS hợp lệ tại 12/2026 (không mâu thuẫn `>=22.0.0`); không gọi là "bất nhất 3 package manager" vì `engines.pnpm` chỉ là khai báo điều kiện phiên bản, không chứng minh dự án đang chạy `pnpm`.
   - `DEBT-02`: `multi-tab-sw-update.test.ts` có import `useExamStore` (không phải "không có import nào từ `src/`"), dù không kiểm thử lifecycle SW thực.

---

### 10.4. Bổ Sung 5 Phát Hiện Mới Từ Quá Trình Revalidation

#### [ADD-01] `historyService.getAll()` nuốt lỗi IndexedDB khiến `exportFullBackup()` xuất bản sao lưu trống lịch sử mà vẫn báo thành công
- **Severity**: `HIGH` *(P0 — Data Integrity)*
- **Trạng thái**: `Confirmed`
- **Evidence**: `src/core/schedule/history.service.ts:78-85` bắt mọi ngoại lệ trong `getAll()` và trả về `[]`; trong khi `src/core/backup/backup.service.ts:116-122` bọc `await historyService.getAll()` trong `try/catch` với kỳ vọng ném `'backup.errors.historyReadFailed'`.
- **Impact**: Khi IndexedDB gặp lỗi đọc (hỏng DB, bị chặn quyền, lỗi kết nối), `exportFullBackup()` không bao giờ phát hiện lỗi mà âm thầm tạo tệp backup với `history: []` và thông báo sao lưu thành công — tạo bản sao lưu thiếu dữ liệu nghiêm trọng.
- **Remediation**: Bổ sung `historyService.getAllStrict()` ném lỗi nguyên bản để dùng trong `exportFullBackup()` và bước chụp rollback snapshot của `restoreFromBackup()`, phân biệt rõ lỗi đọc IndexedDB với trường hợp lịch sử thực sự rỗng.

#### [ADD-02] `triggerDownload()` nuốt lỗi khởi tạo tải xuống, `lastBackupDate` ghi quá sớm và thông báo thành công thiếu chính xác về ngữ nghĩa
- **Severity**: `MEDIUM` *(thuộc luồng P0 — Data Integrity)*
- **Trạng thái**: `Confirmed`
- **Evidence**: `src/core/backup/backup.service.ts:68-85, 180-193` và `src/views/settings/BackupRestoreCard.tsx:49-55`.
  - Dòng `180-184`: `exportFullBackup()` ghi `localStorage.setItem(LAST_BACKUP_STORAGE_KEY, exportedAt)` **trước** cả bước tạo `Blob` (`188-190`) và bước gọi `this.triggerDownload(jsonBlob, filename)` (`191`).
  - Dòng `188-190`: `new Blob([JSON.stringify(backupFile, null, 2)], ...)` nằm ngoài `triggerDownload()` — nếu tạo Blob/serialize ném lỗi, `exportFullBackup()` sẽ reject và đi vào nhánh `catch` của `handleExport()` (**không gọi `onSuccess`**), tuy nhiên `lastBackupDate` đã bị ghi sai trước đó.
  - Dòng `68-85`: `triggerDownload()` trả về `void`, return sớm không báo lỗi nếu thiếu `window`/`document`/`URL.createObjectURL`, và nuốt mọi ngoại lệ trong `try { ... } catch {}` khi tạo Object URL, tạo thẻ `<a>` hoặc gọi `anchor.click()`. Khi nhánh này thất bại, `exportFullBackup()` vẫn trả về bình thường và `handleExport()` vẫn gọi `onSuccess(...)`.
- **Impact**: (1) Nếu tạo Blob thất bại, `lastBackupDate` vẫn bị cập nhật sai trạng thái sao lưu gần nhất. (2) Nếu tạo Object URL / thao tác anchor / khởi tạo download thất bại trong `triggerDownload()`, ứng dụng vừa ghi `lastBackupDate` sai vừa báo `onSuccess` giả. Ngoài ra cần phân biệt 4 bước kỹ thuật: *(a) tạo Blob → (b) tạo Object URL → (c) khởi tạo hành động download qua anchor → (d) người dùng thực sự lưu tệp xuống đĩa*. Trình duyệt web **chỉ có thể xác nhận bước (a)–(c)**, không thể xác nhận người dùng đã hoàn tất lưu tệp ở bước (d).
- **Remediation**: Chỉ ghi `lastBackupDate` **sau khi** tạo Blob và `triggerDownload()` khởi tạo tải xuống thành công; sửa `triggerDownload()` trả về `boolean` hoặc ném lỗi rõ ràng khi tạo Object URL / anchor / click thất bại; điều chỉnh thông báo UI theo đúng ngữ nghĩa ("Đã tạo và bắt đầu tải xuống bản sao lưu").

#### [ADD-03] `historyService.init()` có nguy cơ mất dữ liệu khi migrate từ `localStorage` sang IndexedDB do chưa chờ `transaction.oncomplete`
- **Severity**: `HIGH` *(P0 — Data Integrity)*
- **Trạng thái**: `Needs Verification` *(có cơ sở rõ trong mã nguồn; cần integration test mô phỏng abort sau `request.onsuccess` và trước `transaction.oncomplete` để chứng minh thực tế)*
- **Evidence**: `src/core/schedule/history.service.ts:30-42` gọi `await set(STORAGE_KEY, history)` (dòng 35) rồi ngay lập tức thực thi `localStorage.removeItem(STORAGE_KEY)` (dòng 36), trong khi `src/core/utils/idb.ts:34-43` resolve `set()` ngay tại `request.onsuccess` (dòng 40) trước khi IndexedDB transaction commit hoàn tất (`transaction.oncomplete`).
- **Impact**: Nếu transaction IndexedDB bị abort (hết quota, lỗi ghi đĩa, đóng tab đột ngột) trong khoảng giữa `request.onsuccess` và `transaction.oncomplete`, dữ liệu lịch sử cũ trong `localStorage` đã bị xóa vĩnh viễn dù chưa lưu thành công vào IndexedDB.
- **Remediation**: Sửa `idb.ts` chờ `transaction.oncomplete` (và reject ở `transaction.onerror` / `transaction.onabort`); bổ sung integration test mô phỏng transaction bị abort sau `request.onsuccess`, trước `transaction.oncomplete` để chứng minh dữ liệu `localStorage` không bị xóa khi migration thất bại.

#### [ADD-04] Luồng Restore tái tạo mới `id` và `savedAt` của lịch sử thay vì bảo toàn metadata gốc
- **Severity**: `MEDIUM` *(thuộc luồng P0 — Data Integrity)*
- **Trạng thái**: `Confirmed`
- **Evidence**: `src/core/backup/backup.service.ts:333-342` duyệt `backup.data.history` và gọi `await historyService.save(item.data)`, trong đó `src/core/schedule/history.service.ts:49-57` luôn cấp mới `id: crypto.randomUUID()` và `savedAt: Date.now()`.
- **Impact**: Toàn bộ lịch sử sau khi khôi phục đều mang timestamp `savedAt` tại thời điểm restore (làm sai lệch hiển thị thời gian lưu và thứ tự sắp xếp theo `savedAt` ở `WelcomeView.tsx:271-273`), đồng thời mất `id` gốc của từng bản ghi.
- **Remediation**: Sử dụng `historyService.replaceAllStrict(validatedItems)` để ghi trực tiếp danh sách `HistoryItem[]` đã xác thực schema, bảo toàn nguyên vẹn `id`, `savedAt` và thứ tự gốc (áp dụng cho cả luồng restore chính lẫn rollback).

#### [ADD-05] `useScheduleFilter` đóng băng mốc thời gian `now` bằng `useMemo(() => new Date(), [])`
- **Severity**: `MEDIUM` *(P1 — Business Logic & Time Consistency)*
- **Trạng thái**: `Confirmed`
- **Evidence**: `src/core/hooks/useScheduleFilter.ts:25, 64-78` khởi tạo `const now = useMemo(() => new Date(), [])` một lần duy nhất lúc mount, rồi sử dụng giá trị tĩnh này để tính `isAfterSemester`, `isBeforeSemester` và trả về cho `WeeklyView.tsx` (`isCurrent`) và `SemesterView.tsx` (`scrollToCurrentWeek`).
- **Impact**: Khi người dùng mở sẵn tab PWA qua nửa đêm sang ngày mới/tuần mới, trạng thái tuần hiện tại và trạng thái trước/sau học kỳ bị đứng yên ở ngày cũ cho tới khi tải lại trang.
- **Remediation**: Thay thế bằng một clock hook dùng chung (cập nhật theo mốc sang ngày mới / sự kiện `visibilitychange` và đồng bộ với `mockState` khi `isMockEnabled === true`).

---

### 10.5. Roadmap Hiệu Chỉnh (Thay Thế Roadmap Phần 6)

**Nguyên tắc cốt lõi**: Ưu tiên **Data Integrity** trước Performance; sửa đúng tầng nguyên nhân; **không thay đổi schema storage hay khóa persist mà thiếu migration bảo toàn dữ liệu hiện có của người dùng**; mỗi bước P0 phải đạt test PASS trước khi sang bước kế tiếp.

#### **P0 — Data Integrity & Core Reliability (Release Blocker)**
Thứ tự triển khai tuần tự có cổng kiểm soát:
1. **P0.1 — IndexedDB Foundation (`idb.ts`, `BUG-12`, `ADD-03`)**: Sửa `set()`/`remove()` resolve tại `transaction.oncomplete` và reject ở `transaction.onerror`/`onabort`; đồng thời bổ sung kiểm soát `transaction.onerror`/`transaction.onabort` cho cả `get()` (tránh promise treo hoặc bỏ sót lỗi cấp transaction trên `readonly`); quản lý kết nối singleton kèm `onversionchange`.
2. **P0.2 — History Service (`history.service.ts`, `BUG-02`, `ADD-01`, `ADD-03`, `ADD-04`)**: Bổ sung bộ phương thức strict không nuốt lỗi gồm `getAllStrict()`, `replaceAllStrict()`, và `clearStrict()` cho Backup/Restore/Reset; đảm bảo `init()` chỉ xóa `localStorage` sau khi transaction IDB commit thành công; bảo toàn `id` và `savedAt`.
3. **P0.3 — Backup / Restore & Validation (`backup.service.ts`, `BackupRestoreCard.tsx`, `SettingsView.tsx`, `BUG-01`, `BUG-02`, `ADD-02`, `SEC-02`)**: Đồng bộ `colorTheme`, `accentTheme`, `language`, `examData`, lịch sử; truyền bắt buộc `onError`; triển khai compensating rollback đầy đủ; chuyển ghi `lastBackupDate` ra sau khi tạo Blob và khởi tạo download thành công, sửa `triggerDownload()` không nuốt lỗi khởi tạo và chỉnh ngữ nghĩa thông báo; thêm schema validation sâu & giới hạn Paste.
4. **P0.4 — Complete Reset (`schedule.store.ts`, `exam.store.ts`, `constants.ts`, `BUG-04`)**: Thống nhất khóa `examStorage` có bảo toàn dữ liệu hiện có (`tdytime_exam_v1`); dùng `historyService.clearStrict()` trong `resetAll()` (không nuốt lỗi xóa IDB) và xóa sạch toàn bộ dữ liệu schedule, exam, analytics, history, abbreviations, preferences và các khóa legacy.
5. **P0.5 — Upload Lifecycle (`schedule.store.ts`, `WelcomeView.tsx`, `App.tsx`, `BUG-03`)**: Chuyển `handleFileUpload` thành `async` trả về `Promise<boolean>`, bọc `try/catch/finally` trong `processLoadedData`, xử lý `QuotaExceededError`, chỉ redirect sau khi thành công, đưa `<Toast />` lên cấp root.
6. **P0.6 — Real Integration Tests (`DEBT-02`)**: Viết bộ integration test thật ở tầng `idb.ts`, `historyService`, `backupService`, `resetAll` và upload lifecycle (không mock bỏ qua logic nuốt lỗi) bao phủ toàn bộ 7 kịch bản Release Gate P0 tại mục 10.6.

#### **P1 — Business Logic & Time Consistency (High Priority)**
- Sửa `setUTCHours` → `setHours` trong tính ranh giới cuối học kỳ (`BUG-07`) *(lưu ý: `setHours()` chỉ phù hợp với timezone trình duyệt; cần thống nhất timezone contract dùng chung nếu tiếp tục hỗ trợ timezone tùy chọn `userTimezone`)*.
- Xây dựng clock hook dùng chung thay `useMemo(() => new Date(), [])` ở `useScheduleFilter` (`ADD-05`) và đồng bộ `TodayHeader` (`BUG-08`).
- Chuẩn hóa `isMainTeacher`, `nextTeaching`, `isWeekEmpty`, `isMockEnabled` (`BUG-08`, `BUG-11`).
- Sửa `PeriodStandardsCard.tsx` hiển thị đầy đủ Tiết 5 từ cấu hình duy nhất; xác minh quy ước Tiết 10 với dữ liệu UMS (`BUG-07`).
- Sửa chia cho 0 (`NaN%`), mutation trong `analyzer.ts`, trùng ID và `NaN` exam status (`BUG-09`).
- Sửa điều hướng tuần trống ở `WeeklyView` (`BUG-06`), `id` ngoài `LazyRender` ở `SemesterView` (`BUG-05`), khóa trùng `"cancel"` và các lỗi biên ở `BUG-13`.

#### **P2 — Security & Deployment (Hardening)**
- Kiểm chứng response thực tế trên Cloudflare & Vercel bằng `curl -sSI` (`SEC-01`, `PERF-01`, `ARCH-03`).
- Chuẩn hóa `public/_headers` (không chồng lấn `Cache-Control`) và `vercel.json` (tách security headers khỏi rule `immutable` cache); siết CSP sau khi kiểm chứng.
- Xóa fallback `|| npm install`, thêm `permissions: contents: read`, pin SHA cho GitHub Actions bên thứ ba (`SEC-03`).
- Chuyển điều khiển PWA khỏi biến `window` toàn cục (`ARCH-01`), đăng ký sớm `beforeinstallprompt` (`BUG-12`) và thay thế test `multi-tab-sw-update.test.ts` bằng test thật trên mã production (`DEBT-02`).

#### **P3 — Performance & Technical Debt (Ongoing)**
- Đo hiệu năng thực tế `ExamView` (`PERF-03`), `analytics.store` (`PERF-02`, kèm sửa rehydrate/mutex `BUG-10`), dung lượng gzip i18n (`PERF-04`), và Vite bundle stats (`PERF-05`, `ARCH-04`) trước khi tối ưu.
- Áp dụng Storage Registry tối giản `src/core/storage/{storage.keys,storage.types,storage.migrations,storage.registry}.ts` (`ARCH-02`).
- Dọn mã chết / khóa i18n mồ côi (`DEBT-01`), i18n hóa chuỗi hardcode (`DEBT-03`), chuẩn hóa package manager + lockfile (`DEBT-04`), tinh gọn cấu hình thừa (`SEC-04`) và cập nhật tài liệu (`DEBT-02`).

---

### 10.6. Bảng Nghiệm Thu Bắt Buộc (9 Acceptance Test Scenarios) & Điều Kiện GO / NO-GO

#### Quy tắc quyết định phát hành (GO / NO-GO)
- **NO-GO (Chặn phát hành)**: Bất kỳ kịch bản nào trong **Release Gate P0 (Scenario 1–7)** chưa đạt PASS.
- **CONDITIONAL GO (Đủ điều kiện lên Staging / Preview)**: Đạt **7/7 Release Gate P0 PASS** → cho phép triển khai lên môi trường preview/staging để thực thi **Deployment Verification P2**.
- **GO (Đủ điều kiện Production Release)**: Đạt đồng thời **7/7 Release Gate P0 PASS** và **2/2 Deployment Verification P2 PASS** (Scenario 8–9).

#### A. Release Gate P0 — Data Integrity & Core Reliability (Bắt buộc 7/7 PASS)

| # | Scenario | Nhóm | Điều kiện PASS bắt buộc |
| :-: | :--- | :---: | :--- |
| 1 | **Full Backup** | **Release Gate P0** | Bản sao lưu bao gồm đầy đủ dữ liệu theo `BackupFile` schema (`activeSchedule`, `history` còn nguyên `id`/`savedAt`, `examData`, `abbreviations`, và persistent preferences: `colorTheme`, `accentTheme`, `language`); lỗi đọc IDB (`getAllStrict`) phải báo lỗi và không xuất backup rỗng giả; chỉ ghi `lastBackupDate` và báo "đã khởi tạo tải xuống" sau khi tạo Blob và `triggerDownload()` đều thành công. |
| 2 | **Full Restore** | **Release Gate P0** | Khôi phục chính xác 100% toàn bộ dữ liệu thuộc `BackupFile` schema (`activeSchedule`, `history` bảo toàn nguyên vẹn `id`/`savedAt`, `examData`, `abbreviations`) và đồng bộ đầy đủ các persistent preferences đã định nghĩa (`colorTheme`, `accentTheme`, `language`) về đúng giá trị trước sao lưu. |
| 3 | **Restore Failure** | **Release Gate P0** | Lỗi ở tầng IndexedDB (`transaction.onerror` / `onabort` / `QuotaExceededError`) bắt buộc lan truyền qua `historyService` và hiển thị thông báo lỗi rõ ràng trên UI (`SettingsView` → `BackupRestoreCard`), tuyệt đối không báo thành công giả. |
| 4 | **Compensating Rollback** | **Release Gate P0** | Khi quá trình khôi phục thất bại giữa chừng (bao gồm lỗi ở tầng IndexedDB thật), toàn bộ dữ liệu gốc trước khi restore (schedule, history giữ nguyên metadata, abbreviations, exam, persistent preferences) được phục hồi nguyên vẹn. |
| 5 | **History Migration Safety** | **Release Gate P0** | Integration test mô phỏng IndexedDB transaction bị abort sau `request.onsuccess` và trước `transaction.oncomplete` trong `historyService.init()` chứng minh dữ liệu `localStorage` cũ **không bị xóa** khi ghi IDB chưa commit. |
| 6 | **Complete Reset** | **Release Gate P0** | Sau `resetAll()` (sử dụng `historyService.clearStrict()`), không còn bất kỳ dữ liệu nào thuộc các store/key đã đăng ký (schedule, exam, analytics, history IDB, abbreviations, persistent preferences, legacy keys); nếu xóa IDB lỗi phải báo lỗi, không âm thầm bỏ qua. |
| 7 | **Upload Invalid JSON & Quota Failure** | **Release Gate P0** | Nạp JSON sai cấu trúc (`weeks: []`, sai kiểu) hoặc vượt giới hạn Paste / gặp `QuotaExceededError`: không crash, không kẹt `isProcessing: true`, không redirect sai về `/today`, hiển thị toast/lỗi rõ ràng trên `/` và giữ nguyên dữ liệu hợp lệ trước đó. |

#### B. Deployment Verification P2 — Runtime & Infrastructure Hardening (Bắt buộc 2/2 PASS trước Production GO)

| # | Scenario | Nhóm | Điều kiện PASS bắt buộc |
| :-: | :--- | :---: | :--- |
| 8 | **PWA Update Lifecycle** | **Deployment Verification P2** | Kiểm thử thực tế trực tiếp trên mã nguồn production (`PWAUpdateHandler` / PWA controller và `public/sw.js`) cho luồng cập nhật và `controllerchange` đa tab, không dùng mock rời rạc tự assert lẫn nhau. |
| 9 | **Deployment Headers & Cache Verification** | **Deployment Verification P2** | Xác minh trực tiếp HTTP response trên môi trường triển khai Vercel và Cloudflare (`curl -sSI` trên `/` và `/assets/<hashed-chunk>.js`): (a) các header do repository khai báo (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) hiện diện đầy đủ; (b) `Strict-Transport-Security` (HSTS) từ tầng Edge/nền tảng hoạt động hợp lệ (không tự gắn `includeSubDomains`/`preload` nếu chưa xác minh phạm vi HTTPS toàn bộ subdomain); và (c) `Cache-Control: public, max-age=31536000, immutable` trên `/assets/*` không bị ghi đè hay nối xung đột với rule tổng quát. |

