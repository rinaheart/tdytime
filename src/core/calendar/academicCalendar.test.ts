import { describe, it, expect } from 'vitest';
import {
    ACADEMIC_CALENDAR_2026_2027,
    normalizeDateToIso,
    getHolidayForDate,
    getHolidaysInWeek,
    getMilestonesForWeek,
    getMilestonesForDate,
    formatIsoToDayMonth,
    formatWeekHolidaysSummary,
    getLocalizedHolidayName,
    getLocalizedHolidayShort,
    getLocalizedMilestoneTitle,
    getLocalizedMilestoneShort,
} from './index';
import { KHDT_2026_2027_WEEKS } from '@/core/schedule/khdt';

describe('ACADEMIC_CALENDAR_2026_2027 dataset & privacy guardrails', () => {
    it('matches the hub-ready v1.0 schema and exact 2026-2027 bounds', () => {
        expect(ACADEMIC_CALENDAR_2026_2027.schemaVersion).toBe('1.0');
        expect(ACADEMIC_CALENDAR_2026_2027.academicYear).toBe('2026-2027');
        expect(ACADEMIC_CALENDAR_2026_2027.holidays).toHaveLength(17);
        expect(ACADEMIC_CALENDAR_2026_2027.milestones).toHaveLength(7);

        // All holidays strictly within 2026-08-31 .. 2027-08-29 and unique dates
        const seenDates = new Set<string>();
        for (const holiday of ACADEMIC_CALENDAR_2026_2027.holidays) {
            expect(holiday.dateIso >= '2026-08-31').toBe(true);
            expect(holiday.dateIso <= '2027-08-29').toBe(true);
            expect(seenDates.has(holiday.dateIso)).toBe(false);
            seenDates.add(holiday.dateIso);
        }

        // All milestones align 1:1 with KHDT_2026_2027_WEEKS startIso / endIso
        const weekMap = new Map(KHDT_2026_2027_WEEKS.map((w) => [w.week, w]));
        for (const milestone of ACADEMIC_CALENDAR_2026_2027.milestones) {
            expect(['exam', 'graduation_practicum', 'tet', 'summer']).toContain(milestone.type);
            expect(weekMap.get(milestone.startWeek)?.startIso).toBe(milestone.startIso);
            expect(weekMap.get(milestone.endWeek)?.endIso).toBe(milestone.endIso);
        }
    });

    it('contains zero private class codes, clinical practice, lab practice, or GDQP schedules', () => {
        const serialized = JSON.stringify(ACADEMIC_CALENDAR_2026_2027);
        expect(serialized).not.toMatch(/CĐĐD|CĐHS|GDQP|lâm sàng|bệnh viện|cộng đồng/i);
    });
});

