import { test } from '@playwright/test';
import {
    EMPTY_TODAY_SCHEDULE_FIXTURE,
    EXAM_DATA_FIXTURE,
    NORMAL_SCHEDULE_FIXTURE,
} from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Today screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Today active schedule with LIVE and ending-soon [${theme}] [${viewport.name}]${tag}`, async ({
                page,
            }) => {
                await openRoute(page, {
                    route: '/today',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                        exam: EXAM_DATA_FIXTURE,
                        endingSoonThreshold: 3,
                    },
                });
                await assertNoHorizontalOverflow(page, `/today active ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/today',
                    state: 'active-live-ending-soon',
                    theme,
                    viewport: viewport.name,
                });
            });
        }

        test(`Today empty day with next teaching section [${theme}] [360x800]`, async ({ page }) => {
            await openRoute(page, {
                route: '/today',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                seed: {
                    schedule: EMPTY_TODAY_SCHEDULE_FIXTURE,
                },
            });
            await assertNoHorizontalOverflow(page, `/today empty-day ${theme} 360x800`);
            await runAxeScan(page, {
                route: '/today',
                state: 'empty-day-next-teaching',
                theme,
                viewport: '360x800',
            });
        });
    }
});
