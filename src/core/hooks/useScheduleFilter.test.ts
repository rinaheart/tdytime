import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useScheduleFilter } from './useScheduleFilter';
import { useScheduleStore } from '../stores/schedule.store';
import { CourseType } from '../schedule/schedule.types';

describe('useScheduleFilter — Clock Sync, Time Boundaries & SessionTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        useScheduleStore.setState({
            sessionsIndex: [],
            semesterBounds: null,
            isMockEnabled: false,
            mockState: null,
        });
    });

    it('uses local setHours(23,59,59,999) for isAfterSemester and updates automatically across midnight', () => {
        // Local wall-clock: semester ends on 2026-06-01
        const semesterEnd = new Date(2026, 5, 1, 16, 0, 0).getTime();
        const semesterStart = new Date(2026, 0, 12, 7, 0, 0).getTime();

        useScheduleStore.setState({
            semesterBounds: { start: semesterStart, end: semesterEnd },
            isMockEnabled: false,
            mockState: null,
        });

        // 23:30:00 local on the final day -> still within semester
        vi.setSystemTime(new Date(2026, 5, 1, 23, 30, 0));
        const { result } = renderHook(() => useScheduleFilter());

        expect(result.current.isAfterSemester).toBe(false);
        expect(result.current.isBeforeSemester).toBe(false);

        // Advance past midnight into 2026-06-02 00:05:00 local -> now AFTER semester without remount
        act(() => {
            vi.advanceTimersByTime(35 * 60 * 1000);
        });

        expect(result.current.isAfterSemester).toBe(true);
    });

    it('includes sessionTime in hasActiveFilters and filters sessionsIndex entries properly', () => {
        vi.setSystemTime(new Date(2026, 2, 2, 9, 0, 0));
        const { result } = renderHook(() => useScheduleFilter());

        expect(result.current.hasActiveFilters).toBe(false);

        act(() => {
            result.current.setFilters((prev) => ({ ...prev, sessionTime: 'afternoon' }));
        });

        expect(result.current.hasActiveFilters).toBe(true);
        expect(
            result.current.filterFn({
                id: 's1',
                courseCode: 'CS101',
                courseName: 'Algorithms',
                type: CourseType.LT,
                group: '1',
                className: 'CS01',
                room: 'A101',
                timeSlot: '6-8',
                periodCount: 3,
                teacher: 'Nguyễn Văn A',
                sessionTime: 'afternoon',
                dayOfWeek: 'Monday',
            }),
        ).toBe(true);
        expect(
            result.current.filterFn({
                id: 's2',
                courseCode: 'CS101',
                courseName: 'Algorithms',
                type: CourseType.LT,
                group: '1',
                className: 'CS01',
                room: 'A101',
                timeSlot: '1-3',
                periodCount: 3,
                teacher: 'Nguyễn Văn A',
                sessionTime: 'morning',
                dayOfWeek: 'Monday',
            }),
        ).toBe(false);
    });
});
