import { test } from '@playwright/test';
import { EXAM_DATA_FIXTURE, NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Examination screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Examination with multiple records [${theme}] [${viewport.name}]${tag}`, async ({
                page,
            }) => {
                await openRoute(page, {
                    route: '/exam',
                    theme,
                    viewport,
                    seed: {
                        schedule: NORMAL_SCHEDULE_FIXTURE,
                        exam: EXAM_DATA_FIXTURE,
                    },
                });
                await assertNoHorizontalOverflow(page, `/exam populated ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/exam',
                    state: 'populated',
                    theme,
                    viewport: viewport.name,
                });
            });
        }

        test(`Examination empty state [${theme}] [360x800]`, async ({ page }) => {
            await openRoute(page, {
                route: '/exam',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                    exam: null,
                },
            });
            await assertNoHorizontalOverflow(page, `/exam empty ${theme} 360x800`);
            await runAxeScan(page, {
                route: '/exam',
                state: 'empty',
                theme,
                viewport: '360x800',
            });
        });
    }
});
