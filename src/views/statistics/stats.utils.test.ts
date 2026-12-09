import { describe, it, expect, beforeEach } from 'vitest';
import { CourseType, type CourseSession, type ScheduleData } from '@/core/schedule/schedule.types';
import { buildScheduleIndex } from '@/core/schedule/schedule.index';
import {
    calculateProgressFromIndex,
    calculateProgressLegacy,
    formatShortDateDDMM,
    getDefaultSortDir,
    parseDateStrToComparable,
    remainingFromThisSession,
    sortGroupProgress,
    type GroupProgressItem,
} from './stats.utils';
import { useUIStore } from '@/core/stores/ui.store';
import { STORAGE_KEYS } from '@/core/config/constants';

const createMockSchedule = (
    weeks: ScheduleData['weeks'],
    teacher = 'Nguyễn Văn A',
    overrides?: Record<string, CourseType>,
): ScheduleData => ({
    metadata: {
        teacher,
        semester: '2',
        academicYear: '2025-2026',
        extractedDate: '2026-02-01T00:00:00.000Z',
    },
    weeks,
    allCourses: [],
    overrides,
});

const createDay = (partial: {
    morning?: CourseSession[];
    afternoon?: CourseSession[];
    evening?: CourseSession[];
}) => ({
    morning: partial.morning ?? [],
    afternoon: partial.afternoon ?? [],
    evening: partial.evening ?? [],
});

const createSession = (
    overrides: Partial<CourseSession> & Record<string, unknown> = {},
): CourseSession => ({
    id: 'mock-id',
    courseCode: 'INT101',
    courseName: 'Lập trình cơ bản',
    group: 'Nhóm 1',
    className: 'CNTT 18A',
    timeSlot: '1-3',
    periodCount: 3,
    room: 'A.201',
    teacher: 'Nguyễn Văn A',
    type: CourseType.LT,
    dayOfWeek: 'Monday',
    sessionTime: 'morning',
    ...overrides,
});

