import { expect, test } from '@playwright/test';
import { CourseType, type ScheduleData } from '../../../src/core/schedule/schedule.types';
import { NORMAL_SCHEDULE_FIXTURE } from '../fixtures/a11y-fixtures';
import { runAxeScan } from '../helpers/axe';
import { THEMES, assertNoHorizontalOverflow, openRoute } from '../helpers/navigation';

/** Schedule fixture with 6 distinct subjects (> defaultLimit 5) so TopSubjectsCard exposes its expand modal */
function buildExpandableRankingSchedule(): ScheduleData {
    const teacher = NORMAL_SCHEDULE_FIXTURE.metadata.teacher;
    const weeks = NORMAL_SCHEDULE_FIXTURE.weeks.map((week) => {
        if (week.weekNumber !== 6) return week;
        return {
            ...week,
            days: {
                ...week.days,
                Tuesday: {
                    ...week.days.Tuesday,
                    morning: [
                        ...week.days.Tuesday.morning,
                        {
                            id: 'CS501-Tuesday-1-3-15/12/2026',
                            courseCode: 'CS501',
                            courseName: 'Trí tuệ Nhân tạo và Học máy Ứng dụng',
                            group: 'Nhóm 01',
                            className: 'D22CQCN01-N',
                            timeSlot: '1-3',
                            periodCount: 3,
                            room: '3A04',
                            teacher,
                            type: CourseType.LT,
                            dayOfWeek: 'Tuesday',
                            sessionTime: 'morning' as const,
                            dateStr: '15/12/2026',
                        },
                    ],
                    afternoon: [
                        ...week.days.Tuesday.afternoon,
                        {
                            id: 'CS502-Tuesday-6-8-15/12/2026',
                            courseCode: 'CS502',
                            courseName: 'Phân tích Dữ liệu Y sinh và Trực quan hóa',
                            group: 'Nhóm 02',
                            className: 'D22CQCN02-N',
                            timeSlot: '6-8',
                            periodCount: 3,
                            room: '3B09',
                            teacher,
                            type: CourseType.LT,
                            dayOfWeek: 'Tuesday',
                            sessionTime: 'afternoon' as const,
                            dateStr: '15/12/2026',
                        },
                    ],
                },
            },
        };
    });

    return {
        ...NORMAL_SCHEDULE_FIXTURE,
        weeks,
        allCourses: [
            ...NORMAL_SCHEDULE_FIXTURE.allCourses,
            {
                code: 'CS501',
                name: 'Trí tuệ Nhân tạo và Học máy Ứng dụng',
                totalPeriods: 3,
                totalSessions: 1,
                groups: ['Nhóm 01'],
                classes: ['D22CQCN01-N'],
                types: [CourseType.LT],
            },
            {
                code: 'CS502',
                name: 'Phân tích Dữ liệu Y sinh và Trực quan hóa',
                totalPeriods: 3,
                totalSessions: 1,
                groups: ['Nhóm 02'],
                classes: ['D22CQCN02-N'],
                types: [CourseType.LT],
            },
        ],
    };
}

const EXPANDABLE_RANKING_SCHEDULE = buildExpandableRankingSchedule();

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

        test(`RankingListCard modal sortable headers, axe scan, and Escape focus restoration [${theme}] @smoke`, async ({
            page,
        }) => {
            await openRoute(page, {
                route: '/stats',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
                seed: {
                    schedule: EXPANDABLE_RANKING_SCHEDULE,
                },
            });

            const detailsTab = page.locator('#stats-tab-details');
            await expect(detailsTab).toBeVisible();
            await detailsTab.click();
            await expect(detailsTab).toHaveAttribute('aria-selected', 'true');

            const subjectsCard = page.locator('[data-testid="ranking-card-subjects"]');
            await expect(subjectsCard).toBeVisible();

            const expandBtn = subjectsCard.getByRole('button').first();
            await expect(expandBtn).toBeVisible();
            await expandBtn.click();

            const dialog = page.locator('[role="dialog"]').first();
            await expect(dialog).toBeVisible();
            await page.waitForTimeout(80);

            await assertNoHorizontalOverflow(page, `/stats ranking-modal ${theme}`);

            const columnHeaders = dialog.locator('thead th[scope="col"]');
            await expect(columnHeaders).toHaveCount(2);

            const labelHeader = columnHeaders.nth(0);
            const metricHeader = columnHeaders.nth(1);
            await expect(labelHeader).toHaveAttribute('aria-sort', 'none');
            await expect(metricHeader).toHaveAttribute('aria-sort', 'descending');

            // Toggle label sort via keyboard Enter -> ascending, then Space -> descending
            const labelSortBtn = labelHeader.getByRole('button');
            await labelSortBtn.focus();
            await expect(labelSortBtn).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(labelHeader).toHaveAttribute('aria-sort', 'ascending');
            await expect(metricHeader).toHaveAttribute('aria-sort', 'none');

            await page.keyboard.press('Space');
            await expect(labelHeader).toHaveAttribute('aria-sort', 'descending');

            // Toggle metric sort back via keyboard Enter -> descending
            const metricSortBtn = metricHeader.getByRole('button');
            await metricSortBtn.focus();
            await page.keyboard.press('Enter');
            await expect(metricHeader).toHaveAttribute('aria-sort', 'descending');
            await expect(labelHeader).toHaveAttribute('aria-sort', 'none');

            await runAxeScan(page, {
                route: '/stats',
                state: 'ranking-modal-open',
                theme,
                viewport: '360x800',
            });

            // Escape closes modal and restores focus to trigger button
            await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(expandBtn).toBeFocused();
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
