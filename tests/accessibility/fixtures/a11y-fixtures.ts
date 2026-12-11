import type { ExamData } from '../../../src/core/exam/exam.types';
import { CourseType, type CourseSession, type DaySchedule, type ScheduleData, type WeekSchedule } from '../../../src/core/schedule/schedule.types';
import type { ScheduleDiffReport } from '../../../src/core/schedule/schedule.diff';

export const FROZEN_TIME_ISO = '2026-12-10T08:15:00+07:00';
export const FROZEN_TIMESTAMP = new Date(FROZEN_TIME_ISO).getTime();

const TEACHER_NAME = 'TS. Nguyễn Văn Minh';
const CO_TEACHER_NAME = 'ThS. Trần Thị Lan';

function emptyDay(): DaySchedule {
    return { morning: [], afternoon: [], evening: [] };
}

function makeEmptyDays(): Record<string, DaySchedule> {
    return {
        Monday: emptyDay(),
        Tuesday: emptyDay(),
        Wednesday: emptyDay(),
        Thursday: emptyDay(),
        Friday: emptyDay(),
        Saturday: emptyDay(),
        Sunday: emptyDay(),
    };
}

function makeSession(params: {
    courseCode: string;
    courseName: string;
    group: string;
    className: string;
    timeSlot: string;
    periodCount: number;
    room: string;
    teacher?: string;
    type: CourseType;
    dayOfWeek: string;
    sessionTime: 'morning' | 'afternoon' | 'evening';
    dateStr: string;
}): CourseSession {
    return {
        id: `${params.courseCode}-${params.dayOfWeek}-${params.timeSlot}-${params.dateStr}`,
        courseCode: params.courseCode,
        courseName: params.courseName,
        group: params.group,
        className: params.className,
        timeSlot: params.timeSlot,
        periodCount: params.periodCount,
        room: params.room,
        teacher: params.teacher ?? TEACHER_NAME,
        type: params.type,
        dayOfWeek: params.dayOfWeek,
        sessionTime: params.sessionTime,
        dateStr: params.dateStr,
    };
}

function buildWeek(
    weekNumber: number,
    dateRange: string,
    sessions: CourseSession[]
): WeekSchedule {
    const days = makeEmptyDays();
    for (const session of sessions) {
        days[session.dayOfWeek][session.sessionTime].push(session);
    }
    return { weekNumber, dateRange, days };
}

/**
 * Deterministic 6-week academic schedule anchored around frozen date Thursday 10/12/2026:
 * - Week 5 (07/12/2026 - 13/12/2026) is the active week.
 * - Thursday 10/12/2026 has:
 *   - LIVE session (periods 1-3, 07:00-09:35) with a long Vietnamese course title
 *   - Ending-soon session (periods 4-5, 09:45-11:25) — final session of CS402
 *   - Afternoon TH lab session (periods 6-8, 13:30-16:30) with co-teacher
 *   - Evening session (periods 11-13, 17:10-19:35)
 */