describe('getHolidayForDate & normalizeDateToIso', () => {
    it('accepts Date, YYYY-MM-DD, and DD/MM/YYYY formats interchangeably', () => {
        const fromIso = getHolidayForDate('2026-11-24');
        const fromDmy = getHolidayForDate('24/11/2026');
        const fromDate = getHolidayForDate(new Date(2026, 10, 24, 14, 30, 0));

        expect(fromIso?.id).toBe('vn-2026-culture-day');
        expect(fromDmy).toEqual(fromIso);
        expect(fromDate).toEqual(fromIso);
        expect(fromIso?.nameVi).toBe('Ngày Văn hóa Việt Nam');
        expect(fromIso?.isCompensatory).toBe(false);
    });

    it('resolves exact boundary holidays and statutory compensatory flags', () => {
        const swapNationalDay = getHolidayForDate('2026-08-31');
        expect(swapNationalDay?.isCompensatory).toBe(true);
        expect(swapNationalDay?.nameVi).toContain('Quốc khánh 2/9');

        expect(getHolidayForDate('2026-09-01')?.isCompensatory).toBe(false);
        expect(getHolidayForDate('2026-09-02')?.isCompensatory).toBe(false);
        expect(getHolidayForDate('2027-01-01')?.nameVi).toBe('Tết Dương lịch');

        // Lunar New Year 2027: 5 statutory days + 2 compensatory days
        for (const iso of ['2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08']) {
            const h = getHolidayForDate(iso);
            expect(h).not.toBeNull();
            expect(h?.isCompensatory).toBe(false);
        }
        for (const iso of ['2027-02-09', '2027-02-10']) {
            const h = getHolidayForDate(iso);
            expect(h).not.toBeNull();
            expect(h?.isCompensatory).toBe(true);
        }

        expect(getHolidayForDate('2027-04-16')?.nameVi).toContain('Giỗ Tổ Hùng Vương');
        expect(getHolidayForDate('2027-04-30')?.isCompensatory).toBe(false);
        expect(getHolidayForDate('2027-05-01')?.isCompensatory).toBe(false);
        expect(getHolidayForDate('2027-05-03')?.isCompensatory).toBe(true);
        expect(getHolidayForDate('2027-07-27')?.nameVi).toContain('27/7');
    });

    it('returns null for normal days, invalid calendar dates, and out-of-range years', () => {
        expect(getHolidayForDate('2026-10-15')).toBeNull();
        expect(getHolidayForDate('2026-08-30')).toBeNull();
        expect(getHolidayForDate('2027-08-30')).toBeNull();
        expect(getHolidayForDate('2025-09-02')).toBeNull();
        expect(getHolidayForDate('2028-01-01')).toBeNull();
        expect(getHolidayForDate('31/02/2027')).toBeNull();
        expect(getHolidayForDate('2027-02-29')).toBeNull();
        expect(getHolidayForDate(new Date('invalid'))).toBeNull();
        expect(getHolidayForDate(null)).toBeNull();
        expect(normalizeDateToIso('not-a-date')).toBeNull();
    });
});

describe('getHolidaysInWeek', () => {
    it('returns all holidays within each matching KHDT week (Mon–Sun)', () => {
        expect(getHolidaysInWeek(1).map((h) => h.dateIso)).toEqual([
            '2026-08-31',
            '2026-09-01',
            '2026-09-02',
        ]);
        expect(getHolidaysInWeek(13).map((h) => h.dateIso)).toEqual(['2026-11-24']);
        expect(getHolidaysInWeek(18).map((h) => h.dateIso)).toEqual(['2027-01-01']);
        // W23 is 2027-02-01..2027-02-07 (includes Sat 06/02 and Sun 07/02)
        expect(getHolidaysInWeek(23).map((h) => h.dateIso)).toEqual([
            '2027-02-04',
            '2027-02-05',
            '2027-02-06',
            '2027-02-07',
        ]);
        expect(getHolidaysInWeek(24).map((h) => h.dateIso)).toEqual([
            '2027-02-08',
            '2027-02-09',
            '2027-02-10',
        ]);
        expect(getHolidaysInWeek(33).map((h) => h.dateIso)).toEqual(['2027-04-16']);
        // W35 is 2027-04-26..2027-05-02 (includes Fri 30/04 and Sat 01/05)
        expect(getHolidaysInWeek(35).map((h) => h.dateIso)).toEqual([
            '2027-04-30',
            '2027-05-01',
        ]);
        expect(getHolidaysInWeek(36).map((h) => h.dateIso)).toEqual(['2027-05-03']);
        expect(getHolidaysInWeek(48).map((h) => h.dateIso)).toEqual(['2027-07-27']);
    });

    it('returns empty array for holiday-free weeks and invalid/out-of-range weeks', () => {
        expect(getHolidaysInWeek(2)).toEqual([]);
        expect(getHolidaysInWeek(16)).toEqual([]);
        expect(getHolidaysInWeek(0)).toEqual([]);
        expect(getHolidaysInWeek(53)).toEqual([]);
        expect(getHolidaysInWeek(null)).toEqual([]);
        expect(getHolidaysInWeek(undefined)).toEqual([]);
        expect(getHolidaysInWeek(1.5)).toEqual([]);
    });
});

