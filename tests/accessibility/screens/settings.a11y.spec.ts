import { expect, test } from '@playwright/test';
import {
    EXAM_DATA_FIXTURE,
    NORMAL_SCHEDULE_FIXTURE,
    SCHEDULE_DIFF_FIXTURE,
} from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Settings screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Settings Data, Courses, and Info tabs [${theme}] [${viewport.name}]${tag}`, async ({
                page,
            }) => {
                await openRoute(page, {
                    route: '/settings',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                        exam: EXAM_DATA_FIXTURE,
                        lastScheduleDiff: SCHEDULE_DIFF_FIXTURE,
                    },
                });

                // 1. Data & PWA tab
                await assertNoHorizontalOverflow(page, `/settings data ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/settings',
                    state: 'tab-data',
                    theme,
                    viewport: viewport.name,
                });

                const tabs = page.locator('[role="tablist"] [role="tab"]');
                await expect(tabs).toHaveCount(3);

                // 2. Courses tab
                await tabs.nth(1).click();
                await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
                await page.waitForTimeout(100);
                await assertNoHorizontalOverflow(page, `/settings courses ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/settings',
                    state: 'tab-courses',
                    theme,
                    viewport: viewport.name,
                });

                // 3. Info tab
                await tabs.nth(2).click();
                await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
                await page.waitForTimeout(100);
                await assertNoHorizontalOverflow(page, `/settings info ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/settings',
                    state: 'tab-info',
                    theme,
                    viewport: viewport.name,
                });

                // Keyboard arrow navigation check on Settings segmented tablist
                await tabs.nth(2).focus();
                await page.keyboard.press('ArrowLeft');
                await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
                await expect(tabs.nth(1)).toBeFocused();
            });
        }
    }
});