export const NORMAL_SCHEDULE_FIXTURE: ScheduleData = {
    metadata: {
        teacher: TEACHER_NAME,
        semester: 'Học kỳ 1',
        academicYear: '2026 - 2027',
        extractedDate: '08/12/2026 09:00',
    },
    weeks: [
        buildWeek(1, '09/11/2026 - 15/11/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'morning',
                dateStr: '12/11/2026',
            }),
            makeSession({
                courseCode: 'CS402',
                courseName: 'Kiểm thử Phần mềm Tự động và Đảm bảo Chất lượng',
                group: 'Nhóm 02',
                className: 'D23CQCN02-N',
                timeSlot: '4-5',
                periodCount: 2,
                room: '2B12',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'morning',
                dateStr: '12/11/2026',
            }),
        ]),
        buildWeek(2, '16/11/2026 - 22/11/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Monday',
                sessionTime: 'morning',
                dateStr: '16/11/2026',
            }),
            makeSession({
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '6-8',
                periodCount: 3,
                room: 'LAB-C302',
                teacher: `${TEACHER_NAME}, ${CO_TEACHER_NAME}`,
                type: CourseType.TH,
                dayOfWeek: 'Thursday',
                sessionTime: 'afternoon',
                dateStr: '19/11/2026',
            }),
        ]),
        buildWeek(3, '23/11/2026 - 29/11/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Tuesday',
                sessionTime: 'morning',
                dateStr: '24/11/2026',
            }),
            makeSession({
                courseCode: 'CS402',
                courseName: 'Kiểm thử Phần mềm Tự động và Đảm bảo Chất lượng',
                group: 'Nhóm 02',
                className: 'D23CQCN02-N',
                timeSlot: '4-5',
                periodCount: 2,
                room: '2B12',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'morning',
                dateStr: '26/11/2026',
            }),
            makeSession({
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                group: 'Nhóm 03',
                className: 'D22CQAT01-N',
                timeSlot: '11-13',
                periodCount: 3,
                room: '1C05',
                type: CourseType.LT,
                dayOfWeek: 'Friday',
                sessionTime: 'evening',
                dateStr: '27/11/2026',
            }),
        ]),
        buildWeek(4, '30/11/2026 - 06/12/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Wednesday',
                sessionTime: 'morning',
                dateStr: '02/12/2026',
            }),
            makeSession({
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '6-8',
                periodCount: 3,
                room: 'LAB-C302',
                teacher: `${TEACHER_NAME}, ${CO_TEACHER_NAME}`,
                type: CourseType.TH,
                dayOfWeek: 'Thursday',
                sessionTime: 'afternoon',
                dateStr: '03/12/2026',
            }),
        ]),
        buildWeek(5, '07/12/2026 - 13/12/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Monday',
                sessionTime: 'morning',
                dateStr: '07/12/2026',
            }),
            makeSession({
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '6-8',
                periodCount: 3,
                room: 'LAB-C302',
                teacher: `${TEACHER_NAME}, ${CO_TEACHER_NAME}`,
                type: CourseType.TH,
                dayOfWeek: 'Tuesday',
                sessionTime: 'afternoon',
                dateStr: '08/12/2026',
            }),
            // LIVE at 08:15 on Thursday 10/12/2026
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'morning',
                dateStr: '10/12/2026',
            }),
            // Final session of CS402 -> triggers Ending-Soon indicator
            makeSession({
                courseCode: 'CS402',
                courseName: 'Kiểm thử Phần mềm Tự động và Đảm bảo Chất lượng',
                group: 'Nhóm 02',
                className: 'D23CQCN02-N',
                timeSlot: '4-5',
                periodCount: 2,
                room: '2B12',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'morning',
                dateStr: '10/12/2026',
            }),
            makeSession({
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '6-8',
                periodCount: 3,
                room: 'LAB-C302',
                teacher: `${TEACHER_NAME}, ${CO_TEACHER_NAME}`,
                type: CourseType.TH,
                dayOfWeek: 'Thursday',
                sessionTime: 'afternoon',
                dateStr: '10/12/2026',
            }),
            makeSession({
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                group: 'Nhóm 03',
                className: 'D22CQAT01-N',
                timeSlot: '11-13',
                periodCount: 3,
                room: '1C05',
                type: CourseType.LT,
                dayOfWeek: 'Thursday',
                sessionTime: 'evening',
                dateStr: '10/12/2026',
            }),
            makeSession({
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                group: 'Nhóm 03',
                className: 'D22CQAT01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '1C05',
                type: CourseType.LT,
                dayOfWeek: 'Friday',
                sessionTime: 'morning',
                dateStr: '11/12/2026',
            }),
        ]),
        buildWeek(6, '14/12/2026 - 20/12/2026', [
            makeSession({
                courseCode: 'CS301',
                courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '2A08',
                type: CourseType.LT,
                dayOfWeek: 'Monday',
                sessionTime: 'morning',
                dateStr: '14/12/2026',
            }),
            makeSession({
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                group: 'Nhóm 01',
                className: 'D23CQCN01-N',
                timeSlot: '6-8',
                periodCount: 3,
                room: 'LAB-C302',
                teacher: `${TEACHER_NAME}, ${CO_TEACHER_NAME}`,
                type: CourseType.TH,
                dayOfWeek: 'Wednesday',
                sessionTime: 'afternoon',
                dateStr: '16/12/2026',
            }),
            makeSession({
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                group: 'Nhóm 03',
                className: 'D22CQAT01-N',
                timeSlot: '11-13',
                periodCount: 3,
                room: '1C05',
                type: CourseType.LT,
                dayOfWeek: 'Friday',
                sessionTime: 'evening',
                dateStr: '18/12/2026',
            }),
        ]),
    ],
    allCourses: [
        {
            code: 'CS301',
            name: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
            totalPeriods: 18,
            totalSessions: 6,
            groups: ['Nhóm 01'],
            classes: ['D23CQCN01-N'],
            types: [CourseType.LT],
        },
        {
            code: 'CS402',
            name: 'Kiểm thử Phần mềm Tự động và Đảm bảo Chất lượng',
            totalPeriods: 6,
            totalSessions: 3,
            groups: ['Nhóm 02'],
            classes: ['D23CQCN02-N'],
            types: [CourseType.LT],
        },
        {
            code: 'CS305',
            name: 'Thực hành Cơ sở Dữ liệu Phân tán',
            totalPeriods: 15,
            totalSessions: 5,
            groups: ['Nhóm 01'],
            classes: ['D23CQCN01-N'],
            types: [CourseType.TH],
        },
        {
            code: 'CS410',
            name: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
            totalPeriods: 12,
            totalSessions: 4,
            groups: ['Nhóm 03'],
            classes: ['D22CQAT01-N'],
            types: [CourseType.LT],
        },
    ],
    overrides: {},
    abbreviations: {
        'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại': 'Web Nâng Cao',
    },
};

