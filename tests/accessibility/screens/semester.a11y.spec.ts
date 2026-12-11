import { test } from '@playwright/test';
import { NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Semester screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Semester timeline [${theme}] [${viewport.name}]${tag}`, async ({ page }) => {
                await openRoute(page, {
                    route: '/semester',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                    },
                });
                await assertNoHorizontalOverflow(page, `/semester default ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/semester',
                    state: 'default',
                    theme,
                    viewport: viewport.name,
                });
            });
        }
    }
});
