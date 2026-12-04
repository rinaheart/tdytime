import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@/i18n/config';
import ScheduleDiffModal from './ScheduleDiffModal';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useUIStore } from '@/core/stores/ui.store';
import { STORAGE_KEYS } from '@/core/config/constants';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';
import type { ScheduleDiffReport } from '@/core/schedule';

vi.mock('@/core/utils/idb', () => ({
    get: vi.fn(async () => []),
    set: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined),
}));

const baseSchedule: ScheduleData = {
    metadata: {
        teacher: 'TS. Nguyễn Văn A',
        semester: '1',
        academicYear: '2026-2027',
        extractedDate: '2026-09-01T00:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            // Past week relative to any 2026-12+ date
            dateRange: '07/09/2026 - 13/09/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            id: 'CS101-Mon-1-3',
                            courseCode: 'CS101',
                            courseName: 'Giải phẫu học',
                            group: 'Nhóm 1',
                            className: 'Y4A',
                            room: 'P.101',
                            timeSlot: '1-3',
                            periodCount: 3,
                            teacher: 'TS. Nguyễn Văn A',
                            type: CourseType.LT,
                            dayOfWeek: 'Monday',
                            sessionTime: 'morning',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
        {
            weekNumber: 2,
            // Far future week so it is always "upcoming"
            dateRange: '11/01/2027 - 17/01/2027',
            days: {
                Tuesday: {
                    morning: [
                        {
                            id: 'CS201-Tue-1-3',
                            courseCode: 'CS201',
                            courseName: 'Sinh lý bệnh',
                            group: 'Nhóm 2',
                            className: 'Y4B',
                            room: 'P.201',
                            timeSlot: '1-3',
                            periodCount: 3,
                            teacher: 'TS. Nguyễn Văn A',
                            type: CourseType.LT,
                            dayOfWeek: 'Tuesday',
                            sessionTime: 'morning',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    allCourses: [],
    overrides: { CS201: CourseType.TH },
};

const updatedSameSemesterSchedule: ScheduleData = {
    ...baseSchedule,
    metadata: {
        ...baseSchedule.metadata,
        extractedDate: '2026-12-03T08:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '07/09/2026 - 13/09/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            ...baseSchedule.weeks[0].days.Monday.morning[0],
                            room: 'P.199', // Past week room change
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
        {
            weekNumber: 2,
            dateRange: '11/01/2027 - 17/01/2027',
            days: {
                Tuesday: {
                    morning: [
                        {
                            ...baseSchedule.weeks[1].days.Tuesday.morning[0],
                            room: 'P.505', // Upcoming room change
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
                Wednesday: {
                    morning: [
                        {
                            id: 'CS301-Wed-1-2',
                            courseCode: 'CS301',
                            courseName: 'Dược lý học',
                            group: 'Nhóm 1',
                            className: 'Y4A',
                            room: 'P.303',
                            timeSlot: '1-2',
                            periodCount: 2,
                            teacher: 'TS. Nguyễn Văn A',
                            type: CourseType.LT,
                            dayOfWeek: 'Wednesday',
                            sessionTime: 'morning',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    // Fresh UMS export has no overrides — should inherit CS201: TH on confirm!
    overrides: undefined,
};

describe('ScheduleDiffModal & store preview/confirm/review workflow', () => {
    const mockT = (key: string) => key;

    beforeEach(() => {
        localStorage.clear();
        useScheduleStore.setState({
            data: baseSchedule,
            metrics: null,
            sessionsIndex: [],
            abbreviations: {},
            overrides: { CS201: CourseType.TH },
            pendingImport: null,
            lastScheduleDiff: null,
            isDiffReviewOpen: false,
            historyList: [],
            error: null,
            isProcessing: false,
            isInitialized: true,
        });
        useUIStore.setState({ toast: { message: null, type: 'success' } });
        vi.restoreAllMocks();
    });

    it('opens preview modal without overwriting active schedule, switches scope, and cancels cleanly', async () => {
        const onApplied = vi.fn();
        const outcome = await useScheduleStore
            .getState()
            .prepareOrApplyUpload(JSON.stringify(updatedSameSemesterSchedule), mockT, 'vi', onApplied);

        expect(outcome).toBe('pending_diff');
        expect(onApplied).not.toHaveBeenCalled();
        // Active schedule is still unchanged
        expect(useScheduleStore.getState().data?.weeks[1].days.Tuesday.morning[0].room).toBe('P.201');

        render(<ScheduleDiffModal />);

        // Header shows main teacher on its own line and HK1 (2026-2027) · dd/MM/yyyy HH:mm
        expect(screen.getByText('TS. Nguyễn Văn A')).toBeDefined();
        expect(screen.getByText(/HK1 \(2026-2027\)/)).toBeDefined();
        expect(screen.getByText(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/)).toBeDefined();

        // Default upcoming scope shows CS201 (P.201 -> P.505) and CS301 added, hides past CS101 (P.199)
        const courseEl = screen.getByText('Dược lý học');
        expect(courseEl.className).toContain('truncate');
        expect(screen.getByText('Y4A (N1)').className).toContain('whitespace-nowrap');
        expect(screen.getByText('T3 12/01/27')).toBeDefined();
        expect(screen.getByText('T4 13/01/27')).toBeDefined();
        expect(screen.getByText('Tiết 1-2')).toBeDefined();
        expect(screen.getByText('P.303')).toBeDefined();
        expect(screen.getByText(/Sinh lý bệnh/i)).toBeDefined();
        expect(screen.getByText(/P\.505/i)).toBeDefined();
        expect(screen.queryByText(/P\.199/i)).toBeNull();

        // Switch to Full semester scope -> past CS101 room change becomes visible
        fireEvent.click(screen.getByRole('tab', { name: /Toàn bộ học kỳ|Full semester/i }));
        expect(screen.getByText(/P\.199/i)).toBeDefined();
        expect(screen.getByText('T2 07/09/26')).toBeDefined();

        // Cancel keeps old schedule intact
        fireEvent.click(screen.getByRole('button', { name: /Giữ lịch cũ|Keep current/i }));
        expect(useScheduleStore.getState().pendingImport).toBeNull();
        expect(useScheduleStore.getState().data?.weeks[1].days.Tuesday.morning[0].room).toBe('P.201');
        expect(onApplied).not.toHaveBeenCalled();
    });

    it('commits new schedule on confirm, preserves LT/TH overrides, persists lastScheduleDiff, and supports reopening review modal', async () => {
        const onApplied = vi.fn();
        await useScheduleStore
            .getState()
            .prepareOrApplyUpload(JSON.stringify(updatedSameSemesterSchedule), mockT, 'vi', onApplied);

        render(<ScheduleDiffModal />);

        fireEvent.click(screen.getByRole('button', { name: /Áp dụng lịch mới|Apply new schedule/i }));

        await waitFor(() => {
            expect(onApplied).toHaveBeenCalledTimes(1);
        });

        const state = useScheduleStore.getState();
        expect(state.pendingImport).toBeNull();
        expect(state.data?.weeks[1].days.Tuesday.morning[0].room).toBe('P.505');
        // Preserved manual TH override for CS201!
        expect(state.overrides.CS201).toBe(CourseType.TH);
        // Persisted lastScheduleDiff to store & localStorage
        expect(state.lastScheduleDiff).not.toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.lastScheduleDiff)).not.toBeNull();

        // Reopen in read-only review mode and clear record
        useScheduleStore.getState().openDiffReview();
        await waitFor(() => {
            expect(screen.getByText(/Thay đổi lịch gần nhất|Latest Schedule Changes/i)).toBeDefined();
        });

        fireEvent.click(screen.getByRole('button', { name: /Xóa bản ghi|Clear record/i }));
        expect(useScheduleStore.getState().lastScheduleDiff).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.lastScheduleDiff)).toBeNull();
    });

    it('shows info toast, keeps current schedule, skips diff modal, and preserves prior lastScheduleDiff when incoming schedule has zero differences', async () => {
        // Seed an active schedule in localStorage and a prior genuine diff record
        const activeSnapshot = JSON.stringify(baseSchedule);
        localStorage.setItem(STORAGE_KEYS.activeSchedule, activeSnapshot);

        const priorDiffReport: ScheduleDiffReport = {
            id: 'diff-prior-real-change',
            comparedAt: 1764000000000,
            teacher: baseSchedule.metadata.teacher,
            semester: baseSchedule.metadata.semester,
            academicYear: baseSchedule.metadata.academicYear,
            previousExtractedDate: '2026-08-25T00:00:00.000Z',
            nextExtractedDate: '2026-09-01T00:00:00.000Z',
            entries: [
                {
                    id: 'modified:prior',
                    kind: 'modified',
                    changedFields: ['room'],
                    sortTs: 1799712000000,
                    effectiveTs: 1799721000000,
                    before: {
                        dateStr: '12/01/2027',
                        dayOfWeek: 'Tuesday',
                        weekIdx: 2,
                        weekRange: '11/01/2027 - 17/01/2027',
                        shift: 'morning',
                        timeSlot: '1-3',
                        timeRangeStr: '07:00 - 09:30',
                        periodCount: 3,
                        courseCode: 'CS201',
                        courseName: 'Sinh lý bệnh',
                        className: 'Y4B',
                        group: 'Nhóm 2',
                        room: 'P.100',
                        teacher: 'TS. Nguyễn Văn A',
                        type: CourseType.LT,
                        startTs: 1799712000000,
                        endTs: 1799721000000,
                        isMainTeacher: true,
                    },
                    after: {
                        dateStr: '12/01/2027',
                        dayOfWeek: 'Tuesday',
                        weekIdx: 2,
                        weekRange: '11/01/2027 - 17/01/2027',
                        shift: 'morning',
                        timeSlot: '1-3',
                        timeRangeStr: '07:00 - 09:30',
                        periodCount: 3,
                        courseCode: 'CS201',
                        courseName: 'Sinh lý bệnh',
                        className: 'Y4B',
                        group: 'Nhóm 2',
                        room: 'P.201',
                        teacher: 'TS. Nguyễn Văn A',
                        type: CourseType.LT,
                        startTs: 1799712000000,
                        endTs: 1799721000000,
                        isMainTeacher: true,
                    },
                },
            ],
            periodDelta: 0,
        };
        const priorDiffSerialized = JSON.stringify(priorDiffReport);
        localStorage.setItem(STORAGE_KEYS.lastScheduleDiff, priorDiffSerialized);
        useScheduleStore.setState({ lastScheduleDiff: priorDiffReport });

        // Re-exported identical schedule with a newer extractedDate timestamp
        const reExportedIdentical: ScheduleData = {
            ...baseSchedule,
            metadata: {
                ...baseSchedule.metadata,
                extractedDate: '2026-12-03T15:00:00.000Z',
            },
        };

        const onApplied = vi.fn();
        const outcome = await useScheduleStore
            .getState()
            .prepareOrApplyUpload(JSON.stringify(reExportedIdentical), mockT, 'vi', onApplied);

        expect(outcome).toBe('no_changes');
        expect(onApplied).not.toHaveBeenCalled();

        const state = useScheduleStore.getState();
        // Modal must not open
        expect(state.pendingImport).toBeNull();
        expect(state.isDiffReviewOpen).toBe(false);
        // Active schedule kept untouched (original extractedDate & localStorage snapshot preserved)
        expect(state.data?.metadata.extractedDate).toBe('2026-09-01T00:00:00.000Z');
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).toBe(activeSnapshot);
        // Prior real diff record is NOT overwritten or cleared
        expect(state.lastScheduleDiff?.id).toBe('diff-prior-real-change');
        expect(localStorage.getItem(STORAGE_KEYS.lastScheduleDiff)).toBe(priorDiffSerialized);
        // Info toast shown to inform user
        expect(useUIStore.getState().toast).toEqual({
            message: 'scheduleDiff.noChangesToast',
            type: 'info',
        });

        const { container } = render(<ScheduleDiffModal />);
        expect(container.firstChild).toBeNull();
    });

    it('skips diff preview and applies immediately when semester or teacher differs', async () => {
        const nextSemester: ScheduleData = {
            ...updatedSameSemesterSchedule,
            metadata: {
                ...updatedSameSemesterSchedule.metadata,
                semester: '2',
            },
        };
        const onApplied = vi.fn();
        const outcome = await useScheduleStore
            .getState()
            .prepareOrApplyUpload(JSON.stringify(nextSemester), mockT, 'vi', onApplied);

        expect(outcome).toBe('applied');
        expect(onApplied).toHaveBeenCalledTimes(1);
        expect(useScheduleStore.getState().pendingImport).toBeNull();
        expect(useScheduleStore.getState().data?.metadata.semester).toBe('2');
    });
});