describe('getMilestonesForWeek & getMilestonesForDate', () => {
    it('resolves exact KHDT public milestones for every configured week range', () => {
        expect(getMilestonesForWeek(16)).toEqual([]);
        expect(getMilestonesForWeek(17).map((m) => m.id)).toEqual(['exam-hk1-y3']);
        expect(getMilestonesForWeek(18).map((m) => m.id)).toEqual(['exam-hk1-y3']);
        expect(getMilestonesForWeek(19)).toEqual([]);
        expect(getMilestonesForWeek(20).map((m) => m.id)).toEqual(['exam-hk1-y12']);
        expect(getMilestonesForWeek(22).map((m) => m.id)).toEqual(['exam-hk1-y12']);
        expect(getMilestonesForWeek(23).map((m) => m.id)).toEqual(['tet-2027']);
        expect(getMilestonesForWeek(25).map((m) => m.id)).toEqual(['tet-2027']);
        expect(getMilestonesForWeek(32).map((m) => m.id)).toEqual(['exam-hk2-y3']);
        expect(getMilestonesForWeek(33).map((m) => m.id)).toEqual(['exam-hk2-y3']);
        expect(getMilestonesForWeek(34).map((m) => m.id)).toEqual(['tttn-y3']);
        expect(getMilestonesForWeek(43).map((m) => m.id)).toEqual(['tttn-y3']);
        expect(getMilestonesForWeek(44)).toEqual([]);
        expect(getMilestonesForWeek(45).map((m) => m.id)).toEqual(['exam-hk2-y12']);
        expect(getMilestonesForWeek(47).map((m) => m.id)).toEqual(['exam-hk2-y12']);
        expect(getMilestonesForWeek(48).map((m) => m.id)).toEqual(['summer-y12']);
        expect(getMilestonesForWeek(52).map((m) => m.id)).toEqual(['summer-y12']);
    });

    it('resolves milestones by Date, ISO, and DD/MM/YYYY including Sundays and returns [] out of range', () => {
        // Sunday 2027-01-03 is the closing Sunday of W18 (exam-hk1-y3)
        expect(getMilestonesForDate('2027-01-03').map((m) => m.id)).toEqual(['exam-hk1-y3']);
        expect(getMilestonesForDate('03/01/2027').map((m) => m.id)).toEqual(['exam-hk1-y3']);
        expect(getMilestonesForDate(new Date(2027, 1, 15, 8, 0, 0)).map((m) => m.id)).toEqual(['tet-2027']);
        // Sunday 2027-08-29 is the closing Sunday of W52 (summer-y12)
        expect(getMilestonesForDate('2027-08-29').map((m) => m.id)).toEqual(['summer-y12']);

        // Out-of-range dates
        expect(getMilestonesForDate('2026-08-30')).toEqual([]);
        expect(getMilestonesForDate('2027-08-30')).toEqual([]);
        expect(getMilestonesForDate('2025-12-25')).toEqual([]);
        expect(getMilestonesForDate(null)).toEqual([]);
    });
});

describe('localization & summary formatting helpers', () => {
    it('formats compact holiday summaries and localized labels cleanly', () => {
        const w1Holidays = getHolidaysInWeek(1);
        expect(formatWeekHolidaysSummary(w1Holidays, 'vi')).toBe('Quốc khánh 2/9 (31/08–02/09)');
        expect(formatWeekHolidaysSummary(w1Holidays, 'en')).toBe('National Day (31/08–02/09)');

        const w35Holidays = getHolidaysInWeek(35);
        expect(formatWeekHolidaysSummary(w35Holidays, 'vi')).toBe(
            'Chiến thắng 30/4 (30/04), Quốc tế LĐ 1/5 (01/05)',
        );

        const cultureDay = getHolidayForDate('2026-11-24')!;
        expect(getLocalizedHolidayName(cultureDay, 'vi')).toBe('Ngày Văn hóa Việt Nam');
        expect(getLocalizedHolidayName(cultureDay, 'en')).toBe('Vietnam Culture Day');
        expect(getLocalizedHolidayShort(cultureDay, 'en')).toBe('VN Culture Day');
        expect(formatIsoToDayMonth('2026-11-24')).toBe('24/11');

        const tttn = getMilestonesForWeek(34)[0];
        expect(getLocalizedMilestoneTitle(tttn, 'vi')).toBe('Thực tế tốt nghiệp (Năm 3)');
        expect(getLocalizedMilestoneTitle(tttn, 'en')).toBe('Graduation Practicum (Year 3)');
        expect(getLocalizedMilestoneShort(tttn, 'vi')).toBe('TTTN');
        expect(getLocalizedMilestoneShort(tttn, 'en')).toBe('Practicum');
    });
});
