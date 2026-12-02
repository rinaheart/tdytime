/**
 * PWA & Lighthouse CI Audit Verification Suite (Zero-Dependency TdyTripZ Architecture)
 *
 * Validates:
 * 1. Zero-Dependency PWA setup in package.json (no vite-plugin-pwa / workbox-window bloat) & Node 26 LTS
 * 2. GitHub Action workflows (.github/workflows/audit.yml & ci.yml) & lighthouserc.json configuration
 * 3. Complete PWA icon asset suite (dimensions, bit-depth, SVG, Apple Touch Icon, Any & Maskable icons)
 * 4. HTML head PWA & iOS Safari compliance, manifest link, and CSP inline script SHA-256 integrity
 * 5. Static Web App Manifest (public/manifest.webmanifest), Tiered Service Worker (public/sw.js),
 *    version sync (public/version.json), and tdyTimePwaPlugin in vite.config.ts
 * 6. Native SW Update/Sync action ("Cập nhật/Đồng bộ") with draft flush & calendar store re-hydration
 * 7. Strict package.json <-> package-lock.json parity and CalVer README badge
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');

function readPngHeader(relPath: string) {
    const absPath = resolve(ROOT_DIR, relPath);
    expect(existsSync(absPath)).toBe(true);
    const buf = readFileSync(absPath);
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    expect(buf[0]).toBe(0x89);
    expect(buf.toString('ascii', 1, 4)).toBe('PNG');
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const bitDepth = buf[24];
    const colorType = buf[25];
    return { width, height, bitDepth, colorType, byteLength: buf.length };
}

describe('PWA & Lighthouse CI Audit Verification (Zero-Dependency TdyTripZ Architecture)', () => {
    it('1. package.json uses Zero-Dependency PWA architecture (free of vite-plugin-pwa / workbox-window) and engines.node (>=22.0.0)', () => {
        const pkg = JSON.parse(readFileSync(resolve(ROOT_DIR, 'package.json'), 'utf-8'));
        expect(pkg.devDependencies['vite-plugin-pwa']).toBeUndefined();
        expect(pkg.dependencies['workbox-window']).toBeUndefined();
        expect(pkg.engines.node).toBe('>=22.0.0');
        expect(pkg.scripts['test:perf']).toBe('lhci autorun');

        expect(readFileSync(resolve(ROOT_DIR, '.nvmrc'), 'utf-8').trim()).toBe('26');
        expect(readFileSync(resolve(ROOT_DIR, '.node-version'), 'utf-8').trim()).toBe('26');
    });

    it('2. .github/workflows/audit.yml, ci.yml, and lighthouserc.json are configured with Node 26 LTS', () => {
        const workflowPath = resolve(ROOT_DIR, '.github/workflows/audit.yml');
        expect(existsSync(workflowPath)).toBe(true);
        const workflowYaml = readFileSync(workflowPath, 'utf-8');

        expect(workflowYaml).toContain('push:');
        expect(workflowYaml).toContain('"main"');
        expect(workflowYaml).toContain("node-version: '26'");
        expect(workflowYaml).toContain('permissions:\n  contents: read');
        expect(workflowYaml).toContain('npm ci');
        expect(workflowYaml).not.toContain('npm install');
        expect(workflowYaml).toContain('npm run build');
        expect(workflowYaml).toContain('treosh/lighthouse-ci-action@3e7e23fb74242897f95c0ba9cabad3d0227b9b18');
        expect(workflowYaml).toContain('./lighthouserc.json');
        expect(workflowYaml).toContain('total-blocking-time');
        expect(workflowYaml).toContain('150');
        expect(workflowYaml).toContain('0.95');
        expect(workflowYaml).toContain('deployment_status:');
        expect(workflowYaml).toContain('GITHUB_STEP_SUMMARY');
        expect(workflowYaml).toContain('lighthouse-metrics-summary.json');
        expect(workflowYaml).toContain('actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02');

        const ciYaml = readFileSync(resolve(ROOT_DIR, '.github/workflows/ci.yml'), 'utf-8');
        expect(ciYaml).toContain("node-version: '26'");
        expect(ciYaml).toContain('permissions:\n  contents: read');
        expect(ciYaml).toContain('npm ci');
        expect(ciYaml).not.toContain('npm install');

        // Verify every third-party / GitHub Action in both workflows uses a 40-char commit SHA (no mutable @v* tags)
        for (const yamlContent of [workflowYaml, ciYaml]) {
            const usesMatches = Array.from(yamlContent.matchAll(/uses:\s*([^\s#]+)/g)).map((m) => m[1]);
            expect(usesMatches.length).toBeGreaterThan(0);
            for (const actionRef of usesMatches) {
                expect(actionRef).toMatch(/^[^@]+@[0-9a-f]{40}$/);
            }
        }

        const lhrcPath = resolve(ROOT_DIR, 'lighthouserc.json');
        expect(existsSync(lhrcPath)).toBe(true);
        const lhrc = JSON.parse(readFileSync(lhrcPath, 'utf-8'));

        expect(lhrc.ci.collect.staticDistDir).toBe('./dist');
        expect(lhrc.ci.collect.settings.onlyCategories).toEqual(
            expect.arrayContaining(['performance', 'accessibility', 'best-practices'])
        );
        expect(lhrc.ci.assert.assertions['categories:performance']).toEqual(['error', { minScore: 0.95 }]);
        expect(lhrc.ci.assert.assertions['total-blocking-time']).toEqual(['error', { maxNumericValue: 150 }]);
        expect(lhrc.ci.assert.assertions['categories:accessibility']).toBeDefined();
        expect(lhrc.ci.assert.assertions['categories:best-practices']).toBeDefined();
    });

    it('3. All PWA icons and screenshots exist with valid PNG headers, dimensions, and 8-bit color depth', () => {
        // Vector SVG
        const svgPath = resolve(ROOT_DIR, 'public/favicon.svg');
        expect(existsSync(svgPath)).toBe(true);
        const svgContent = readFileSync(svgPath, 'utf-8');
        expect(svgContent).toContain('<svg');
        expect(svgContent).toContain('#0358d5');

        // PNG Icon Suite
        const iconSpecs = [
            { path: 'public/pwa-64x64.png', width: 64, height: 64 },
            { path: 'public/apple-touch-icon.png', width: 180, height: 180 },
            { path: 'public/pwa-192x192.png', width: 192, height: 192 },
            { path: 'public/pwa-512x512.png', width: 512, height: 512 },
            { path: 'public/pwa-maskable-192x192.png', width: 192, height: 192 },
            { path: 'public/pwa-maskable-512x512.png', width: 512, height: 512 },
            { path: 'public/screenshots/desktop-welcome.png', width: 1280, height: 720 },
            { path: 'public/screenshots/mobile-today.png', width: 390, height: 844 },
        ];

        for (const spec of iconSpecs) {
            const info = readPngHeader(spec.path);
            expect(info.width).toBe(spec.width);
            expect(info.height).toBe(spec.height);
            expect(info.bitDepth).toBe(8);
            expect(info.byteLength).toBeGreaterThan(200);
        }
    });

    it('4. index.html includes complete PWA & iOS Safari meta tags, manifest link, and preserves CSP inline script SHA-256 hash', () => {
        const html = readFileSync(resolve(ROOT_DIR, 'index.html'), 'utf-8');
        expect(html).toContain('name="theme-color"');
        expect(html).toContain('name="mobile-web-app-capable" content="yes"');
        expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
        expect(html).toContain('name="apple-mobile-web-app-title" content="TdyTime"');
        expect(html).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026.11"');
        expect(html).toContain('rel="icon" type="image/svg+xml" href="/favicon.svg?v=2026.11"');
        expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');

        // Verify CSP SHA-256 match with vercel.json
        const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
        expect(scriptMatch).not.toBeNull();
        const hash = 'sha256-' + createHash('sha256').update(scriptMatch![1]).digest('base64');

        const vercelConfig = JSON.parse(readFileSync(resolve(ROOT_DIR, 'vercel.json'), 'utf-8'));
        const cspHeader = vercelConfig.headers
            .flatMap((h: { headers: Array<{ key: string; value: string }> }) => h.headers)
            .find((h: { key: string; value: string }) => h.key === 'Content-Security-Policy');
        expect(cspHeader?.value).toContain(hash);
    });

    it('5. public/manifest.webmanifest, public/sw.js, public/version.json, and vite.config.ts implement TdyTripZ Zero-Dependency PWA architecture', () => {
        const pkg = JSON.parse(readFileSync(resolve(ROOT_DIR, 'package.json'), 'utf-8'));
        const versionJson = JSON.parse(readFileSync(resolve(ROOT_DIR, 'public/version.json'), 'utf-8'));
        expect(versionJson.version).toBe(pkg.version);

        const manifest = JSON.parse(readFileSync(resolve(ROOT_DIR, 'public/manifest.webmanifest'), 'utf-8'));
        expect(manifest.id).toBe('/tdytime');
        expect(manifest.short_name).toBe('TdyTime');
        expect(manifest.start_url).toBe('/');
        expect(manifest.scope).toBe('/');
        expect(manifest.display).toBe('standalone');
        expect(manifest.icons).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ src: '/pwa-192x192.png?v=2026.11', purpose: 'any' }),
                expect.objectContaining({ src: '/pwa-512x512.png?v=2026.11', purpose: 'any' }),
                expect.objectContaining({ src: '/pwa-maskable-192x192.png?v=2026.11', purpose: 'maskable' }),
                expect.objectContaining({ src: '/pwa-maskable-512x512.png?v=2026.11', purpose: 'maskable' }),
            ])
        );

        const swCode = readFileSync(resolve(ROOT_DIR, 'public/sw.js'), 'utf-8');
        expect(swCode).toContain(`const CACHE_NAME = 'tdytime-pwa-v${pkg.version}';`);
        expect(swCode).toContain("event.data.type === 'SKIP_WAITING'");
        expect(swCode).toContain("event.data.type === 'CLEAR_CACHE'");
        expect(swCode).toContain('oldKeys.length > 1 ? oldKeys.slice(0, oldKeys.length - 1) : []');
        expect(swCode).toContain('normalizeCacheUrl');

        const viteConfig = readFileSync(resolve(ROOT_DIR, 'vite.config.ts'), 'utf-8');
        const constantsCode = readFileSync(resolve(ROOT_DIR, 'src/core/config/constants.ts'), 'utf-8');
        expect(viteConfig).not.toContain('vite-plugin-pwa');
        expect(viteConfig).toContain('tdyTimePwaPlugin');
        expect(viteConfig).toContain('PWA_BUILD_CONFIG');
        expect(constantsCode).toContain('tierCOnDemandPrefixes');
        expect(constantsCode).toContain("'exceljs-'");
    });

    it('6. Update/Sync action re-fetches critical calendar data and uses typed pwaController without window globals', () => {
        const viJson = JSON.parse(readFileSync(resolve(ROOT_DIR, 'src/i18n/locales/vi.json'), 'utf-8'));
        const enJson = JSON.parse(readFileSync(resolve(ROOT_DIR, 'src/i18n/locales/en.json'), 'utf-8'));
        expect(viJson.pwa.update_check).toBe('Cập nhật/Đồng bộ');
        expect(enJson.pwa.update_check).toBe('Update/Sync');

        const controllerCode = readFileSync(resolve(ROOT_DIR, 'src/core/pwa/pwa.controller.ts'), 'utf-8');
        const handlerCode = readFileSync(resolve(ROOT_DIR, 'src/app/PWAUpdateHandler.tsx'), 'utf-8');
        const settingsCode = readFileSync(resolve(ROOT_DIR, 'src/views/settings/SettingsView.tsx'), 'utf-8');
        const mainCode = readFileSync(resolve(ROOT_DIR, 'src/main.tsx'), 'utf-8');
        const constantsCode = readFileSync(resolve(ROOT_DIR, 'src/core/config/constants.ts'), 'utf-8');

        expect(handlerCode).not.toContain('virtual:pwa-register');
        expect(controllerCode).toContain('useScheduleStore.getState().initFromStorage()');
        expect(controllerCode).toContain('useExamStore.persist?.rehydrate?.()');
        expect(controllerCode).toContain('await registration.update()');
        expect(controllerCode).toContain('PWA_CONFIG.messages.skipWaiting');
        expect(controllerCode).toContain('PWA_CONFIG.messages.clearCache');
        expect(controllerCode).toContain('initEarlyInstallListeners');
        expect(constantsCode).toContain("skipWaiting: 'SKIP_WAITING'");
        expect(constantsCode).toContain("clearCache: 'CLEAR_CACHE'");

        expect(mainCode).toContain('pwaController.initEarlyInstallListeners()');
        expect(handlerCode).toContain('pwaController');
        expect(handlerCode).toContain('usePWAStore');
        expect(settingsCode).toContain('pwaController');

        for (const source of [controllerCode, handlerCode, settingsCode]) {
            expect(source).not.toMatch(/\b(win|window)\.(clearPWACache|checkPWAUpdate|triggerPWAInstall|installPWA)\b/);
        }
    });

    it('7. package.json and package-lock.json are strictly synchronized (prevents npm ci failures) and README badge supports CalVer', () => {
        const pkg = JSON.parse(readFileSync(resolve(ROOT_DIR, 'package.json'), 'utf-8'));
        const lock = JSON.parse(readFileSync(resolve(ROOT_DIR, 'package-lock.json'), 'utf-8'));
        const rootLockPkg = lock.packages?.[''];

        expect(rootLockPkg).toBeDefined();
        expect(rootLockPkg.dependencies).toEqual(pkg.dependencies);
        expect(rootLockPkg.devDependencies).toEqual(pkg.devDependencies);

        // Ensure every declared dependency and devDependency is resolved in node_modules of lockfile
        const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
        for (const depName of Object.keys(allDeps)) {
            expect(lock.packages?.[`node_modules/${depName}`]).toBeDefined();
        }

        // Verify vite-plugin-pwa and workbox-window are completely removed from lockfile
        expect(lock.packages?.['node_modules/vite-plugin-pwa']).toBeUndefined();
        expect(lock.packages?.['node_modules/workbox-window']).toBeUndefined();

        // Verify README version badge uses dynamic JSON query compatible with CalVer (e.g. 2026.11.05)
        const readme = readFileSync(resolve(ROOT_DIR, 'README.md'), 'utf-8');
        expect(readme).not.toContain('img.shields.io/github/package-json/v/');
        expect(readme).toContain('img.shields.io/badge/dynamic/json');
    });

    it('8. vercel.json and public/_headers enforce hardened CSP, consistent security headers, and non-overridden immutable /assets/* cache', () => {
        const html = readFileSync(resolve(ROOT_DIR, 'index.html'), 'utf-8');
        const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
        expect(scriptMatch).not.toBeNull();
        const activeInlineHash = 'sha256-' + createHash('sha256').update(scriptMatch![1]).digest('base64');

        const vercelConfig = JSON.parse(readFileSync(resolve(ROOT_DIR, 'vercel.json'), 'utf-8')) as {
            headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
        };
        const catchAllIdx = vercelConfig.headers.findIndex((r) => r.source === '/(.*)');
        const assetsIdx = vercelConfig.headers.findIndex((r) => r.source === '/assets/:path*');
        expect(catchAllIdx).toBeGreaterThanOrEqual(0);
        expect(assetsIdx).toBeGreaterThan(catchAllIdx);

        const vercelCatchAll = Object.fromEntries(
            vercelConfig.headers[catchAllIdx].headers.map((h) => [h.key, h.value]),
        );
        const vercelAssets = Object.fromEntries(
            vercelConfig.headers[assetsIdx].headers.map((h) => [h.key, h.value]),
        );

        expect(vercelAssets['Cache-Control']).toBe('public, max-age=31536000, immutable');
        expect(vercelCatchAll['X-Content-Type-Options']).toBe('nosniff');
        expect(vercelCatchAll['X-Frame-Options']).toBe('DENY');
        expect(vercelCatchAll['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
        expect(vercelCatchAll['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=(), payment=()');

        const vercelCsp = vercelCatchAll['Content-Security-Policy'];
        expect(vercelCsp).toContain(activeInlineHash);
        expect(vercelCsp).not.toContain('wasm-unsafe-eval');
        expect(vercelCsp).not.toContain('sha256-yflXydKkaYwhCLZBCHxBc0S3IaVycjv35HZaZryNUIE=');
        expect(vercelCsp).not.toMatch(/img-src[^;]*https:/);
        expect(vercelCsp).toContain("object-src 'none'");
        expect(vercelCsp).toContain("base-uri 'self'");
        expect(vercelCsp).toContain("frame-ancestors 'none'");
        expect(vercelCsp).toContain("form-action 'self'");

        const cfHeadersPath = resolve(ROOT_DIR, 'public/_headers');
        expect(existsSync(cfHeadersPath)).toBe(true);
        const cfHeadersRaw = readFileSync(cfHeadersPath, 'utf-8');
        const [globalBlock, assetsBlock] = cfHeadersRaw.split('/assets/*');
        expect(globalBlock).toBeDefined();
        expect(assetsBlock).toBeDefined();

        expect(globalBlock).toContain(`Content-Security-Policy: ${vercelCsp}`);
        expect(globalBlock).toContain('X-Content-Type-Options: nosniff');
        expect(globalBlock).toContain('X-Frame-Options: DENY');
        expect(globalBlock).toContain('Referrer-Policy: strict-origin-when-cross-origin');
        expect(globalBlock).toContain('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()');
        // Prevent Cloudflare Workers Static Assets Cache-Control concatenation across /* and /assets/*
        expect(globalBlock).not.toContain('Cache-Control:');
        expect(globalBlock).not.toContain('includeSubDomains');
        expect(globalBlock).not.toContain('preload');
        expect(assetsBlock).toContain('Cache-Control: public, max-age=31536000, immutable');
    });
});
