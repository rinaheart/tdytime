import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTodayData } from './useTodayData';
import { useScheduleStore } from '@/core/stores/schedule.store';
import type { FlatSession } from '@/core/schedule/schedule.index';

// Mock the Zustand store
vi.mock('@/core/stores/schedule.store', () => ({
    useScheduleStore: vi.fn(),
}));

// Mock i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string, vars: unknown) => `${key}${vars && typeof vars === 'object' && 'name' in vars ? '_' + (vars as {name: string}).name : ''}` }),
}));

// Mock useShallow to just return the selector
vi.mock('zustand/react/shallow', () => ({
    useShallow: (fn: unknown) => fn,
}));

vi.mock('@/core/schedule/schedule.utils', async (importOriginal) => {
    const mod = await importOriginal<Record<string, unknown>>();
    return {
        ...mod,
        isCurrentWeek: () => true,
    };
});

const defaultState = {
    sessionsIndex: [{ id: 'dummy', startTs: 0, endTs: 0, weekIdx: 1, dayIdx: 0, teacher: 'John Doe', periodCount: 1 }] as FlatSession[],
    semesterBounds: { start: new Date(2024, 0, 10, 7, 0, 0).getTime(), end: new Date(2024, 5, 1, 17, 0, 0).getTime() },
    mockState: null as { startTimeLocal: number; startTimeMock: number; multiplier: number } | null,
    isMockEnabled: false,
    data: { metadata: { teacher: 'John Doe' }, weeks: [] as { dateRange: string; isCurrentWeek: boolean }[] }
};

describe('useTodayData', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.resetAllMocks();
    });

    it('returns BEFORE_SEMESTER when time is before semester start', () => {
        const mockTime = new Date('2024-01-01T10:00:00Z').getTime();
        vi.setSystemTime(mockTime);

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(defaultState) : defaultState;
        });

        const { result } = renderHook(() => useTodayData());

        expect(result.current.displayState).toBe('BEFORE_SEMESTER');
        expect(result.current.isBeforeSemester).toBe(true);
    });

    it('returns AFTER_SEMESTER when time is past semester end', () => {
        const mockTime = new Date('2024-06-02T10:00:00Z').getTime();
        vi.setSystemTime(mockTime);

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(defaultState) : defaultState;
        });

        const { result } = renderHook(() => useTodayData());

        expect(result.current.displayState).toBe('AFTER_SEMESTER');
        expect(result.current.isSemesterOver).toBe(true);
    });

    it('correctly categorizes live and pending sessions today', () => {
        const mockTime = new Date('2024-03-04T09:00:00+07:00').getTime(); // 9 AM
        vi.setSystemTime(mockTime);

        const mockSessions = [
            {
                id: 's1',
                weekIdx: 1,
                dayIdx: 0,
                startTs: new Date('2024-03-04T07:00:00+07:00').getTime(), // 7 AM - 9:30 AM
                endTs: new Date('2024-03-04T09:30:00+07:00').getTime(),
                teacher: 'John Doe',
                periodCount: 3,
            },
            {
                id: 's2',
                weekIdx: 1,
                dayIdx: 0,
                startTs: new Date('2024-03-04T13:00:00+07:00').getTime(), // 1 PM - 3 PM
                endTs: new Date('2024-03-04T15:00:00+07:00').getTime(),
                teacher: 'John Doe',
                periodCount: 3,
            }
        ] as FlatSession[];

        const state = {
            ...defaultState,
            sessionsIndex: mockSessions,
            data: {
                metadata: { teacher: 'John Doe' },
                weeks: [{
                    dateRange: '04/03/2024 - 10/03/2024',
                    isCurrentWeek: true
                }]
            }
        };

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(state) : state;
        });

        const { result } = renderHook(() => useTodayData());

        expect(result.current.displayState).toBe('HAS_SESSIONS');
        expect(result.current.todaySessions).toHaveLength(2);
        expect(result.current.todaySessions[0].status).toBe('LIVE');
        expect(result.current.todaySessions[1].status).toBe('PENDING');
        expect(result.current.totalPeriods).toBe(6);
    });

    it('ignores mockState when isMockEnabled is false', () => {
        const realTime = new Date(2024, 2, 4, 9, 0, 0).getTime();
        vi.setSystemTime(realTime);

        const futureMockTime = new Date(2024, 6, 15, 14, 0, 0).getTime();
        const state = {
            ...defaultState,
            isMockEnabled: false,
            mockState: { startTimeLocal: realTime, startTimeMock: futureMockTime, multiplier: 10 },
        };

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(state) : state;
        });

        const { result } = renderHook(() => useTodayData());
        expect(result.current.now.getTime()).toBe(realTime);
        expect(result.current.displayState).not.toBe('AFTER_SEMESTER');
    });

    it('treats 23:30 local on last semester day as within semester and 00:05 next local day as AFTER_SEMESTER', () => {
        vi.setSystemTime(new Date(2024, 5, 1, 23, 30, 0));

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(defaultState) : defaultState;
        });

        const { result } = renderHook(() => useTodayData());
        expect(result.current.displayState).not.toBe('AFTER_SEMESTER');

        vi.setSystemTime(new Date(2024, 5, 2, 0, 5, 0));
        act(() => {
            window.dispatchEvent(new Event('focus'));
        });
        expect(result.current.displayState).toBe('AFTER_SEMESTER');
    });

    it('skips co-teacher sessions in nextTeaching and evaluates isWeekEmpty using isMainTeacher', () => {
        const nowTime = new Date(2024, 2, 4, 9, 0, 0).getTime();
        vi.setSystemTime(nowTime);

        const mockSessions = [
            {
                id: 'co-teacher-today',
                weekIdx: 1,
                dayIdx: 0,
                startTs: new Date(2024, 2, 4, 13, 0, 0).getTime(),
                endTs: new Date(2024, 2, 4, 15, 0, 0).getTime(),
                teacher: 'Trần Thị B',
                periodCount: 3,
            },
            {
                id: 'co-teacher-tue',
                weekIdx: 1,
                dayIdx: 1,
                startTs: new Date(2024, 2, 5, 7, 0, 0).getTime(),
                endTs: new Date(2024, 2, 5, 9, 30, 0).getTime(),
                teacher: 'Trần Thị B',
                periodCount: 3,
            },
            {
                id: 'main-teacher-wed',
                weekIdx: 1,
                dayIdx: 2,
                startTs: new Date(2024, 2, 6, 7, 0, 0).getTime(),
                endTs: new Date(2024, 2, 6, 9, 30, 0).getTime(),
                teacher: 'John Doe',
                periodCount: 3,
            },
        ] as FlatSession[];

        const state = {
            ...defaultState,
            sessionsIndex: mockSessions,
            data: {
                metadata: { teacher: 'John Doe' },
                weeks: [{ dateRange: '04/03/2024 - 10/03/2024', isCurrentWeek: true }],
            },
        };

        (useScheduleStore as unknown as ReturnType<typeof vi.fn>).mockImplementation((selector: (state: typeof defaultState) => unknown) => {
            return typeof selector === 'function' ? selector(state) : state;
        });

        const { result } = renderHook(() => useTodayData());
        expect(result.current.isWeekEmpty).toBe(false);
        expect(result.current.nextTeaching?.dayIdx).toBe(2);
        expect(result.current.nextTeaching?.sessions).toHaveLength(1);
        expect(result.current.nextTeaching?.sessions[0].id).toBe('main-teacher-wed');
    });
});
