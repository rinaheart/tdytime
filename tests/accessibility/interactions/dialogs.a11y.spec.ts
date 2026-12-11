import { expect, test } from '@playwright/test';
import { NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import { THEMES, assertNoHorizontalOverflow, openRoute } from '../helpers/navigation';

test.describe('Modal and dialog accessibility', () => {
    for (const theme of THEMES) {
        test(`ConfirmModal focus trap, axe scan, and Escape focus restoration [${theme}] @smoke`, async ({
            page,
        }) => {
            await openRoute(page, {
                route: '/settings',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                },
            });

            const resetButton = page.getByRole('button', { name: /reset|xóa toàn bộ|đặt lại/i }).first();
            await expect(resetButton).toBeVisible();
            await resetButton.click();

            const dialog = page.locator('[role="alertdialog"]').first();
            await expect(dialog).toBeVisible();
            await page.waitForTimeout(80);

            await assertNoHorizontalOverflow(page, `/settings confirm-modal ${theme}`);
            await runAxeScan(page, {
                route: '/settings',
                state: 'confirm-modal-open',
                theme,
                viewport: '360x800',
            });

            // Verify Tab stays trapped inside the alertdialog
            const initialInside = await page.evaluate(() => {
                const dlg = document.querySelector('[role="alertdialog"]');
                return !!dlg && dlg.contains(document.activeElement);
            });
            expect(initialInside).toBe(true);

            for (let i = 0; i < 5; i += 1) {
                await page.keyboard.press('Tab');
                const staysInside = await page.evaluate(() => {
                    const dlg = document.querySelector('[role="alertdialog"]');
                    return !!dlg && dlg.contains(document.activeElement);
                });
                expect(staysInside).toBe(true);
            }

            // Escape closes dialog and restores focus to trigger button
            await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(resetButton).toBeFocused();
        });

        test(`PeriodStandards and Changelog modals axe scan and Escape close [${theme}]`, async ({
            page,
        }) => {
            await openRoute(page, {
                route: '/settings',
                theme,
                viewport: { name: '1280x800', width: 1280, height: 800 },
                seed: {
                    schedule: NORMAL_SCHEDULE_FIXTURE,
                },
            });

            // Switch to Info tab
            const infoTab = page.locator('[role="tablist"] [role="tab"]').nth(2);
            await infoTab.click();
            await expect(infoTab).toHaveAttribute('aria-selected', 'true');

            // 1. Period Standards modal
            const periodsBtn = page
                .getByRole('button', { name: /quy chuẩn|khung giờ|tiết giảng|tiết học|period/i })
                .first();
            await expect(periodsBtn).toBeVisible();
            await periodsBtn.click();

            const periodsDialog = page.locator('[role="dialog"]').first();
            await expect(periodsDialog).toBeVisible();
            await assertNoHorizontalOverflow(page, `/settings periods-modal ${theme}`);
            await runAxeScan(page, {
                route: '/settings',
                state: 'periods-modal-open',
                theme,
                viewport: '1280x800',
            });

            await page.keyboard.press('Escape');
            await expect(periodsDialog).toBeHidden();

            // 2. Changelog modal
            const changelogBtn = page
                .getByRole('button', { name: /lịch sử cập nhật|changelog|nhật ký/i })
                .first();
            await expect(changelogBtn).toBeVisible();
            await changelogBtn.click();

            const changelogDialog = page.locator('[role="dialog"]').first();
            await expect(changelogDialog).toBeVisible();
            await assertNoHorizontalOverflow(page, `/settings changelog-modal ${theme}`);
            await runAxeScan(page, {
                route: '/settings',
                state: 'changelog-modal-open',
                theme,
                viewport: '1280x800',
            });

            await page.keyboard.press('Escape');
            await expect(changelogDialog).toBeHidden();
        });
    }
});
