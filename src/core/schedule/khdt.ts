/**
 * KHDT Academic Calendar Lookup — TdyTime
 * Source: 03-KHDT-2026-2027.xlsx (sheet "26-27")
 * Maps any schedule week dateRange or DD/MM/YYYY date to its official KHDT week number (1..52).
 */

export interface KhdtWeekEntry {
    readonly week: number;
    readonly startIso: string; // Monday YYYY-MM-DD
    readonly endIso: string;   // Friday YYYY-MM-DD (per KHDT sheet)
    readonly startUtcMs: number;
    readonly sundayUtcMs: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DD_MM_YYYY_REGEX = /(\d{2})\/(\d{2})\/(\d{4})/;
const YYYY_MM_DD_REGEX = /(\d{4})-(\d{2})-(\d{2})/;

const KHDT_2026_2027_RAW: ReadonlyArray<readonly [number, string, string]> = [
    [1, '2026-08-31', '2026-09-04'],
    [2, '2026-09-07', '2026-09-11'],
    [3, '2026-09-14', '2026-09-18'],
    [4, '2026-09-21', '2026-09-25'],
    [5, '2026-09-28', '2026-10-02'],
    [6, '2026-10-05', '2026-10-09'],
    [7, '2026-10-12', '2026-10-16'],
    [8, '2026-10-19', '2026-10-23'],
    [9, '2026-10-26', '2026-10-30'],
    [10, '2026-11-02', '2026-11-06'],
    [11, '2026-11-09', '2026-11-13'],
    [12, '2026-11-16', '2026-11-20'],
    [13, '2026-11-23', '2026-11-27'],
    [14, '2026-11-30', '2026-12-04'],
    [15, '2026-12-07', '2026-12-11'],
    [16, '2026-12-14', '2026-12-18'],
    [17, '2026-12-21', '2026-12-25'],
    [18, '2026-12-28', '2027-01-01'],
    [19, '2027-01-04', '2027-01-08'],
    [20, '2027-01-11', '2027-01-15'],
    [21, '2027-01-18', '2027-01-22'],
    [22, '2027-01-25', '2027-01-29'],
    [23, '2027-02-01', '2027-02-05'],
    [24, '2027-02-08', '2027-02-12'],
    [25, '2027-02-15', '2027-02-19'],
    [26, '2027-02-22', '2027-02-26'],
    [27, '2027-03-01', '2027-03-05'],
    [28, '2027-03-08', '2027-03-12'],
    [29, '2027-03-15', '2027-03-19'],
    [30, '2027-03-22', '2027-03-26'],
    [31, '2027-03-29', '2027-04-02'],
    [32, '2027-04-05', '2027-04-09'],
    [33, '2027-04-12', '2027-04-16'],
    [34, '2027-04-19', '2027-04-23'],
    [35, '2027-04-26', '2027-04-30'],
    [36, '2027-05-03', '2027-05-07'],
    [37, '2027-05-10', '2027-05-14'],
    [38, '2027-05-17', '2027-05-21'],
    [39, '2027-05-24', '2027-05-28'],
    [40, '2027-05-31', '2027-06-04'],
    [41, '2027-06-07', '2027-06-11'],
    [42, '2027-06-14', '2027-06-18'],
    [43, '2027-06-21', '2027-06-25'],
    [44, '2027-06-28', '2027-07-02'],
    [45, '2027-07-05', '2027-07-09'],
    [46, '2027-07-12', '2027-07-16'],
    [47, '2027-07-19', '2027-07-23'],
    [48, '2027-07-26', '2027-07-30'],
    [49, '2027-08-02', '2027-08-06'],
    [50, '2027-08-09', '2027-08-13'],
    [51, '2027-08-16', '2027-08-20'],
    [52, '2027-08-23', '2027-08-27'],
];

const parseValidUtcMs = (year: number, month: number, day: number): number | null => {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const ms = Date.UTC(year, month - 1, day);
    const check = new Date(ms);
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() !== month - 1 ||
        check.getUTCDate() !== day
    ) {
        return null;
    }
    return ms;
};

const parseIsoUtcMs = (iso: string): number => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
};

export const KHDT_2026_2027_WEEKS: readonly KhdtWeekEntry[] = KHDT_2026_2027_RAW.map(
    ([week, startIso, endIso]) => {
        const startUtcMs = parseIsoUtcMs(startIso);
        return {
            week,
            startIso,
            endIso,
            startUtcMs,
            sundayUtcMs: startUtcMs + 6 * MS_PER_DAY,
        };
    },
);

const extractStartUtcMs = (dateRangeOrDate?: string | null): number | null => {
    if (!dateRangeOrDate) return null;

    const dmy = dateRangeOrDate.match(DD_MM_YYYY_REGEX);
    if (dmy) {
        return parseValidUtcMs(Number(dmy[3]), Number(dmy[2]), Number(dmy[1]));
    }

    const ymd = dateRangeOrDate.match(YYYY_MM_DD_REGEX);
    if (ymd) {
        return parseValidUtcMs(Number(ymd[1]), Number(ymd[2]), Number(ymd[3]));
    }

    return null;
};

/**
 * Resolve the official KHDT week number (1..52) for a UMS dateRange (e.g. "22/02/2027 - 28/02/2027")
 * or a single date string ("14/12/2026" / "2026-12-14").
 * Returns `null` if the date falls outside known KHDT academic year calendars.
 */
export const resolveKhdtWeekNumber = (dateRangeOrDate?: string | null): number | null => {
    const targetUtcMs = extractStartUtcMs(dateRangeOrDate);
    if (targetUtcMs === null) return null;

    for (const entry of KHDT_2026_2027_WEEKS) {
        if (targetUtcMs >= entry.startUtcMs && targetUtcMs <= entry.sundayUtcMs) {
            return entry.week;
        }
    }

    return null;
};

/**
 * Resolve display week number aligned to KHDT when available,
 * falling back to the parsed sequential weekNumber for other academic years.
 */
export const getDisplayWeekNumber = (
    dateRange: string | undefined | null,
    fallbackWeekNumber: number,
): number => {
    return resolveKhdtWeekNumber(dateRange) ?? fallbackWeekNumber;
};
