import { describe, it, expect } from 'vitest';
import {
    computeScheduleDiff,
    doesDiffMatchSchedule,
    filterDiffEntriesByScope,
    isSameTeacherAndSemester,
    isValidStoredDiffReport,
    mergePreservedOverrides,
    summarizeDiffEntries,
} from './schedule.diff';
import { CourseType, type CourseSession, type ScheduleData } from './schedule.types';

const makeSession = (overrides: Partial<CourseSession> = {}): CourseSession => ({
    id: 'CS101-Monday-1-3',
    courseCode: 'CS101',
    courseName: 'Giải phẫu học',
    group: 'Nhóm 1',
    className: 'Y4A',
    timeSlot: '1-3',
    periodCount: 3,
    room: 'C.A101',
    teacher: 'TS. Nguyễn Văn A',
    type: CourseType.LT,
    dayOfWeek: 'Monday',
    sessionTime: 'morning',
    ...overrides,
});

const makeSchedule = (
    weeks: ScheduleData['weeks'],
    metaOverrides: Partial<ScheduleData['metadata']> = {},
    extra: Partial<ScheduleData> = {},
): ScheduleData => ({
    metadata: {
        teacher: 'TS. Nguyễn Văn A',
        semester: '1',
        academicYear: '2026-2027',
        extractedDate: '2026-09-01T08:00:00.000Z',
        ...metaOverrides,
    },
    weeks,
    allCourses: [],
    ...extra,
});

