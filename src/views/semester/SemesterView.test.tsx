import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import SemesterView from './SemesterView';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { buildScheduleIndex } from '@/core/schedule/schedule.index';
import { CourseType, type ScheduleData, type WeekSchedule, type CourseSession } from '@/core/schedule/schedule.types';
import { DAYS_OF_WEEK } from '@/core/constants';

const createEmptyDays = (): WeekSchedule['days'] => {
    const days: WeekSchedule['days'] = {};
    for (const d of DAYS_OF_WEEK) {
        days[d] = { morning: [], afternoon: [], evening: [] };
    }
    return days;
};

describe('SemesterView — Offscreen Week LazyRender & Current Jump (BUG-05)', () => {
    const originalIO = globalThis.IntersectionObserver;

    beforeEach(() => {
        vi.useFakeTimers();
        // Stub IntersectionObserver that never fires intersecting (simulating far offscreen weeks)
        globalThis.IntersectionObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
            takeRecords() { return []; }
            root = null;
            rootMargin = '';
            thresholds = [];
        } as unknown as typeof IntersectionObserver;
    });

    afterEach(() => {
        vi.useRealTimers();
        globalThis.IntersectionObserver = originalIO;
        useScheduleStore.setState({
            data: null,
            sessionsIndex: [],
            semesterBounds: null,
            abbreviations: {},
            isMockEnabled: false,
            mockState: null,
        });
    });

    it('keeps #week-card-N mounted outside LazyRender and renders + scrolls to deep offscreen current week when clicking Current', () => {
        // Set "today" into Week 11 (index 10): 16/11/2026 - 22/11/2026
        vi.setSystemTime(new Date(2026, 10, 18, 9, 0, 0));

        const weeks: WeekSchedule[] = Array.from({ length: 12 }, (_, idx) => {
            const start = new Date(2026, 8, 7 + idx * 7);
            const end = new Date(2026, 8, 13 + idx * 7);
            const fmt = (d: Date) =>
                `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
            const days = createEmptyDays();
            const session: CourseSession = {
                id: `CS${idx}-Monday-1-3`,
                courseCode: `CS${100 + idx}`,
                courseName: `Môn học tuần ${idx + 1}`,
                group: 'Nhóm 1',
                className: 'CNTT1',
                room: 'A101',
                timeSlot: '1-3',
                periodCount: 3,
                teacher: 'TS. Nguyễn Văn A',
                type: CourseType.LT,
                dayOfWeek: 'Monday',
                sessionTime: 'morning',
            };
            days['Monday'].morning.push(session);
            return {
                weekNumber: idx + 1,
                dateRange: `${fmt(start)} - ${fmt(end)}`,
                days,
            };
        });

        const data: ScheduleData = {
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks,
            allCourses: [],
        };

        const sessionsIndex = buildScheduleIndex(data);
        useScheduleStore.setState({
            data,
            sessionsIndex,
            semesterBounds: {
                start: sessionsIndex[0].startTs,
                end: sessionsIndex[sessionsIndex.length - 1].endTs,
            },
            abbreviations: {},
            isMockEnabled: false,
            mockState: null,
        });

        render(
            <MemoryRouter>
                <SemesterView />
            </MemoryRouter>,
        );

        // Outer anchor exists immediately in DOM even though IntersectionObserver never intersected
        const deepCard = document.getElementById('week-card-10');
        expect(deepCard).not.toBeNull();
        const scrollSpy = vi.fn();
        deepCard!.scrollIntoView = scrollSpy;

        const currentBtn = screen.getByRole('button', { name: /^Hiện tại$|^Current$/i });
        fireEvent.click(currentBtn);

        act(() => {
            vi.advanceTimersByTime(100);
        });

        expect(scrollSpy).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Môn học tuần 11')).toBeDefined();
    });
});