/** Schedule with 0 classes on Thursday 10/12/2026 to cover empty Today state + Next Teaching section */
export const EMPTY_TODAY_SCHEDULE_FIXTURE: ScheduleData = {
    ...NORMAL_SCHEDULE_FIXTURE,
    weeks: [
        buildWeek(5, '07/12/2026 - 13/12/2026', [
            makeSession({
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                group: 'Nhóm 03',
                className: 'D22CQAT01-N',
                timeSlot: '1-3',
                periodCount: 3,
                room: '1C05',
                type: CourseType.LT,
                dayOfWeek: 'Friday',
                sessionTime: 'morning',
                dateStr: '11/12/2026',
            }),
        ]),
    ],
};

/** Multiple anonymized exam supervision sessions (past, ongoing/today, upcoming) */
export const EXAM_DATA_FIXTURE: ExamData = {
    teacherName: TEACHER_NAME,
    updatedAt: FROZEN_TIMESTAMP,
    sessions: [
        {
            id: 'CS201_05/12/2026',
            courseCode: 'CS201',
            courseName: 'Cấu trúc Dữ liệu và Giải thuật',
            room: 'Hội trường A2',
            format: 'Tự luận',
            dateStr: '05/12/2026',
            timeStr: '07:30',
            duration: 90,
            role: 'Cán bộ coi thi 1',
            startTime: new Date('2026-12-05T07:30:00+07:00').getTime(),
            endTime: new Date('2026-12-05T09:00:00+07:00').getTime(),
        },
        {
            id: 'CS301_10/12/2026',
            courseCode: 'CS301',
            courseName: 'Phát triển Ứng dụng Web Nâng cao và Kiến trúc Microservices Hiện đại',
            room: 'Phòng máy B204',
            format: 'Thực hành trên máy',
            dateStr: '10/12/2026',
            timeStr: '08:00',
            duration: 90,
            role: 'Cán bộ coi thi 1',
            startTime: new Date('2026-12-10T08:00:00+07:00').getTime(),
            endTime: new Date('2026-12-10T09:30:00+07:00').getTime(),
        },
        {
            id: 'CS402_15/12/2026',
            courseCode: 'CS402',
            courseName: 'Kiểm thử Phần mềm Tự động và Đảm bảo Chất lượng',
            room: '2B10',
            format: 'Trắc nghiệm',
            dateStr: '15/12/2026',
            timeStr: '13:30',
            duration: 60,
            role: 'Cán bộ coi thi 2',
            startTime: new Date('2026-12-15T13:30:00+07:00').getTime(),
            endTime: new Date('2026-12-15T14:30:00+07:00').getTime(),
        },
        {
            id: 'CS410_19/12/2026',
            courseCode: 'CS410',
            courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
            room: '1C05',
            format: 'Vấn đáp',
            dateStr: '19/12/2026',
            timeStr: '09:30',
            duration: 120,
            role: 'Cán bộ chấm thi',
            startTime: new Date('2026-12-19T09:30:00+07:00').getTime(),
            endTime: new Date('2026-12-19T11:30:00+07:00').getTime(),
        },
    ],
};

