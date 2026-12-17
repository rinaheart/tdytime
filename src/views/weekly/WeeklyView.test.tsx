import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import WeeklyView from './WeeklyView';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { buildScheduleIndex } from '@/core/schedule/schedule.index';
import { CourseType, type ScheduleData, type WeekSchedule, type CourseSession } from '@/core/schedule/schedule.types';
import { DAYS_OF_WEEK } from '@/core/constants';

const makeWeek = (weekNumber: number, dateRange: string): WeekSchedule => {
    const days: WeekSchedule['days'] = {};
    for (const d of DAYS_OF_WEEK) {
        days[d] = { morning: [], afternoon: [], evening: [] };
    }
    const session: CourseSession = {
        id: `CS${weekNumber}-Monday-1-3`,
        courseCode: `CS${weekNumber}`,
        courseName: `Môn tuần ${weekNumber}`,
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
    return { weekNumber, dateRange, days };
};

describe('WeeklyView & WeekNavigation — Gap Week Recovery (BUG-06)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        useScheduleStore.setState({
            data: null,
            sessionsIndex: [],
            semesterBounds: null,
            currentWeekIndex: 0,
            maxWeekIdx: -1,
            abbreviations: {},
            isMockEnabled: false,
            mockState: null,
        });
    });

    it('keeps WeekNavigation interactive on gap weeks (currentWeekIndex === -1) and jumps to closest adjacent scheduled week', () => {
        // "Today" is 16/09/2026 (gap week between Week 1 and Week 2)
        vi.setSystemTime(new Date(2026, 8, 16, 9, 0, 0));

        const data: ScheduleData = {
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [
                makeWeek(1, '07/09/2026 - 13/09/2026'),
                makeWeek(2, '21/09/2026 - 27/09/2026'),
                makeWeek(3, '28/09/2026 - 04/10/2026'),
            ],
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
            currentWeekIndex: -1,
            maxWeekIdx: 3,
            abbreviations: {},
            isMockEnabled: false,
            mockState: null,
        });

        render(
            <MemoryRouter>
                <WeeklyView />
            </MemoryRouter>,
        );

        // WeekNavigation MUST still render even when currentWeekIndex === -1
        const prevBtn = screen.getByRole('button', { name: 'Previous Week' }) as HTMLButtonElement;
        const nextBtn = screen.getByRole('button', { name: 'Next Week' }) as HTMLButtonElement;
        expect(prevBtn.disabled).toBe(false);
        expect(nextBtn.disabled).toBe(false);

        // Clicking Next from gap week jumps to closest future week (index 1, Week 2 — NOT index 2)
        fireEvent.click(nextBtn);
        expect(useScheduleStore.getState().currentWeekIndex).toBe(1);

        // Reset to gap week -1 and click Prev -> jumps to closest past week (index 0, Week 1)
        useScheduleStore.setState({ currentWeekIndex: -1 });
        fireEvent.click(screen.getByRole('button', { name: 'Previous Week' }));
        expect(useScheduleStore.getState().currentWeekIndex).toBe(0);
    });

    it('renders noData heading cleanly when schedule data has no weeks at all', () => {
        useScheduleStore.setState({
            data: {
                metadata: {
                    teacher: 'TS. Nguyễn Văn A',
                    semester: '1',
                    academicYear: '2026-2027',
                    extractedDate: '2026-09-01',
                },
                weeks: [],
                allCourses: [],
            },
            sessionsIndex: [],
            currentWeekIndex: -1,
        });

        render(
            <MemoryRouter>
                <WeeklyView />
            </MemoryRouter>,
        );

        expect(screen.queryByRole('button', { name: 'Previous Week' })).toBeNull();
    });

    it('displays official KHDT week numbers and switches weeks with ArrowRight / ArrowLeft unless blocked', () => {
        vi.setSystemTime(new Date(2026, 8, 8, 9, 0, 0));

        const data: ScheduleData = {
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [
                makeWeek(1, '07/09/2026 - 13/09/2026'), // KHDT Tuần 2
                makeWeek(2, '14/12/2026 - 20/12/2026'), // KHDT Tuần 16
                makeWeek(3, '22/02/2027 - 28/02/2027'), // KHDT Tuần 26
            ],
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
            currentWeekIndex: 0,
            maxWeekIdx: 3,
            abbreviations: {},
            isMockEnabled: false,
            mockState: null,
        });

        render(
            <MemoryRouter>
                <WeeklyView />
                <input aria-label="Search test input" />
            </MemoryRouter>,
        );

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/2/);

        fireEvent.keyDown(window, { key: 'ArrowRight' });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/16/);

        fireEvent.keyDown(window, { key: 'ArrowRight' });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(2);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/26/);

        // Blocked when modifier key is held
        fireEvent.keyDown(window, { key: 'ArrowLeft', ctrlKey: true });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(2);

        // Blocked when focus is inside an <input>
        const input = screen.getByLabelText('Search test input');
        input.focus();
        fireEvent.keyDown(input, { key: 'ArrowLeft' });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(2);
        input.blur();

        // Works again once focus leaves input
        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(1);

        // Blocked when an aria-modal dialog is open
        const modal = document.createElement('div');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        document.body.appendChild(modal);
        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        expect(useScheduleStore.getState().currentWeekIndex).toBe(1);
        modal.remove();
    });
});

