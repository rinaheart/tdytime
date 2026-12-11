import { expect, test } from '@playwright/test';
import {
    NORMAL_SCHEDULE_FIXTURE,
    SCHEDULE_DIFF_FIXTURE,
} from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    SMOKE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Schedule Diff modal accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of SMOKE_VIEWPORTS) {
            test(`ScheduleDiffModal opened scopes and filters [${theme}] [${viewport.name}] @smoke`, async ({
                page,
            }) => {
                await openRoute(page, {
                    route: '/settings',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                        lastScheduleDiff: SCHEDULE_DIFF_FIXTURE,
                    },
                });

                const openDiffBtn = page
                    .getByRole('button', { name: /xem thay đổi|thay đổi lịch|diff|biến động/i })
                    .first();
                await expect(openDiffBtn).toBeVisible();
                await openDiffBtn.click();

                const dialog = page.locator('[role="dialog"]').first();
                await expect(dialog).toBeVisible();
                await page.waitForTimeout(100);

                await assertNoHorizontalOverflow(
                    page,
                    `schedule-diff upcoming ${theme} ${viewport.name}`
                );
                await runAxeScan(page, {
                    route: '/settings',
                    state: 'schedule-diff-upcoming',
                    theme,
                    viewport: viewport.name,
                });

                // Switch scope tab to full semester ("all")
                const scopeTabs = dialog.locator('[role="tablist"]').first().locator('[role="tab"]');
                if ((await scopeTabs.count()) >= 2) {
                    await scopeTabs.nth(1).click();
                    await expect(scopeTabs.nth(1)).toHaveAttribute('aria-selected', 'true');
                    await page.waitForTimeout(80);

                    await assertNoHorizontalOverflow(
                        page,
                        `schedule-diff all ${theme} ${viewport.name}`
                    );
                    await runAxeScan(page, {
                        route: '/settings',
                        state: 'schedule-diff-all',
                        theme,
                        viewport: viewport.name,
                    });
                }

                // Close with Escape
                await page.keyboard.press('Escape');
                await expect(dialog).toBeHidden();
            });
        }
    }
});
