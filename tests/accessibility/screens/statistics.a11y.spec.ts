import { expect, test } from '@playwright/test';
import { EXAM_DATA_FIXTURE, NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Statistics screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Statistics overview, trends, and details tabs [${theme}] [${viewport.name}]${tag}`, async ({
                page,
            }) => {
                await openRoute(page, {
                    route: '/stats',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                        exam: EXAM_DATA_FIXTURE,
                    },
                });

                // 1. Overview tab (default)
                await assertNoHorizontalOverflow(page, `/stats overview ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/stats',
                    state: 'tab-overview',
                    theme,
                    viewport: viewport.name,
                });

                const tabs = page.locator('[role="tablist"] [role="tab"]');
                await expect(tabs).toHaveCount(3);

                // 2. Trends tab
                await tabs.nth(1).click();
                await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
                await page.waitForTimeout(100);
                await assertNoHorizontalOverflow(page, `/stats trends ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/stats',
                    state: 'tab-trends',
                    theme,
                    viewport: viewport.name,
                });

                // 3. Details tab
                await tabs.nth(2).click();
                await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
                await page.waitForTimeout(100);
                await assertNoHorizontalOverflow(page, `/stats details ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/stats',
                    state: 'tab-details',
                    theme,
                    viewport: viewport.name,
                });

                // Keyboard ArrowLeft / ArrowRight check on segmented tabs
                await tabs.nth(2).focus();
                await page.keyboard.press('ArrowLeft');
                await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
                await expect(tabs.nth(1)).toBeFocused();
                await page.keyboard.press('Home');
                await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
            });
        }
    }
});