describe('schedule.diff — Metadata matching & 3-pass deterministic diff engine', () => {
    it('matches same teacher, semester, and academic year across title/diacritic/format variations', () => {
        expect(
            isSameTeacherAndSemester(
                { teacher: 'TS. Nguyễn Văn A', semester: '1', academicYear: '2026-2027' },
                { teacher: 'nguyen van a', semester: 'HK1', academicYear: '2026 - 2027' },
            ),
        ).toBe(true);

        // Different semester
        expect(
            isSameTeacherAndSemester(
                { teacher: 'TS. Nguyễn Văn A', semester: '1', academicYear: '2026-2027' },
                { teacher: 'TS. Nguyễn Văn A', semester: '2', academicYear: '2026-2027' },
            ),
        ).toBe(false);

        // Different teacher
        expect(
            isSameTeacherAndSemester(
                { teacher: 'TS. Nguyễn Văn A', semester: '1', academicYear: '2026-2027' },
                { teacher: 'ThS. Trần Thị B', semester: '1', academicYear: '2026-2027' },
            ),
        ).toBe(false);

        // Rejects Unknown metadata
        expect(
            isSameTeacherAndSemester(
                { teacher: 'Unknown Teacher', semester: '1', academicYear: '2026-2027' },
                { teacher: 'Unknown Teacher', semester: '1', academicYear: '2026-2027' },
            ),
        ).toBe(false);
        expect(
            isSameTeacherAndSemester(
                { teacher: 'TS. Nguyễn Văn A', semester: 'Unknown', academicYear: '2026-2027' },
                { teacher: 'TS. Nguyễn Văn A', semester: 'Unknown', academicYear: '2026-2027' },
            ),
        ).toBe(false);
    });

    it('returns 0 entries for identical schedules and ignores cosmetic room/group formatting differences', () => {
        const oldSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [makeSession({ room: '. C.A101', group: 'Nhóm 1' })],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const newSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [makeSession({ room: 'C.A101', group: 'N1' })],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const report = computeScheduleDiff(oldSchedule, newSchedule);
        expect(report.entries).toHaveLength(0);
        expect(report.periodDelta).toBe(0);
        expect(doesDiffMatchSchedule(report, newSchedule)).toBe(true);
    });

    it('detects room change, timeSlot/shift change, teacher handoff, same-week reschedule, added, and removed accurately', () => {
        const oldSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [
                            // 1) Room changed
                            makeSession({ courseCode: 'CS101', room: 'C.A101', timeSlot: '1-3' }),
                        ],
                        afternoon: [
                            // 2) TimeSlot & period count changed
                            makeSession({
                                courseCode: 'CS102',
                                courseName: 'Sinh lý học',
                                dayOfWeek: 'Monday',
                                sessionTime: 'afternoon',
                                timeSlot: '6-7',
                                periodCount: 2,
                                room: 'B202',
                            }),
                        ],
                        evening: [],
                    },
                    Tuesday: {
                        morning: [
                            // 3) Rescheduled from Tuesday -> Thursday in the same week
                            makeSession({
                                courseCode: 'CS103',
                                courseName: 'Hóa sinh',
                                dayOfWeek: 'Tuesday',
                                sessionTime: 'morning',
                                timeSlot: '1-2',
                                periodCount: 2,
                                room: 'D101',
                            }),
                        ],
                        afternoon: [],
                        evening: [],
                    },
                    Wednesday: {
                        morning: [
                            // 4) Teacher handoff
                            makeSession({
                                courseCode: 'CS104',
                                courseName: 'Vi sinh',
                                dayOfWeek: 'Wednesday',
                                teacher: 'TS. Nguyễn Văn A',
                                room: 'P.205',
                            }),
                        ],
                        afternoon: [
                            // 5) Removed session
                            makeSession({
                                courseCode: 'CS105',
                                courseName: 'Miễn dịch',
                                dayOfWeek: 'Wednesday',
                                sessionTime: 'afternoon',
                                timeSlot: '6-8',
                                periodCount: 3,
                                room: 'P.301',
                            }),
                        ],
                        evening: [],
                    },
                },
            },
        ]);

        const newSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [
                            // 1) Room changed to C.B204
                            makeSession({ courseCode: 'CS101', room: 'C.B204', timeSlot: '1-3' }),
                        ],
                        afternoon: [
                            // 2) TimeSlot changed 6-7 -> 6-9 (+2 periods)
                            makeSession({
                                courseCode: 'CS102',
                                courseName: 'Sinh lý học',
                                dayOfWeek: 'Monday',
                                sessionTime: 'afternoon',
                                timeSlot: '6-9',
                                periodCount: 4,
                                room: 'B202',
                            }),
                        ],
                        evening: [],
                    },
                    Wednesday: {
                        morning: [
                            // 4) Teacher changed to ThS. Lê Thị C
                            makeSession({
                                courseCode: 'CS104',
                                courseName: 'Vi sinh',
                                dayOfWeek: 'Wednesday',
                                teacher: 'ThS. Lê Thị C',
                                room: 'P.205',
                            }),
                        ],
                        afternoon: [],
                        evening: [],
                    },
                    Thursday: {
                        morning: [
                            // 3) Rescheduled from Tuesday -> Thursday + room change
                            makeSession({
                                courseCode: 'CS103',
                                courseName: 'Hóa sinh',
                                dayOfWeek: 'Thursday',
                                sessionTime: 'morning',
                                timeSlot: '1-2',
                                periodCount: 2,
                                room: 'D205',
                            }),
                        ],
                        afternoon: [],
                        evening: [],
                    },
                    Friday: {
                        morning: [
                            // 6) Newly added session (+4 periods)
                            makeSession({
                                courseCode: 'CS106-TH.1',
                                courseName: 'Thực hành Giải phẫu',
                                dayOfWeek: 'Friday',
                                sessionTime: 'morning',
                                timeSlot: '1-4',
                                periodCount: 4,
                                type: CourseType.TH,
                                room: 'Lab 2',
                            }),
                        ],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const report = computeScheduleDiff(oldSchedule, newSchedule);
        const counts = summarizeDiffEntries(report.entries);

        expect(counts.modified).toBe(4);
        expect(counts.added).toBe(1);
        expect(counts.removed).toBe(1);
        expect(counts.total).toBe(6);
        // Net periods: +2 (CS102) + 4 (CS106 added) - 3 (CS105 removed) = +3
        expect(counts.periodDelta).toBe(3);

        const cs101 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS101');
        expect(cs101?.kind).toBe('modified');
        expect(cs101?.changedFields).toEqual(['room']);
        expect(cs101?.before?.room).toBe('C.A101');
        expect(cs101?.after?.room).toBe('C.B204');

        const cs102 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS102');
        expect(cs102?.kind).toBe('modified');
        expect(cs102?.changedFields).toEqual(['timeSlot']);

        const cs103 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS103');
        expect(cs103?.kind).toBe('modified');
        expect(cs103?.changedFields).toContain('date');
        expect(cs103?.changedFields).toContain('room');
        expect(cs103?.before?.dateStr).toBe('08/09/2026');
        expect(cs103?.after?.dateStr).toBe('10/09/2026');

        const cs104 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS104');
        expect(cs104?.kind).toBe('modified');
        expect(cs104?.changedFields).toEqual(['teacher']);

        const cs105 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS105');
        expect(cs105?.kind).toBe('removed');

        const cs106 = report.entries.find((e) => (e.after || e.before)?.courseCode === 'CS106-TH.1');
        expect(cs106?.kind).toBe('added');
    });

    it('filters upcoming scope from start of today onward and keeps sessions rescheduled from past into future', () => {
        const oldSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        // Past session (07/09) with room change
                        morning: [makeSession({ courseCode: 'PAST1', room: 'A1' })],
                        afternoon: [],
                        evening: [],
                    },
                    Tuesday: {
                        // Rescheduled from Tuesday (08/09, past) -> Thursday (10/09, future relative to Wed 09/09)
                        morning: [makeSession({ courseCode: 'MOVED1', dayOfWeek: 'Tuesday', room: 'A2' })],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const newSchedule = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [makeSession({ courseCode: 'PAST1', room: 'B1' })],
                        afternoon: [],
                        evening: [],
                    },
                    Thursday: {
                        morning: [makeSession({ courseCode: 'MOVED1', dayOfWeek: 'Thursday', room: 'A2' })],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const report = computeScheduleDiff(oldSchedule, newSchedule);
        expect(report.entries).toHaveLength(2);

        // Pretend today is Wednesday 09/09/2026
        const wednesday = new Date(2026, 8, 9, 14, 0, 0);
        const upcoming = filterDiffEntriesByScope(report.entries, 'upcoming', wednesday);
        expect(upcoming).toHaveLength(1);
        expect(upcoming[0].after?.courseCode).toBe('MOVED1');

        const all = filterDiffEntriesByScope(report.entries, 'all', wednesday);
        expect(all).toHaveLength(2);
    });

    it('preserves existing LT/TH overrides only for courses still present in the incoming schedule and validates stored diff schema', () => {
        const incoming = makeSchedule([
            {
                weekNumber: 1,
                dateRange: '07/09/2026 - 13/09/2026',
                days: {
                    Monday: {
                        morning: [makeSession({ courseCode: 'KEEP_ME' })],
                        afternoon: [],
                        evening: [],
                    },
                },
            },
        ]);

        const merged = mergePreservedOverrides(
            { KEEP_ME: CourseType.TH, GONE_COURSE: CourseType.TH },
            incoming,
        );
        expect(merged).toEqual({ KEEP_ME: CourseType.TH });

        const validReport = computeScheduleDiff(incoming, incoming);
        expect(isValidStoredDiffReport(validReport)).toBe(true);
        expect(isValidStoredDiffReport({ broken: true })).toBe(false);
        expect(isValidStoredDiffReport(null)).toBe(false);
    });
});