describe('stats.utils — Session Progress, Remaining Sessions & Sorting', () => {
    describe('calculateProgressFromIndex & calculateProgressLegacy parity for session counts', () => {
        it('computes doneSessions, totalSessions, remainingSessions, and lastSessionDateStr identically', () => {
            const schedule = createMockSchedule([
                {
                    weekNumber: 1,
                    dateRange: '02/03/2026 - 08/03/2026',
                    days: {
                        Monday: createDay({
                            morning: [
                                createSession({
                                    id: 's1',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                }),
                                createSession({
                                    id: 's2',
                                    courseCode: 'MAT202',
                                    courseName: 'Toán rời rạc',
                                    className: 'CNTT 18B',
                                    group: 'Nhóm 1',
                                    timeSlot: '4-5',
                                    periodCount: 2,
                                }),
                            ],
                        }),
                        Wednesday: createDay({
                            morning: [
                                createSession({
                                    id: 's3',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                }),
                            ],
                            afternoon: [
                                createSession({
                                    id: 's4',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '6-8',
                                    periodCount: 3,
                                }),
                            ],
                        }),
                    },
                },
                {
                    weekNumber: 2,
                    dateRange: '09/03/2026 - 15/03/2026',
                    days: {
                        Monday: createDay({
                            morning: [
                                createSession({
                                    id: 's5',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                }),
                                // Cancelled later session must NOT affect totalSessions or lastSessionDateStr
                                createSession({
                                    id: 's6-cancelled',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '4-5',
                                    periodCount: 2,
                                    isCancelled: true,
                                }),
                            ],
                        }),
                        Friday: createDay({
                            morning: [
                                // Cancelled session on a later date must NOT shift lastSessionDateStr
                                createSession({
                                    id: 's7-cancelled',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                    cancelled: true,
                                }),
                                // Co-teacher session must NOT be counted
                                createSession({
                                    id: 's8-coteacher',
                                    courseCode: 'INT101',
                                    courseName: 'Lập trình cơ bản',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '4-5',
                                    periodCount: 2,
                                    teacher: 'Trần Thị B',
                                }),
                            ],
                        }),
                    },
                },
            ]);

            const index = buildScheduleIndex(schedule);
            // Wednesday 04/03/2026 at 10:00 (after Monday 02/03 and Wednesday morning 1-3 which ends at 09:35, before afternoon 6-8)
            const now = new Date(2026, 2, 4, 10, 0, 0);

            const fromIndex = calculateProgressFromIndex(schedule, index, now, 'Nguyễn Văn A');
            const legacy = calculateProgressLegacy(schedule, now, 'Nguyễn Văn A');

            expect(fromIndex).toEqual(legacy);

            const int101 = fromIndex.groupProgress.find((g) => g.code === 'INT101');
            expect(int101).toBeDefined();
            expect(int101!.doneSessions).toBe(2);
            expect(int101!.totalSessions).toBe(4);
            expect(int101!.remainingSessions).toBe(2);
            expect(int101!.lastSessionDateStr).toBe('09/03/2026');

            const mat202 = fromIndex.groupProgress.find((g) => g.code === 'MAT202');
            expect(mat202).toBeDefined();
            expect(mat202!.doneSessions).toBe(1);
            expect(mat202!.totalSessions).toBe(1);
            expect(mat202!.remainingSessions).toBe(0);
            expect(mat202!.lastSessionDateStr).toBe('02/03/2026');
        });
    });

    describe('remainingFromThisSession', () => {
        it('returns 2 for morning session and 1 for afternoon session when 2 final sessions occur on the same day', () => {
            const schedule = createMockSchedule([
                {
                    weekNumber: 1,
                    dateRange: '02/03/2026 - 08/03/2026',
                    days: {
                        Monday: createDay({
                            morning: [
                                createSession({
                                    id: 'early',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                }),
                            ],
                        }),
                        Friday: createDay({
                            morning: [
                                createSession({
                                    id: 'final-morning',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                }),
                                // Different group of same course — must be isolated
                                createSession({
                                    id: 'other-group',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 2',
                                    timeSlot: '4-5',
                                    periodCount: 2,
                                }),
                            ],
                            afternoon: [
                                createSession({
                                    id: 'final-afternoon',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '6-8',
                                    periodCount: 3,
                                }),
                            ],
                            evening: [
                                // Cancelled evening session must NOT count
                                createSession({
                                    id: 'cancelled-evening',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '11-13',
                                    periodCount: 3,
                                    status: 'cancelled',
                                }),
                            ],
                        }),
                    },
                },
                {
                    weekNumber: 2,
                    dateRange: '09/03/2026 - 15/03/2026',
                    days: {
                        Monday: createDay({
                            morning: [
                                // Co-teacher session next week must NOT count for main teacher
                                createSession({
                                    id: 'coteacher-next-week',
                                    courseCode: 'CS301',
                                    courseName: 'Cơ sở dữ liệu',
                                    className: 'CNTT 18A',
                                    group: 'Nhóm 1',
                                    timeSlot: '1-3',
                                    periodCount: 3,
                                    teacher: 'Lê Văn C',
                                }),
                            ],
                        }),
                    },
                },
            ]);

            const index = buildScheduleIndex(schedule);
            const early = index.find(
                (s) => s.dateStr === '02/03/2026' && s.timeSlot === '1-3' && s.group === 'Nhóm 1',
            )!;
            const finalMorning = index.find(
                (s) => s.dateStr === '06/03/2026' && s.timeSlot === '1-3' && s.group === 'Nhóm 1',
            )!;
            const finalAfternoon = index.find(
                (s) => s.dateStr === '06/03/2026' && s.timeSlot === '6-8' && s.group === 'Nhóm 1',
            )!;
            const otherGroup = index.find(
                (s) => s.dateStr === '06/03/2026' && s.timeSlot === '4-5' && s.group === 'Nhóm 2',
            )!;

            expect(early).toBeDefined();
            expect(finalMorning).toBeDefined();
            expect(finalAfternoon).toBeDefined();
            expect(otherGroup).toBeDefined();

            expect(remainingFromThisSession(early, index, 'Nguyễn Văn A')).toBe(3);
            expect(remainingFromThisSession(finalMorning, index, 'Nguyễn Văn A')).toBe(2);
            expect(remainingFromThisSession(finalAfternoon, index, 'Nguyễn Văn A')).toBe(1);
            expect(remainingFromThisSession(otherGroup, index, 'Nguyễn Văn A')).toBe(1);
        });

        it('returns 0 safely for null/empty inputs', () => {
            expect(remainingFromThisSession(null, [], 'Nguyễn Văn A')).toBe(0);
            expect(remainingFromThisSession(undefined, undefined, 'Nguyễn Văn A')).toBe(0);
        });
    });

    describe('sortGroupProgress & getDefaultSortDir', () => {
        const makeGroup = (overrides: Partial<GroupProgressItem>): GroupProgressItem => ({
            key: `${overrides.code || 'C'}|${overrides.className || 'L'}|${overrides.group || 'G'}`,
            code: 'CS101',
            courseName: 'Môn học',
            className: 'CNTT 18A',
            group: 'Nhóm 1',
            type: CourseType.LT,
            done: 15,
            total: 30,
            percent: 50,
            doneSessions: 5,
            totalSessions: 10,
            remainingSessions: 5,
            lastSessionDateStr: '20/05/2026',
            ...overrides,
        });

        it('returns expected default sort directions per column', () => {
            expect(getDefaultSortDir('course')).toBe('asc');
            expect(getDefaultSortDir('classGroup')).toBe('asc');
            expect(getDefaultSortDir('periods')).toBe('desc');
            expect(getDefaultSortDir('sessions')).toBe('desc');
        });

        it('sorts sessions desc with incomplete 1 -> 2 -> 3 first, tie-broken by earlier lastSessionDateStr, and completed last', () => {
            const groups: GroupProgressItem[] = [
                makeGroup({ code: 'DONE_EARLY', remainingSessions: 0, doneSessions: 10, totalSessions: 10, lastSessionDateStr: '01/04/2026' }),
                makeGroup({ code: 'REM_5', remainingSessions: 5, doneSessions: 5, totalSessions: 10, lastSessionDateStr: '30/05/2026' }),
                makeGroup({ code: 'REM_2_LATE', remainingSessions: 2, doneSessions: 8, totalSessions: 10, lastSessionDateStr: '18/05/2026' }),
                makeGroup({ code: 'REM_1', remainingSessions: 1, doneSessions: 9, totalSessions: 10, lastSessionDateStr: '12/05/2026' }),
                makeGroup({ code: 'REM_2_EARLY', remainingSessions: 2, doneSessions: 8, totalSessions: 10, lastSessionDateStr: '10/05/2026' }),
                makeGroup({ code: 'REM_3', remainingSessions: 3, doneSessions: 7, totalSessions: 10, lastSessionDateStr: '22/05/2026' }),
                makeGroup({ code: 'DONE_LATE', remainingSessions: 0, doneSessions: 10, totalSessions: 10, lastSessionDateStr: '05/04/2026' }),
            ];

            const descSorted = sortGroupProgress(groups, 'sessions', 'desc');
            expect(descSorted.map((g) => g.code)).toEqual([
                'REM_1',
                'REM_2_EARLY',
                'REM_2_LATE',
                'REM_3',
                'REM_5',
                'DONE_EARLY',
                'DONE_LATE',
            ]);

            const ascSorted = sortGroupProgress(groups, 'sessions', 'asc');
            expect(ascSorted.map((g) => g.code)).toEqual([
                'DONE_LATE',
                'DONE_EARLY',
                'REM_5',
                'REM_3',
                'REM_2_LATE',
                'REM_2_EARLY',
                'REM_1',
            ]);
        });

        it('sorts course, classGroup, and periods in both directions', () => {
            const groups: GroupProgressItem[] = [
                makeGroup({ code: 'B', courseName: 'Mạng máy tính', className: 'CNTT 18B', group: 'Nhóm 2', percent: 80, done: 24, total: 30 }),
                makeGroup({ code: 'A', courseName: 'An toàn thông tin', className: 'CNTT 18A', group: 'Nhóm 1', percent: 40, done: 12, total: 30 }),
                makeGroup({ code: 'C', courseName: 'Trí tuệ nhân tạo', className: 'CNTT 18A', group: 'Nhóm 2', percent: 100, done: 45, total: 45 }),
            ];

            expect(sortGroupProgress(groups, 'course', 'asc').map((g) => g.code)).toEqual(['A', 'B', 'C']);
            expect(sortGroupProgress(groups, 'course', 'desc').map((g) => g.code)).toEqual(['C', 'B', 'A']);

            expect(sortGroupProgress(groups, 'classGroup', 'asc').map((g) => g.code)).toEqual(['A', 'C', 'B']);
            expect(sortGroupProgress(groups, 'classGroup', 'desc').map((g) => g.code)).toEqual(['B', 'C', 'A']);

            expect(sortGroupProgress(groups, 'periods', 'desc').map((g) => g.code)).toEqual(['C', 'B', 'A']);
            expect(sortGroupProgress(groups, 'periods', 'asc').map((g) => g.code)).toEqual(['A', 'B', 'C']);
        });
    });

    describe('date helpers & ui.store endingSoonThreshold', () => {
        beforeEach(() => {
            localStorage.clear();
            useUIStore.getState().resetAll();
        });

        it('parses and formats DD/MM/YYYY date strings accurately', () => {
            expect(parseDateStrToComparable('09/03/2026')).toBe(20260309);
            expect(parseDateStrToComparable('15/12/2025')).toBe(20251215);
            expect(parseDateStrToComparable('05/04')).toBe(405);
            expect(parseDateStrToComparable('invalid')).toBeNull();
            expect(formatShortDateDDMM('09/03/2026')).toBe('09/03');
            expect(formatShortDateDDMM(undefined)).toBe('');
        });

        it('validates endingSoonThreshold (0|1|2|3), persists to localStorage, and resets to 3', () => {
            expect(useUIStore.getState().endingSoonThreshold).toBe(3);

            useUIStore.getState().setEndingSoonThreshold(2);
            expect(useUIStore.getState().endingSoonThreshold).toBe(2);
            expect(localStorage.getItem(STORAGE_KEYS.endingSoonThreshold)).toBe('2');

            useUIStore.getState().setEndingSoonThreshold(0);
            expect(useUIStore.getState().endingSoonThreshold).toBe(0);
            expect(localStorage.getItem(STORAGE_KEYS.endingSoonThreshold)).toBe('0');

            // Invalid value passed at runtime should be ignored (preserving current valid state)
            useUIStore.getState().setEndingSoonThreshold(99 as unknown as 0 | 1 | 2 | 3);
            expect(useUIStore.getState().endingSoonThreshold).toBe(0);

            // Invalid value restored from storage/backup falls back to default 3
            useUIStore.getState().restoreEndingSoonThreshold('99');
            expect(useUIStore.getState().endingSoonThreshold).toBe(3);

            useUIStore.getState().setEndingSoonThreshold(1);
            useUIStore.getState().resetAll();
            expect(useUIStore.getState().endingSoonThreshold).toBe(3);
            expect(localStorage.getItem(STORAGE_KEYS.endingSoonThreshold)).toBeNull();
        });
    });
});
