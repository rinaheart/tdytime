import { expect, type Page } from '@playwright/test';
import { FROZEN_TIMESTAMP } from '../fixtures/a11y-fixtures';
import { seedAppStorage, type SeedOptions } from './test-data';

export interface ViewportSpec {
    name: string;
    width: number;
    height: number;
}

export const SMOKE_VIEWPORTS: readonly ViewportSpec[] = [
    { name: '360x800', width: 360, height: 800 },
    { name: '1280x800', width: 1280, height: 800 },
] as const;

export const AXE_VIEWPORTS: readonly ViewportSpec[] = [
    { name: '320x568', width: 320, height: 568 },
    { name: '360x800', width: 360, height: 800 },
    { name: '768x1024', width: 768, height: 1024 },
    { name: '1280x800', width: 1280, height: 800 },
] as const;

export const REFLOW_VIEWPORTS: readonly ViewportSpec[] = [
    { name: '320x568', width: 320, height: 568 },
    { name: '360x800', width: 360, height: 800 },
    { name: '390x844', width: 390, height: 844 },
    { name: '430x932', width: 430, height: 932 },
    { name: '768x1024', width: 768, height: 1024 },
    { name: '1024x768', width: 1024, height: 768 },
    { name: '1280x800', width: 1280, height: 800 },
] as const;

export const THEMES: readonly ('light' | 'dark')[] = ['light', 'dark'] as const;

export interface OpenRouteOptions {
    route: string;
    theme: 'light' | 'dark';
    viewport: ViewportSpec;
    seed?: Omit<SeedOptions, 'theme'>;
    reducedMotion?: 'reduce' | 'no-preference';
}

export async function openRoute(page: Page, options: OpenRouteOptions): Promise<void> {
    const { route, theme, viewport, seed = {}, reducedMotion = 'no-preference' } = options;

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({
        colorScheme: theme,
        reducedMotion,
    });
    await page.clock.install({ time: FROZEN_TIMESTAMP });
    await seedAppStorage(page, { ...seed, theme });

    const hashPath = route === '/' ? '/#/' : `/#${route}`;
    await page.goto(hashPath, { waitUntil: 'domcontentloaded' });

    // Wait for initial loader to vanish and main landmark or primary heading to settle
    await page.waitForFunction(() => !document.getElementById('initial-loader'), {
        timeout: 15_000,
    });
    await page.locator('main, [role="main"]').first().waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForTimeout(150);

    // Ensure dark class matches requested theme deterministically
    const hasDarkClass = await page.evaluate(() =>
        document.documentElement.classList.contains('dark')
    );
    expect(hasDarkClass).toBe(theme === 'dark');
}

export async function assertNoHorizontalOverflow(page: Page, label: string): Promise<void> {
    const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        const innerWidth = window.innerWidth;
        const docScrollWidth = doc.scrollWidth;
        const bodyScrollWidth = body ? body.scrollWidth : 0;

        // Check visible dialogs/alertdialogs stay within viewport horizontally
        const dialogs = Array.from(
            document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')
        );
        const clippedDialogs: string[] = [];
        for (const dialog of dialogs) {
            const rect = dialog.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            if (rect.left < -1 || rect.right > innerWidth + 1) {
                clippedDialogs.push(
                    `${dialog.getAttribute('aria-label') || dialog.id || 'dialog'} (left=${Math.round(rect.left)}, right=${Math.round(rect.right)}, vw=${innerWidth})`
                );
            }
        }

        return {
            innerWidth,
            docScrollWidth,
            bodyScrollWidth,
            clippedDialogs,
        };
    });

    expect(
        metrics.docScrollWidth,
        `[${label}] Horizontal overflow on documentElement: scrollWidth=${metrics.docScrollWidth} > innerWidth=${metrics.innerWidth}`
    ).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(
        metrics.bodyScrollWidth,
        `[${label}] Horizontal overflow on body: scrollWidth=${metrics.bodyScrollWidth} > innerWidth=${metrics.innerWidth}`
    ).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(
        metrics.clippedDialogs,
        `[${label}] Dialog exceeds horizontal viewport bounds: ${metrics.clippedDialogs.join('; ')}`
    ).toEqual([]);
}
