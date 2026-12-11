import { test } from '@playwright/test';
import { NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Weekly screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Weekly default layout [${theme}] [${viewport.name}]${tag}`, async ({ page }) => {
                await openRoute(page, {
                    route: '/week',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                    },
                });
                await assertNoHorizontalOverflow(page, `/week default ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/week',
                    state: 'default',
                    theme,
                    viewport: viewport.name,
                });
            });
        }

        test(`Weekly alternate view layout [${theme}] [1280x800]`, async ({ page }) => {
            await openRoute(page, {
                route: '/week',
                theme,
                viewport: { name: '1280x800', width: 1280, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                },
            });

            const toggleViewBtn = page.getByRole('button', { name: /danh sách|bảng|table|list|dọc|ngang/i }).first();
            if (await toggleViewBtn.isVisible()) {
                await toggleViewBtn.click();
                await page.waitForTimeout(100);
            }

            await assertNoHorizontalOverflow(page, `/week alt-layout ${theme} 1280x800`);
            await runAxeScan(page, {
                route: '/week',
                state: 'alt-layout',
                theme,
                viewport: '1280x800',
            });
        });
    }
});