/** Realistic persisted ScheduleDiffReport covering modified, added, and removed entries across past + upcoming dates */
export const SCHEDULE_DIFF_FIXTURE: ScheduleDiffReport = {
    id: 'diff-a11y-fixture-20261210',
    comparedAt: FROZEN_TIMESTAMP - 3_600_000,
    teacher: TEACHER_NAME,
    semester: 'Học kỳ 1',
    academicYear: '2026 - 2027',
    previousExtractedDate: '01/12/2026 08:00',
    nextExtractedDate: '08/12/2026 09:00',
    periodDelta: 0,
    entries: [
        {
            id: 'diff-entry-modified-1',
            kind: 'modified',
            changedFields: ['room', 'timeSlot'],
            sortTs: new Date('2026-12-11T07:00:00+07:00').getTime(),
            effectiveTs: new Date('2026-12-11T11:25:00+07:00').getTime(),
            before: {
                dateStr: '11/12/2026',
                dayOfWeek: 'Friday',
                weekIdx: 5,
                weekRange: '07/12/2026 - 13/12/2026',
                shift: 'morning',
                timeSlot: '1-3',
                timeRangeStr: '07:00 - 09:35',
                periodCount: 3,
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                className: 'D22CQAT01-N',
                group: 'Nhóm 03',
                room: '1C05',
                teacher: TEACHER_NAME,
                type: CourseType.LT,
                startTs: new Date('2026-12-11T07:00:00+07:00').getTime(),
                endTs: new Date('2026-12-11T09:35:00+07:00').getTime(),
                isMainTeacher: true,
            },
            after: {
                dateStr: '11/12/2026',
                dayOfWeek: 'Friday',
                weekIdx: 5,
                weekRange: '07/12/2026 - 13/12/2026',
                shift: 'morning',
                timeSlot: '3-5',
                timeRangeStr: '08:50 - 11:25',
                periodCount: 3,
                courseCode: 'CS410',
                courseName: 'An toàn Thông tin và Bảo mật Ứng dụng Web',
                className: 'D22CQAT01-N',
                group: 'Nhóm 03',
                room: '2A14',
                teacher: TEACHER_NAME,
                type: CourseType.LT,
                startTs: new Date('2026-12-11T08:50:00+07:00').getTime(),
                endTs: new Date('2026-12-11T11:25:00+07:00').getTime(),
                isMainTeacher: true,
            },
        },
        {
            id: 'diff-entry-added-1',
            kind: 'added',
            changedFields: [],
            sortTs: new Date('2026-12-16T13:30:00+07:00').getTime(),
            effectiveTs: new Date('2026-12-16T16:30:00+07:00').getTime(),
            before: null,
            after: {
                dateStr: '16/12/2026',
                dayOfWeek: 'Wednesday',
                weekIdx: 6,
                weekRange: '14/12/2026 - 20/12/2026',
                shift: 'afternoon',
                timeSlot: '6-8',
                timeRangeStr: '13:30 - 16:30',
                periodCount: 3,
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                className: 'D23CQCN01-N',
                group: 'Nhóm 01',
                room: 'LAB-C302',
                teacher: TEACHER_NAME,
                type: CourseType.TH,
                startTs: new Date('2026-12-16T13:30:00+07:00').getTime(),
                endTs: new Date('2026-12-16T16:30:00+07:00').getTime(),
                isMainTeacher: true,
            },
        },
        {
            id: 'diff-entry-removed-1',
            kind: 'removed',
            changedFields: [],
            sortTs: new Date('2026-12-03T13:30:00+07:00').getTime(),
            effectiveTs: new Date('2026-12-03T16:30:00+07:00').getTime(),
            before: {
                dateStr: '03/12/2026',
                dayOfWeek: 'Thursday',
                weekIdx: 4,
                weekRange: '30/11/2026 - 06/12/2026',
                shift: 'afternoon',
                timeSlot: '6-8',
                timeRangeStr: '13:30 - 16:30',
                periodCount: 3,
                courseCode: 'CS305',
                courseName: 'Thực hành Cơ sở Dữ liệu Phân tán',
                className: 'D23CQCN01-N',
                group: 'Nhóm 01',
                room: 'LAB-C302',
                teacher: TEACHER_NAME,
                type: CourseType.TH,
                startTs: new Date('2026-12-03T13:30:00+07:00').getTime(),
                endTs: new Date('2026-12-03T16:30:00+07:00').getTime(),
                isMainTeacher: true,
            },
            after: null,
        },
    ],
};
