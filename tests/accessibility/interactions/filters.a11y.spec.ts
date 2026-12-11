import { expect, test } from '@playwright/test';
import { NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import { THEMES, assertNoHorizontalOverflow, openRoute } from '../helpers/navigation';

test.describe('FilterBar accessibility across Weekly and Semester', () => {
    for (const theme of THEMES) {
        test(`Weekly FilterBar opened, search, and clear [${theme}]`, async ({ page }) => {
            await openRoute(page, {
                route: '/week',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                },
            });

            const filterToggle = page.getByRole('button', { name: /bộ lọc|lọc|filter/i }).first();
            await expect(filterToggle).toBeVisible();
            await filterToggle.click();

            const searchInput = page.locator('input[type="text"], input[type="search"]').first();
            await expect(searchInput).toBeVisible();
            await searchInput.fill('CS301');

            await assertNoHorizontalOverflow(page, `/week filter-open ${theme}`);
            await runAxeScan(page, {
                route: '/week',
                state: 'filter-open',
                theme,
                viewport: '360x800',
            });

            const clearBtn = page.getByRole('button', { name: /xóa bộ lọc|clear/i }).first();
            await expect(clearBtn).toBeVisible();
            await clearBtn.click();
            await expect(searchInput).toHaveValue('');
        });

        test(`Semester FilterBar opened [${theme}]`, async ({ page }) => {
            await openRoute(page, {
                route: '/semester',
                theme,
                viewport: { name: '1280x800', width: 1280, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                },
            });

            const filterToggle = page.getByRole('button', { name: /bộ lọc|lọc|filter/i }).first();
            await expect(filterToggle).toBeVisible();
            await filterToggle.click();

            const searchInput = page.locator('input[type="text"], input[type="search"]').first();
            await expect(searchInput).toBeVisible();

            await assertNoHorizontalOverflow(page, `/semester filter-open ${theme}`);
            await runAxeScan(page, {
                route: '/semester',
                state: 'filter-open',
                theme,
                viewport: '1280x800',
            });
        });
    }
});
