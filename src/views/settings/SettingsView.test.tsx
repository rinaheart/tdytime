/**
 * SettingsView — UI/UX & Accessibility Verification Suite
 * Validates:
 * 1. Option A — 3-Tab Segmented Bento Hub ('courses', 'data', 'info') with keyboard navigation (ArrowRight/ArrowLeft/Home/End)
 * 2. Unified Course Customization Table (AbbreviationsCard: Short Name + LT/TH toggle + Auto-Suggest + Save)
 * 3. 2-step Clear Cache button triggering window.clearPWACache() while preserving schedule store data
 * 4. On-demand Accessible Modals for PeriodStandardsCard and AboutCard (Changelog)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import SettingsView from './SettingsView';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useUIStore } from '@/core/stores';
import { pwaController } from '@/core/pwa/pwa.controller';
import { CourseType } from '@/core/schedule/schedule.types';

describe('SettingsView — Segmented Bento Hub & Clear Cache Verification', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        pwaController.resetForTests();
        useUIStore.setState({ toast: { message: null, type: 'success' } });
        useScheduleStore.setState({
            data: {
                metadata: {
                    teacher: 'TS. Nguyễn Văn A',
                    semester: '1',
                    academicYear: '2026-2027',
                    extractedDate: '2026-11-18',
                },
                weeks: [],
                allCourses: [
                    {
                        code: 'KTYH101',
                        name: 'Hóa sinh lâm sàng nâng cao',
                        classes: ['Y4A'],
                        groups: ['N1'],
                        types: [CourseType.LT],
                        totalPeriods: 30,
                        totalSessions: 10,
                    },
                ],
            },
            abbreviations: {},
            overrides: {},
        });
    });

    it('1. Renders 3-Tab Segmented Bento Hub with Data & PWA active by default and supports keyboard tab navigation', () => {
        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        const tabs = screen.getAllByRole('tab');
        expect(tabs).toHaveLength(3);
        // Default tab is Tab 1: Data & PWA
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(tabs[0].textContent).toMatch(/Dữ liệu & PWA|Data & PWA/i);

        // Navigate with ArrowRight to Tab 2 (Courses)
        fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
        expect(tabs[1].getAttribute('aria-selected')).toBe('true');
        expect(tabs[1].textContent).toMatch(/Môn học|Courses/i);

        // Navigate with End to Tab 3 (Info)
        fireEvent.keyDown(tabs[1], { key: 'End' });
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    });

    it('2. Courses tab renders separate AbbreviationsCard and CourseTypeCard tables independently', () => {
        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        // Switch to Tab 2 (Courses)
        const coursesTab = screen.getByRole('tab', { name: /Môn học|Courses/i });
        fireEvent.click(coursesTab);

        // Both separate tables render the course subject name
        const courseCells = screen.getAllByText('Hóa sinh lâm sàng nâng cao');
        expect(courseCells.length).toBeGreaterThanOrEqual(2);

        // 1) AbbreviationsCard: Click Auto-Suggest
        const autoSuggestBtn = screen.getByRole('button', { name: /Gợi ý viết tắt|Auto-Suggest/i });
        fireEvent.click(autoSuggestBtn);

        const input = screen.getByRole('textbox', {
            name: /Hóa sinh lâm sàng nâng cao/i,
        }) as HTMLInputElement;
        expect(input.value).toBe('HSLSNC');

        // 2) CourseTypeCard: Toggle course type from LT to TH
        const thBtn = screen.getByRole('button', {
            name: /TH — Thực hành cho Hóa sinh lâm sàng nâng cao/i,
        });
        fireEvent.click(thBtn);
        expect(thBtn.getAttribute('aria-pressed')).toBe('true');

        // Save buttons on both cards
        const saveBtns = screen.getAllByRole('button', { name: /Lưu|Save/i });
        expect(saveBtns).toHaveLength(2);
        saveBtns.forEach((btn) => fireEvent.click(btn));

        expect(useScheduleStore.getState().abbreviations['Hóa sinh lâm sàng nâng cao']).toBe(
            'HSLSNC'
        );
        expect(useScheduleStore.getState().overrides['KTYH101']).toBe(CourseType.TH);
    });

    it('3. 2-step Clear Cache button on default Data & PWA tab requires confirmation and calls pwaController.clearCache without wiping schedule store', async () => {
        const clearCacheSpy = vi.spyOn(pwaController, 'clearCache').mockResolvedValue(undefined);

        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        // Data & PWA tab is open by default — Clear Cache button is immediately available
        const clearBtn = screen.getByRole('button', {
            name: /Xóa bộ nhớ đệm|Clear Cache/i,
        });

        // Step 1 click: arms confirmation, does not call pwaController.clearCache yet
        fireEvent.click(clearBtn);
        expect(clearCacheSpy).not.toHaveBeenCalled();
        expect(
            screen.getByRole('button', { name: /Bấm lần nữa để xóa Cache|Tap again to Clear Cache/i })
        ).toBeDefined();

        // Step 2 click: executes pwaController.clearCache while keeping schedule data intact
        fireEvent.click(
            screen.getByRole('button', { name: /Bấm lần nữa để xóa Cache|Tap again to Clear Cache/i })
        );
        expect(clearCacheSpy).toHaveBeenCalledTimes(1);
        expect(useScheduleStore.getState().data?.allCourses).toHaveLength(1);
    });

    it('4. Info tab opens Period Standards and Changelog modals on demand and closes with Escape', () => {
        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        // Switch to Tab 3 (Info)
        const infoTab = screen.getByRole('tab', { name: /Thông tin|About & Info/i });
        fireEvent.click(infoTab);

        // Verify updated official contact links
        expect(screen.getByRole('link', { name: /Email/i }).getAttribute('href')).toBe(
            'mailto:tdyphan@gmail.com'
        );
        expect(screen.getByRole('link', { name: /GitHub/i }).getAttribute('href')).toBe(
            'https://github.com/rinaheart/tdytime'
        );
        expect(screen.getByRole('link', { name: /Web/i }).getAttribute('href')).toBe(
            'https://time.tdy.io.vn/'
        );

        // Open Period Standards modal
        const periodsTrigger = screen.getByRole('button', {
            name: /Quy chuẩn thời gian tiết giảng|Standard Period Times/i,
        });
        fireEvent.click(periodsTrigger);
        expect(screen.getByRole('dialog')).toBeDefined();
        expect(screen.getByText(/07:00 - 07:45/)).toBeDefined();
        expect(screen.getByText(/10:40 - 11:25/)).toBeDefined();
        expect(screen.getByText(/18:50 - 19:35/)).toBeDefined();
        expect(screen.queryByText(/Tiết 10|Period 10/i)).toBeNull();

        // Close with Escape
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();

        // Open Changelog modal
        const changelogTrigger = screen.getByRole('button', {
            name: /Changelog/i,
        });
        fireEvent.click(changelogTrigger);
        expect(screen.getByRole('dialog')).toBeDefined();
    });

    it('5. CourseTypeCard Reset emits courseTypeReset toast and common.cancel resolves to Hủy/Cancel without duplicate override', async () => {
        const i18n = (await import('@/i18n/config')).default;
        expect(i18n.t('common.cancel', { lng: 'vi' })).toBe('Hủy');
        expect(i18n.t('common.cancel', { lng: 'en' })).toBe('Cancel');
        expect(i18n.t('common.back', { lng: 'vi' })).toBe('Quay lại');

        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>,
        );

        const coursesTab = screen.getByRole('tab', { name: /Môn học|Courses/i });
        fireEvent.click(coursesTab);

        const resetButtons = screen.getAllByRole('button', { name: /Mặc định|Default|Reset/i });
        // Second Reset button belongs to CourseTypeCard
        fireEvent.click(resetButtons[resetButtons.length - 1]);

        const toast = useUIStore.getState().toast;
        expect(toast?.type).toBe('success');
        expect(toast?.message).toMatch(/phân loại mặc định|course types to default/i);
    });

    it('6. Simplifies Settings header (no Management/subtitle), omits duplicated Appearance & Upload cards, and keeps Schedule Diff trigger when present', async () => {
        const i18nModule = await import('@/i18n/config');
        await i18nModule.loadLanguage('en');
        expect(i18nModule.default.t('settings.title', { lng: 'vi' })).toBe('Cài đặt');
        expect(i18nModule.default.t('settings.title', { lng: 'en' })).toBe('Settings');

        useScheduleStore.setState({
            lastScheduleDiff: {
                id: 'diff-1',
                comparedAt: Date.now(),
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                previousExtractedDate: '2026-12-01',
                nextExtractedDate: '2026-12-13',
                periodDelta: 2,
                entries: [
                    {
                        id: 'e1',
                        kind: 'added',
                        changedFields: [],
                        before: null,
                        sortTs: Date.now(),
                        effectiveTs: Date.now(),
                        after: {
                            dateStr: '15/12/2026',
                            dayOfWeek: 'Thứ 3',
                            weekIdx: 0,
                            weekRange: '14/12/2026 - 20/12/2026',
                            shift: 'morning',
                            timeSlot: '1-2',
                            timeRangeStr: '07:00 - 08:30',
                            periodCount: 2,
                            courseCode: 'KTYH101',
                            courseName: 'Hóa sinh lâm sàng nâng cao',
                            className: 'Y4A',
                            group: 'N1',
                            room: 'P.201',
                            teacher: 'TS. Nguyễn Văn A',
                            type: CourseType.LT,
                            startTs: Date.now(),
                            endTs: Date.now() + 5400000,
                            isMainTeacher: true,
                        },
                    },
                ],
            },
        });

        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        const heading = screen.getByRole('heading', { level: 1 });
        expect(heading.textContent?.trim()).toMatch(/^(Cài đặt|Settings)$/);

        // Subtitle and duplicated header controls must not be present
        expect(screen.queryByText(/Tùy chỉnh học phần|Customize courses/i)).toBeNull();
        expect(screen.queryByRole('group', { name: /Giao diện|Appearance/i })).toBeNull();
        expect(screen.queryByRole('button', { name: /Nạp dữ liệu|Load Data/i })).toBeNull();

        // Schedule Diff review trigger remains accessible when a diff exists
        const diffBtn = screen.getByRole('button', { name: /Thay đổi lịch gần nhất|Recent schedule changes/i });
        expect(diffBtn).toBeDefined();
        fireEvent.click(diffBtn);
        expect(useScheduleStore.getState().isDiffReviewOpen).toBe(true);
    });
});

