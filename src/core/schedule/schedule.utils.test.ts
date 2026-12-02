import { describe, it, expect } from 'vitest';
import {
    isMainTeacher,
    createSessionFilter,
    isCurrentWeek,
    isPastWeek,
    type FilterState,
} from './schedule.utils';
import { CourseType, type CourseSession } from './schedule.types';

const makeSession = (overrides: Partial<CourseSession> = {}): CourseSession => ({
    id: 'INT101-LT-Monday-1-3',
    courseCode: 'INT101',
    courseName: 'Lập trình Web',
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

describe('schedule.utils — Step 1 Business Logic & Time Boundaries', () => {
    describe('isMainTeacher', () => {
        it('returns false when mainTeacherName is empty or contains only academic titles', () => {
            expect(isMainTeacher('Nguyễn Văn A', '')).toBe(false);
            expect(isMainTeacher('Nguyễn Văn A', '   ')).toBe(false);
            expect(isMainTeacher('Nguyễn Văn A', 'TS.')).toBe(false);
            expect(isMainTeacher('Nguyễn Văn A', 'ThS. GV.')).toBe(false);
        });

        it('returns true for unassigned teacher placeholders and matching normalized names', () => {
            expect(isMainTeacher('', 'TS. Nguyễn Văn A')).toBe(true);
            expect(isMainTeacher('Unknown', 'TS. Nguyễn Văn A')).toBe(true);
            expect(isMainTeacher('TS. Nguyễn Văn A', 'Nguyễn Văn A')).toBe(true);
            expect(isMainTeacher('ThS. Trần Thị B', 'TS. Nguyễn Văn A')).toBe(false);
        });
    });

    describe('createSessionFilter', () => {
        const baseFilters: FilterState = {
            search: '',
            className: '',
            room: '',
            teacher: '',
            sessionTime: '',
        };

        it('filters by sessionTime (morning/afternoon/evening)', () => {
            const morningFilter = createSessionFilter({ ...baseFilters, sessionTime: 'morning' });
            const afternoonFilter = createSessionFilter({ ...baseFilters, sessionTime: 'afternoon' });

            const morningSession = makeSession({ sessionTime: 'morning' });
            const afternoonSession = makeSession({ sessionTime: 'afternoon', timeSlot: '6-8' });

            expect(morningFilter(morningSession)).toBe(true);
            expect(morningFilter(afternoonSession)).toBe(false);
            expect(afternoonFilter(afternoonSession)).toBe(true);
            expect(afternoonFilter(morningSession)).toBe(false);
        });

        it('combines teacher, room, className, search, and sessionTime filters accurately', () => {
            const filter = createSessionFilter({
                search: 'web',
                className: 'CNTT1',
                room: 'A101',
                teacher: 'Nguyễn Văn A',
                sessionTime: 'morning',
            });

            expect(filter(makeSession())).toBe(true);
            expect(filter(makeSession({ teacher: 'Trần Thị B' }))).toBe(false);
            expect(filter(makeSession({ sessionTime: 'evening' }))).toBe(false);
        });
    });

    describe('isCurrentWeek and isPastWeek local wall-clock boundaries', () => {
        it('treats end-of-day on Sunday 23:30 as current week and not past', () => {
            const dateRange = '02/03/2026 - 08/03/2026';
            const sundayNight = new Date(2026, 2, 8, 23, 30, 0);
            const nextMonday = new Date(2026, 2, 9, 0, 5, 0);

            expect(isCurrentWeek(dateRange, sundayNight)).toBe(true);
            expect(isPastWeek(dateRange, sundayNight)).toBe(false);

            expect(isCurrentWeek(dateRange, nextMonday)).toBe(false);
            expect(isPastWeek(dateRange, nextMonday)).toBe(true);
        });
    });
});
