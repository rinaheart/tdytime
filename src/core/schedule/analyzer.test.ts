import { describe, it, expect } from 'vitest';
import { calculateMetrics } from './analyzer';
import { CourseType, type ScheduleData, type CourseSession } from './schedule.types';
import { DAYS_OF_WEEK } from '../constants';

const deepFreeze = <T>(obj: T): T => {
    if (obj && typeof obj === 'object') {
        Object.freeze(obj);
        for (const value of Object.values(obj as Record<string, unknown>)) {
            deepFreeze(value);
        }
    }
    return obj;
};

const makeDay = (morning: CourseSession[] = [], afternoon: CourseSession[] = [], evening: CourseSession[] = []) => ({
    morning,
    afternoon,
    evening,
});

const emptyWeekDays = () => {
    const days: Record<string, ReturnType<typeof makeDay>> = {};
    for (const d of DAYS_OF_WEEK) {
        days[d] = makeDay();
    }
    return days;
};

const makeSession = (overrides: Partial<CourseSession> = {}): CourseSession => ({
    id: 's1',
    courseCode: 'CS101',
    courseName: 'Algorithms',
    type: CourseType.LT,
    group: 'Nhóm 1',
    className: 'CNTT1',
    room: 'A101',
    timeSlot: '1-3',
    periodCount: 3,
    teacher: 'TS. Nguyễn Văn A',
    sessionTime: 'morning',
    dayOfWeek: 'Monday',
    ...overrides,
});

describe('analyzer.ts — Immutability, Conflict Pairs & Divide-by-Zero Safety', () => {
    it('does not mutate deeply frozen ScheduleData and has no NaN% when totalHours === 0', () => {
        const frozenData = deepFreeze<ScheduleData>({
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [
                {
                    weekNumber: 1,
                    dateRange: '07/09/2026 - 13/09/2026',
                    days: emptyWeekDays(),
                },
            ],
            allCourses: [],
        });

        const metrics = calculateMetrics(frozenData);
        expect(metrics.totalHours).toBe(0);
        expect(metrics.totalConflicts).toBe(0);
        for (const c of metrics.conclusions) {
            expect(c.params?.percent).not.toBeNaN();
        }
    });

    it('counts teacher & room conflict pairs accurately without mutating input sessions, and ignores malformed slots', () => {
        const days = emptyWeekDays();
        days['Monday'] = makeDay([
            makeSession({ id: 'a', courseCode: 'CS101', room: 'A101', timeSlot: '1-3' }),
            makeSession({ id: 'b', courseCode: 'CS102', room: 'A102', timeSlot: '2-4' }),
            makeSession({ id: 'malformed', courseCode: 'CS999', room: 'A999', timeSlot: '' }),
        ]);

        const frozenData = deepFreeze<ScheduleData>({
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [{ weekNumber: 1, dateRange: '07/09/2026 - 13/09/2026', days }],
            allCourses: [],
        });

        const metrics = calculateMetrics(frozenData);
        expect(metrics.totalConflicts).toBe(1);
        expect((days['Monday'].morning[0] as unknown as Record<string, unknown>).hasConflict).toBeUndefined();
    });

    it('exposes complete roomDistribution (>10 rooms) while keeping topRooms capped at 10', () => {
        const days = emptyWeekDays();
        days['Monday'] = makeDay(
            Array.from({ length: 13 }, (_, idx) =>
                makeSession({
                    id: `r-${idx + 1}`,
                    courseCode: `CS${idx + 1}`,
                    room: `P.${String(idx + 1).padStart(2, '0')}`,
                    timeSlot: '1-2',
                    periodCount: 20 - idx,
                }),
            ),
        );

        const metrics = calculateMetrics({
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [{ weekNumber: 1, dateRange: '07/09/2026 - 13/09/2026', days }],
            allCourses: [],
        });

        expect(metrics.totalRooms).toBe(13);
        expect(metrics.topRooms).toHaveLength(10);
        expect(metrics.roomDistribution).toHaveLength(13);
        expect(metrics.roomDistribution?.[0]).toEqual({ room: 'P.01', periods: 20, sessions: 1 });
        expect(metrics.roomDistribution?.[12]).toEqual({ room: 'P.13', periods: 8, sessions: 1 });
    });

    it('demotes unknown rooms ("Chưa rõ") to the bottom, tracks sessions, and tie-breaks equal periods naturally in Vietnamese', () => {
        const days = emptyWeekDays();
        days['Monday'] = makeDay([
            makeSession({ id: 'u1', courseCode: 'CS1', courseName: 'Môn B', className: 'Lớp 10', room: '', periodCount: 50 }),
            makeSession({ id: 'u2', courseCode: 'CS1', courseName: 'Môn B', className: 'Lớp 10', room: 'Chưa rõ', periodCount: 40 }),
            makeSession({ id: 'a1', courseCode: 'CS2', courseName: 'Môn A', className: 'Lớp 2', room: 'P.10', periodCount: 10 }),
            makeSession({ id: 'a2', courseCode: 'CS3', courseName: 'Môn C', className: 'Lớp 2', room: 'P.2', periodCount: 10 }),
            makeSession({ id: 'a3', courseCode: 'CS3', courseName: 'Môn C', className: 'Lớp 1', room: 'P.2', periodCount: 5 }),
        ]);

        const metrics = calculateMetrics({
            metadata: {
                teacher: 'TS. Nguyễn Văn A',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01',
            },
            weeks: [{ weekNumber: 1, dateRange: '07/09/2026 - 13/09/2026', days }],
            allCourses: [],
        });

        // "Chưa rõ" has 90 periods (2 sessions) yet MUST be demoted below real rooms
        expect(metrics.roomDistribution?.map((r) => r.room)).toEqual(['P.2', 'P.10', 'Chưa rõ']);
        expect(metrics.roomDistribution?.[0]).toEqual({ room: 'P.2', periods: 15, sessions: 2 });
        expect(metrics.roomDistribution?.[2]).toEqual({ room: 'Chưa rõ', periods: 90, sessions: 2 });

        // Tied periods break naturally in Vietnamese (P.2 < P.10, Lớp 2 < Lớp 10)
        expect(metrics.subjectDistribution.map((s) => ({ name: s.name, periods: s.periods, sessions: s.sessions }))).toEqual([
            { name: 'Môn B', periods: 90, sessions: 2 },
            { name: 'Môn C', periods: 15, sessions: 2 },
            { name: 'Môn A', periods: 10, sessions: 1 },
        ]);
    });
});
