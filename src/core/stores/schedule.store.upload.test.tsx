import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import '@/i18n/config';
import { useScheduleStore } from './schedule.store';
import { useUIStore } from './ui.store';
import { Toast } from '@/ui/primitives/Toast';
import WelcomeView from '@/views/welcome/WelcomeView';
import { STORAGE_KEYS } from '@/core/config/constants';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';

vi.mock('@/core/utils/idb', () => ({
    get: vi.fn(async () => []),
    set: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined),
}));

const validSchedule: ScheduleData = {
    metadata: {
        teacher: 'TS. Hợp Lệ',
        semester: '1',
        academicYear: '2026-2027',
        extractedDate: '2026-09-01T00:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '07/09/2026 - 13/09/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            id: 'M1',
                            courseCode: 'IT101',
                            courseName: 'Tin học cơ sở',
                            className: '26A',
                            group: '01',
                            room: 'A101',
                            timeSlot: '1-3',
                            periodCount: 3,
                            teacher: 'TS. Hợp Lệ',
                            type: CourseType.LT,
                            dayOfWeek: 'Monday',
                            sessionTime: 'morning',
                            dateStr: '07/09/2026',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    allCourses: [],
};

describe('P0.5 — Upload Lifecycle Hardening & Root Toast (Scenario 7)', () => {
    const mockT = (key: string) => key;

    beforeEach(() => {
        localStorage.clear();
        useScheduleStore.setState({
            data: null,
            metrics: null,
            sessionsIndex: [],
            abbreviations: {},
            overrides: {},
            historyList: [],
            error: null,
            isProcessing: false,
            isInitialized: true,
        });
        useUIStore.setState({ toast: { message: null, type: 'success' } });
        vi.restoreAllMocks();
    });

    it('rejects JSON with empty weeks array without crashing and guarantees isProcessing: false', async () => {
        const emptyWeeksJson = JSON.stringify({
            metadata: { teacher: 'Empty Weeks' },
            weeks: [],
        });

        const ok = await useScheduleStore.getState().handleFileUpload(emptyWeeksJson, mockT, 'vi');

        expect(ok).toBe(false);
        expect(useScheduleStore.getState().isProcessing).toBe(false);
        expect(useScheduleStore.getState().error).toBe('error.invalidStructure');
        expect(useScheduleStore.getState().data).toBeNull();
    });

    it('rejects oversized (>2MB) pasted payload cleanly', async () => {
        const oversized = 'A'.repeat(2 * 1024 * 1024 + 10);
        const ok = await useScheduleStore.getState().handleFileUpload(oversized, mockT, 'vi');

        expect(ok).toBe(false);
        expect(useScheduleStore.getState().isProcessing).toBe(false);
        expect(useScheduleStore.getState().error).toBe('upload.errors.fileTooLarge');
    });

    it('preserves previously valid schedule and resets isProcessing when localStorage throws QuotaExceededError', async () => {
        // First load a valid schedule
        const firstOk = await useScheduleStore.getState().handleFileUpload(JSON.stringify(validSchedule), mockT, 'vi');
        expect(firstOk).toBe(true);
        expect(useScheduleStore.getState().data?.metadata.teacher).toBe('TS. Hợp Lệ');

        // Now simulate QuotaExceededError on next upload.
        // Resolve the actual owner of `setItem` (own property vs prototype) so this spy
        // intercepts both JSDOM's Storage Proxy and Node 26's MemoryStorage polyfill.
        const quotaErr = new Error('The quota has been exceeded.');
        quotaErr.name = 'QuotaExceededError';
        const storageTarget = Object.prototype.hasOwnProperty.call(localStorage, 'setItem')
            ? localStorage
            : (Object.getPrototypeOf(localStorage) as Storage);
        const setItemSpy = vi.spyOn(storageTarget, 'setItem').mockImplementation(() => {
            throw quotaErr;
        });

        const nextSchedule: ScheduleData = {
            ...validSchedule,
            metadata: { ...validSchedule.metadata, teacher: 'TS. Bị Tràn Bộ Nhớ' },
        };
        const secondOk = await useScheduleStore.getState().handleFileUpload(JSON.stringify(nextSchedule), mockT, 'vi');

        expect(setItemSpy).toHaveBeenCalled();
        setItemSpy.mockRestore();

        expect(secondOk).toBe(false);
        expect(useScheduleStore.getState().isProcessing).toBe(false);
        expect(useScheduleStore.getState().error).toBe('error.storageQuotaExceeded');
        // Previous valid data in memory AND localStorage must remain intact
        expect(useScheduleStore.getState().data?.metadata.teacher).toBe('TS. Hợp Lệ');
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).toContain('TS. Hợp Lệ');
    });

    it('does NOT falsely navigate to /today on invalid upload when forceUpload=true with existing data, and root Toast renders on /', async () => {
        useScheduleStore.setState({ data: validSchedule, isInitialized: true });

        render(
            <MemoryRouter initialEntries={[{ pathname: '/', state: { forceUpload: true } }]}>
                <Routes>
                    <Route path="/" element={<WelcomeView />} />
                    <Route path="/today" element={<div>TODAY_VIEW_MARKER</div>} />
                </Routes>
                <Toast />
            </MemoryRouter>
        );

        // Open paste area and submit invalid JSON { weeks: [], metadata: {} }
        const pasteToggle = screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i });
        fireEvent.click(pasteToggle);

        const textarea = screen.getByRole('textbox');
        fireEvent.change(textarea, {
            target: { value: JSON.stringify({ metadata: { teacher: 'Bad' }, weeks: [] }) },
        });

        const saveBtn = screen.getByRole('button', { name: /Lưu|Save/i });
        fireEvent.click(saveBtn);

        // Must stay on WelcomeView, NOT navigate to /today, and render error Toast on /
        await waitFor(() => {
            expect(screen.getByRole('alert')).toBeDefined();
        });
        expect(screen.queryByText('TODAY_VIEW_MARKER')).toBeNull();
        expect(useScheduleStore.getState().isProcessing).toBe(false);
    });
});
