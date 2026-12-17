/**
 * Academic Calendar Lookup Utilities — TdyTime (Hub-Ready)
 * Reuses KHDT_2026_2027_WEEKS and resolveKhdtWeekNumber from src/core/schedule/khdt.ts.
 * 100% pure, deterministic, local static lookups with zero network calls.
 */

import { KHDT_2026_2027_WEEKS, resolveKhdtWeekNumber } from '@/core/schedule/khdt';
import { ACADEMIC_CALENDAR_2026_2027 } from './academicCalendar.2026_2027';
import type { AcademicHoliday, AcademicMilestone } from './academicCalendar.types';

const STRICT_ISO_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const STRICT_DMY_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const isValidCalendarDate = (year: number, month: number, day: number): boolean => {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const check = new Date(Date.UTC(year, month - 1, day));
    return (
        check.getUTCFullYear() === year &&
        check.getUTCMonth() === month - 1 &&
        check.getUTCDate() === day
    );
};

const toIsoDate = (year: number, month: number, day: number): string | null => {
    if (!isValidCalendarDate(year, month, day)) return null;
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

const isoToUtcMs = (iso: string): number => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
};

/**
 * Normalize a Date, YYYY-MM-DD, or DD/MM/YYYY value into a validated YYYY-MM-DD string.
 * Returns null for invalid dates or unsupported formats.
 */
export const normalizeDateToIso = (dateOrIsoOrDmy: Date | string | null | undefined): string | null => {
    if (!dateOrIsoOrDmy) return null;

    if (dateOrIsoOrDmy instanceof Date) {
        if (Number.isNaN(dateOrIsoOrDmy.getTime())) return null;
        return toIsoDate(
            dateOrIsoOrDmy.getFullYear(),
            dateOrIsoOrDmy.getMonth() + 1,
            dateOrIsoOrDmy.getDate(),
        );
    }

    const trimmed = dateOrIsoOrDmy.trim();
    if (!trimmed) return null;

    const isoMatch = trimmed.match(STRICT_ISO_REGEX);
    if (isoMatch) {
        return toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }

    const dmyMatch = trimmed.match(STRICT_DMY_REGEX);
    if (dmyMatch) {
        return toIsoDate(Number(dmyMatch[3]), Number(dmyMatch[2]), Number(dmyMatch[1]));
    }

    return null;
};

// Pre-indexed O(1) lookup structures derived from the static dataset
const HOLIDAY_BY_ISO = new Map<string, AcademicHoliday>(
    ACADEMIC_CALENDAR_2026_2027.holidays.map((holiday) => [holiday.dateIso, holiday]),
);

const HOLIDAYS_WITH_UTC = ACADEMIC_CALENDAR_2026_2027.holidays.map((holiday) => ({
    holiday,
    utcMs: isoToUtcMs(holiday.dateIso),
}));

const KHDT_WEEK_BY_NUMBER = new Map(
    KHDT_2026_2027_WEEKS.map((entry) => [entry.week, entry]),
);

/**
 * Look up an official Vietnam national holiday for a specific date.
 * Accepts Date, YYYY-MM-DD, or DD/MM/YYYY.
 */
export const getHolidayForDate = (
    dateOrIsoOrDmy: Date | string | null | undefined,
): AcademicHoliday | null => {
    const iso = normalizeDateToIso(dateOrIsoOrDmy);
    if (!iso) return null;
    return HOLIDAY_BY_ISO.get(iso) ?? null;
};

/**
 * Return all official Vietnam national holidays occurring within a given KHDT week (Mon–Sun).
 */
export const getHolidaysInWeek = (
    khdtWeekNumber: number | null | undefined,
): AcademicHoliday[] => {
    if (typeof khdtWeekNumber !== 'number' || !Number.isInteger(khdtWeekNumber)) return [];
    const weekEntry = KHDT_WEEK_BY_NUMBER.get(khdtWeekNumber);
    if (!weekEntry) return [];

    return HOLIDAYS_WITH_UTC
        .filter(({ utcMs }) => utcMs >= weekEntry.startUtcMs && utcMs <= weekEntry.sundayUtcMs)
        .map(({ holiday }) => holiday);
};

/**
 * Return all public KHDT milestones active during a given KHDT week number (1..52).
 */
export const getMilestonesForWeek = (
    khdtWeekNumber: number | null | undefined,
): AcademicMilestone[] => {
    if (typeof khdtWeekNumber !== 'number' || !Number.isInteger(khdtWeekNumber)) return [];
    if (!KHDT_WEEK_BY_NUMBER.has(khdtWeekNumber)) return [];

    return ACADEMIC_CALENDAR_2026_2027.milestones.filter(
        (milestone) => khdtWeekNumber >= milestone.startWeek && khdtWeekNumber <= milestone.endWeek,
    );
};

/**
 * Return all public KHDT milestones active on a specific date.
 * Resolves the KHDT week via `resolveKhdtWeekNumber()` and returns `[]` for out-of-range dates.
 */
export const getMilestonesForDate = (
    dateOrIsoOrDmy: Date | string | null | undefined,
): AcademicMilestone[] => {
    const iso = normalizeDateToIso(dateOrIsoOrDmy);
    if (!iso) return [];
    const khdtWeek = resolveKhdtWeekNumber(iso);
    return getMilestonesForWeek(khdtWeek);
};

/**
 * Format an ISO date (YYYY-MM-DD) to compact DD/MM display.
 */
export const formatIsoToDayMonth = (dateIso: string): string => {
    const match = dateIso.match(STRICT_ISO_REGEX);
    if (!match) return dateIso;
    return `${match[3]}/${match[2]}`;
};

export const isEnglishLanguage = (lang?: string): boolean => {
    return Boolean(lang && lang.toLowerCase().startsWith('en'));
};

export const getLocalizedHolidayName = (holiday: AcademicHoliday, lang?: string): string =>
    isEnglishLanguage(lang) ? holiday.nameEn : holiday.nameVi;

export const getLocalizedHolidayShort = (holiday: AcademicHoliday, lang?: string): string =>
    isEnglishLanguage(lang) ? holiday.shortEn : holiday.shortVi;

export const getLocalizedMilestoneTitle = (milestone: AcademicMilestone, lang?: string): string =>
    isEnglishLanguage(lang) ? milestone.titleEn : milestone.titleVi;

export const getLocalizedMilestoneShort = (milestone: AcademicMilestone, lang?: string): string =>
    isEnglishLanguage(lang) ? milestone.shortEn : milestone.shortVi;

/**
 * Format a list of holidays within a week into a compact single-line summary
 * e.g. "Ngày Văn hóa VN (24/11)" or "Quốc khánh 2/9 (31/08–02/09)".
 */
export const formatWeekHolidaysSummary = (
    holidays: readonly AcademicHoliday[],
    lang?: string,
): string => {
    if (holidays.length === 0) return '';

    const groups: Array<{ label: string; dates: string[] }> = [];
    for (const holiday of holidays) {
        const label = getLocalizedHolidayShort(holiday, lang);
        const dateShort = formatIsoToDayMonth(holiday.dateIso);
        const last = groups[groups.length - 1];
        if (last && last.label === label) {
            last.dates.push(dateShort);
        } else {
            groups.push({ label, dates: [dateShort] });
        }
    }

    return groups
        .map(({ label, dates }) => {
            if (dates.length === 1) return `${label} (${dates[0]})`;
            return `${label} (${dates[0]}–${dates[dates.length - 1]})`;
        })
        .join(', ');
};
