import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '@/i18n/config';
import TodayView from '@/views/today/TodayView';
import WeeklyView from '@/views/weekly/WeeklyView';
import WeekAccordion from '@/views/semester/WeekAccordion';
import WeekCardLayout from '@/views/shared/WeekCardLayout';
import WeekTableLayout from '@/views/shared/WeekTableLayout';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { buildScheduleIndex } from '@/core/schedule/schedule.index';
import { CourseType, type ScheduleData, type WeekSchedule, type CourseSession } from '@/core/schedule/schedule.types';
import { DAYS_OF_WEEK } from '@/core/constants';

const makeWeekWithDay = (
    weekNumber: number,
    dateRange: string,
    dayOfWeek: string,
): WeekSchedule => {
    const days: WeekSchedule['days'] = {};
    for (const d of DAYS_OF_WEEK) {
        days[d] = { morning: [], afternoon: [], evening: [] };
    }
    const session: CourseSession = {
        id: `CS${weekNumber}-${dayOfWeek}-1-3`,
        courseCode: `CS${weekNumber}`,
        courseName: `Giải phẫu tuần ${weekNumber}`,
        group: 'Nhóm 1',
        className: 'YK26A',
        room: 'A101',
        timeSlot: '1-3',
        periodCount: 3,
        teacher: 'TS. Nguyễn Văn A',
        type: CourseType.LT,
        dayOfWeek,
        sessionTime: 'morning',
    };
    days[dayOfWeek].morning.push(session);
    return { weekNumber, dateRange, days };
};

const hydrateStore = (weeks: WeekSchedule[], currentWeekIndex = 0) => {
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
        semesterBounds: sessionsIndex.length
            ? {
                  start: sessionsIndex[0].startTs,
                  end: sessionsIndex[sessionsIndex.length - 1].endTs,
              }
            : null,
        currentWeekIndex,
        maxWeekIdx: weeks.length,
        abbreviations: {},
        isMockEnabled: false,
        mockState: null,
    });
    return { data, sessionsIndex };
};

describe('Academic Calendar UI Integration', () => {
    beforeEach(async () => {
        vi.useFakeTimers();
        await i18n.changeLanguage('vi');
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

    it('TodayView renders nothing on normal days and renders holiday-session warning when a class falls on a national holiday', () => {
        // Tuesday 24/11/2026 = Ngày Văn hóa Việt Nam (W13: 23/11/2026 - 29/11/2026)
        hydrateStore([makeWeekWithDay(13, '23/11/2026 - 29/11/2026', 'Tuesday')], 0);

        // Normal day (Monday 23/11/2026): zero holiday strip
        vi.setSystemTime(new Date(2026, 10, 23, 8, 0, 0));
        const { unmount } = render(
            <MemoryRouter>
                <TodayView />
            </MemoryRouter>,
        );
        expect(screen.queryByTestId('today-academic-calendar-strip')).toBeNull();
        unmount();

        // Holiday day with an active class (Tuesday 24/11/2026)
        vi.setSystemTime(new Date(2026, 10, 24, 8, 0, 0));
        render(
            <MemoryRouter>
                <TodayView />
            </MemoryRouter>,
        );
        const strip = screen.getByTestId('today-academic-calendar-strip');
        expect(strip).toHaveTextContent('Ngày Văn hóa Việt Nam');
        expect(strip).toHaveTextContent('Trùng ngày nghỉ lễ');
    });

    it('TodayView renders Tet break strip cleanly during Tet holiday weeks with no classes', () => {
        // W25 (15/02/2027 - 21/02/2027) is inside Tet break (W23–W25), though 15/02 itself is not a statutory holiday date
        hydrateStore([
            makeWeekWithDay(22, '25/01/2027 - 31/01/2027', 'Monday'),
            makeWeekWithDay(26, '22/02/2027 - 28/02/2027', 'Monday'),
        ]);
        vi.setSystemTime(new Date(2027, 1, 15, 9, 0, 0));

        render(
            <MemoryRouter>
                <TodayView />
            </MemoryRouter>,
        );
        const strip = screen.getByTestId('today-academic-calendar-strip');
        expect(strip).toHaveTextContent('Nghỉ Tết Nguyên đán');
        expect(strip).not.toHaveTextContent('Trùng ngày nghỉ lễ');
    });

    it('WeeklyView shows combined KHDT milestone and national holiday context strip for W18 (Exam + New Year)', () => {
        vi.setSystemTime(new Date(2026, 11, 29, 9, 0, 0));
        // W18: 28/12/2026 - 03/01/2027 -> milestone exam-hk1-y3 AND holiday 2027-01-01
        hydrateStore([makeWeekWithDay(18, '28/12/2026 - 03/01/2027', 'Friday')], 0);

        render(
            <MemoryRouter>
                <WeeklyView />
            </MemoryRouter>,
        );

        const strip = screen.getByTestId('weekly-academic-calendar-strip');
        expect(strip).toHaveTextContent('KHĐT:');
        expect(strip).toHaveTextContent('Thi HK1 (Năm 3)');
        expect(strip).toHaveTextContent('Nghỉ lễ:');
        expect(strip).toHaveTextContent('Tết Dương lịch (01/01)');
    });

    it('WeekTableLayout and WeekCardLayout display inline holiday labels on holiday day headers', () => {
        const weekRange = '23/11/2026 - 29/11/2026'; // Tue 24/11 = Ngày Văn hóa VN
        const { sessionsIndex } = hydrateStore([makeWeekWithDay(13, weekRange, 'Tuesday')], 0);
        const grouped = {
            1: {
                morning: sessionsIndex,
                afternoon: [],
                evening: [],
                night: [],
            },
        };
        const now = new Date(2026, 10, 23, 9, 0, 0);

        const { unmount } = render(
            <WeekTableLayout grouped={grouped} weekRange={weekRange} now={now} />,
        );
        expect(screen.getByText('Ngày Văn hóa VN')).toBeInTheDocument();
        unmount();

        render(<WeekCardLayout grouped={grouped} weekRange={weekRange} now={now} />);
        expect(screen.getByText('Ngày Văn hóa VN')).toBeInTheDocument();
    });

    it('WeekAccordion shows concise KHDT milestone chip for 2026-2027 weeks and omits it for other academic years', () => {
        const now = new Date(2026, 11, 1, 9, 0, 0);

        const { rerender } = render(
            <WeekAccordion
                weekSessions={[]}
                weekIdx={0}
                weekNumber={17}
                weekRange="21/12/2026 - 27/12/2026"
                isExpanded={false}
                onToggle={() => {}}
                showTeacher={false}
                viewMode="vertical"
                now={now}
                abbreviations={{}}
            />,
        );
        expect(screen.getByText('Thi HK1')).toBeInTheDocument();

        // Out-of-range academic year (2024-2025) with same weekNumber=17 must NOT show 2026-2027 chips
        rerender(
            <WeekAccordion
                weekSessions={[]}
                weekIdx={0}
                weekNumber={17}
                weekRange="23/12/2024 - 29/12/2024"
                isExpanded={false}
                onToggle={() => {}}
                showTeacher={false}
                viewMode="vertical"
                now={now}
                abbreviations={{}}
            />,
        );
        expect(screen.queryByText('Thi HK1')).toBeNull();
    });
});
