import fs from 'node:fs';
import path from 'node:path';
import { chromium, defineConfig } from '@playwright/test';

/**
 * Resolve Chromium executable gracefully:
 * 1. Prefer Playwright's default installed revision (CI / local `npx playwright install chromium`).
 * 2. Fall back to any pre-installed Chromium headless shell inside PLAYWRIGHT_BROWSERS_PATH.
 */
function resolveChromiumExecutable(): string | undefined {
    try {
        const defaultPath = chromium.executablePath();
        if (defaultPath && fs.existsSync(defaultPath)) {
            return defaultPath;
        }
    } catch {
        // Fall through to directory discovery
    }

    const browsersDir = process.env.PLAYWRIGHT_BROWSERS_PATH;
    if (!browsersDir || !fs.existsSync(browsersDir)) {
        return undefined;
    }

    const candidates: string[] = [
        path.join(browsersDir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
    ];

    try {
        const entries = fs.readdirSync(browsersDir);
        for (const entry of entries) {
            if (entry.startsWith('chromium_headless_shell-')) {
                candidates.push(
                    path.join(browsersDir, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell')
                );
            } else if (entry.startsWith('chromium-')) {
                candidates.push(path.join(browsersDir, entry, 'chrome-linux', 'chrome'));
                candidates.push(path.join(browsersDir, entry, 'chrome-linux64', 'chrome'));
            }
        }
    } catch {
        return undefined;
    }

    return candidates.find((candidate) => fs.existsSync(candidate));
}

const resolvedExecutablePath = resolveChromiumExecutable();
const PREVIEW_PORT = Number(process.env.A11Y_PREVIEW_PORT || '4173');
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

export default defineConfig({
    testDir: './tests/accessibility',
    testMatch: '**/*.a11y.spec.ts',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: process.env.CI ? 2 : 4,
    timeout: 45_000,
    expect: {
        timeout: 10_000,
    },
    reporter: [['list']],
    globalSetup: './tests/accessibility/global-setup.ts',
    globalTeardown: './tests/accessibility/global-teardown.ts',
    use: {
        baseURL: BASE_URL,
        browserName: 'chromium',
        headless: true,
        serviceWorkers: 'block',
        locale: 'vi-VN',
        timezoneId: 'Asia/Ho_Chi_Minh',
        reducedMotion: 'no-preference',
        launchOptions: resolvedExecutablePath
            ? { executablePath: resolvedExecutablePath }
            : undefined,
    },
    webServer: {
        command: `npx vite preview --port ${PREVIEW_PORT} --strictPort --host 127.0.0.1`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
    },
});
