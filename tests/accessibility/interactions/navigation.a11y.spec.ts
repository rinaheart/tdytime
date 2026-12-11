import { expect, test } from '@playwright/test';
import { EXAM_DATA_FIXTURE, NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    REFLOW_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

const ALL_ROUTES = ['/', '/today', '/week', '/semester', '/stats', '/exam', '/settings'] as const;

test.describe('Keyboard navigation, reduced motion, and responsive reflow', () => {
    test('Desktop sidebar keyboard navigation updates aria-current @smoke', async ({ page }) => {
        await openRoute(page, {
            route: '/today',
            theme: 'light',
            viewport: { name: '1280x800', width: 1280, height: 800 },
            seed: {
                schedule: NORMAL_SCHEDULE_FIXTURE,
                exam: EXAM_DATA_FIXTURE,
            },
        });

        const sidebarNav = page.locator('aside nav').first();
        await expect(sidebarNav).toBeVisible();

        const weeklyBtn = sidebarNav.locator('button').nth(1);
        await weeklyBtn.focus();
        await expect(weeklyBtn).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/#\/week$/);
        await expect(weeklyBtn).toHaveAttribute('aria-current', 'page');

        const settingsBtn = sidebarNav.locator('button').nth(4);
        await settingsBtn.focus();
        await page.keyboard.press('Space');
        await expect(page).toHaveURL(/#\/settings$/);
        await expect(settingsBtn).toHaveAttribute('aria-current', 'page');
    });

    test('Mobile bottom navigation keyboard activation updates aria-current @smoke', async ({
        page,
    }) => {
        await openRoute(page, {
            route: '/today',
            theme: 'dark',
            viewport: { name: '360x800', width: 360, height: 800 },
            seed: {
                schedule: NORMAL_SCHEDULE_FIXTURE,
                exam: EXAM_DATA_FIXTURE,
            },
        });

        const mobileNav = page.locator('nav[aria-label="Điều hướng di động"]');
        await expect(mobileNav).toBeVisible();

        const statsBtn = mobileNav.locator('button').nth(3);
        await statsBtn.focus();
        await expect(statsBtn).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/#\/stats$/);
        await expect(statsBtn).toHaveAttribute('aria-current', 'page');
    });

    for (const theme of THEMES) {
        test(`prefers-reduced-motion: reduce honored on Today [${theme}]`, async ({ page }) => {
            await openRoute(page, {
                route: '/today',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                reducedMotion: 'reduce',
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                    exam: EXAM_DATA_FIXTURE,
                },
            });

            const reducedMatches = await page.evaluate(
                () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
            );
            expect(reducedMatches).toBe(true);

            await assertNoHorizontalOverflow(page, `/today reduced-motion ${theme}`);
            await runAxeScan(page, {
                route: '/today',
                state: 'reduced-motion',
                theme,
                viewport: '360x800',
            });
        });
    }

    for (const viewport of REFLOW_VIEWPORTS) {
        test(`Responsive reflow (0 horizontal overflow) across all 7 routes [${viewport.name}]`, async ({
            page,
        }) => {
            for (const route of ALL_ROUTES) {
                await openRoute(page, {
                    route,
                    theme: 'light',
                    viewport,
                    seed:
                        route === '/'
                            ? {}
                            : {
                                  schedule: NORMAL_SCHEDULE_FIXTURE,
                                  exam: EXAM_DATA_FIXTURE,
                              },
                });
                await assertNoHorizontalOverflow(page, `${route} reflow ${viewport.name}`);
            }
        });
    }

    test('WCAG 2.2 SC 1.4.10 Reflow at 200% zoom equivalent (640px CSS width) across primary routes', async ({
        page,
    }) => {
        const zoomViewport = { name: '640x400', width: 640, height: 400 };
        for (const route of ['/today', '/week', '/stats', '/exam', '/settings'] as const) {
            await openRoute(page, {
                route,
                theme: 'light',
                viewport: zoomViewport,
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                    exam: EXAM_DATA_FIXTURE,
                },
            });
            await assertNoHorizontalOverflow(page, `${route} zoom-200pct 640x400`);
        }
    });
});
