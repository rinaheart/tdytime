/**
 * Pure Progress & Group Analytics Calculation Utilities — StatisticsView
 * Provides both the O(N) precomputed sessionsIndex algorithm and the Legacy nested traversal algorithm
 * with strict equivalence guarantees across all standard and edge-case business rules.
 */

import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';
import {
    isSessionCancelled,
    resolveSessionPeriodRange,
    type FlatSession,
} from '@/core/schedule/schedule.index';
import { isMainTeacher, DATE_REGEX_GLOBAL } from '@/core/schedule/schedule.utils';
import { DAYS_OF_WEEK } from '@/core/constants';

export interface ProgressStat {
    percent: number;
    done: number;
    total: number;
}

export interface GroupProgressItem {
    key: string;
    code: string;
    courseName: string;
    className: string;
    group: string;
    type: CourseType;
    done: number;
    total: number;
    percent: number;
    doneSessions: number;
    totalSessions: number;
    remainingSessions: number;
    lastSessionDateStr?: string;
}

export type GroupProgressSortBy = 'course' | 'classGroup' | 'periods' | 'sessions';
export type SortDirection = 'asc' | 'desc';

export interface ScheduleProgressResult {
    progress: {
        today: ProgressStat;
        week: ProgressStat;
        month: ProgressStat;
        semester: ProgressStat;
    };
    groupProgress: GroupProgressItem[];
}

const EMPTY_PROGRESS_RESULT: ScheduleProgressResult = {
    progress: {
        today: { percent: 0, done: 0, total: 0 },
        week: { percent: 0, done: 0, total: 0 },
        month: { percent: 0, done: 0, total: 0 },
        semester: { percent: 0, done: 0, total: 0 },
    },
    groupProgress: [],
};

const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

const toValidPeriods = (periodCount: unknown): number => {
    if (typeof periodCount !== 'number' || !Number.isFinite(periodCount) || periodCount <= 0) return 0;
    return periodCount;
};

const toProgressStat = (done: number, total: number): ProgressStat => ({
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
    done,
    total,
});

/**
 * Parse a `DD/MM/YYYY` or `DD/MM` date string into a comparable numeric key (`YYYYMMDD` or `MMDD`).
 * Zero-allocation fast path for standard 10-char `DD/MM/YYYY` strings.
 */
export const parseDateStrToComparable = (dateStr?: string): number | null => {
    if (typeof dateStr !== 'string') return null;
    const trimmed = dateStr.trim();
    if (trimmed.length === 10 && trimmed.charCodeAt(2) === 47 && trimmed.charCodeAt(5) === 47) {
        const d = Number(trimmed.slice(0, 2));
        const m = Number(trimmed.slice(3, 5));
        const y = Number(trimmed.slice(6, 10));
        if (Number.isInteger(d) && Number.isInteger(m) && Number.isInteger(y) && d >= 1 && m >= 1 && y >= 1) {
            return y * 10000 + m * 100 + d;
        }
        return null;
    }
    const parts = trimmed.split('/');
    if (parts.length === 3) {
        const d = Number(parts[0]);
        const m = Number(parts[1]);
        const y = Number(parts[2]);
        if (Number.isInteger(d) && Number.isInteger(m) && Number.isInteger(y) && d >= 1 && m >= 1 && y >= 1) {
            return y * 10000 + m * 100 + d;
        }
        return null;
    }
    if (parts.length === 2) {
        const d = Number(parts[0]);
        const m = Number(parts[1]);
        if (Number.isInteger(d) && Number.isInteger(m) && d >= 1 && m >= 1) {
            return m * 100 + d;
        }
        return null;
    }
    return null;
};

/** Format `DD/MM/YYYY` as short `DD/MM` for compact UI display */
export const formatShortDateDDMM = (dateStr?: string): string => {
    if (!dateStr) return '';
    const trimmed = dateStr.trim();
    const parts = trimmed.split('/');
    if (parts.length >= 2) {
        const d = parts[0].padStart(2, '0');
        const m = parts[1].padStart(2, '0');
        return `${d}/${m}`;
    }
    return trimmed;
};

/**
 * Find all 1-based week indices whose dateRange covers `now` [weekStart 00:00:00, weekStart + 7 days).
 */
export const findMatchingWeekIndices = (
    data: ScheduleData | null | undefined,
    now: Date,
): Set<number> => {
    const matched = new Set<number>();
    if (!data || !Array.isArray(data.weeks)) return matched;
    for (let i = 0; i < data.weeks.length; i++) {
        const w = data.weeks[i];
        if (!w || typeof w.dateRange !== 'string') continue;
        const matches = w.dateRange.match(DATE_REGEX_GLOBAL);
        if (!matches || matches.length === 0) continue;
        const [ds, ms, ys] = matches[0].split('/').map(Number);
        if (!ds || !ms || !ys) continue;
        const weekStart = new Date(ys, ms - 1, ds, 0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        if (now >= weekStart && now < weekEnd) matched.add(i + 1);
    }
    return matched;
};

interface InternalGroupAccumulator {
    code: string;
    courseName: string;
    className: string;
    group: string;
    type: CourseType;
    done: number;
    total: number;
    doneSessions: number;
    totalSessions: number;
    lastDateNum: number;
    lastSessionDateStr?: string;
}

const finalizeGroupProgress = (groupMap: Map<string, InternalGroupAccumulator>): GroupProgressItem[] =>
    Array.from(groupMap.entries()).map(([key, item]) => {
        const result: GroupProgressItem = {
            key,
            code: item.code,
            courseName: item.courseName,
            className: item.className,
            group: item.group,
            type: item.type,
            done: item.done,
            total: item.total,
            percent: item.total > 0 ? Math.round((item.done / item.total) * 100) : 0,
            doneSessions: item.doneSessions,
            totalSessions: item.totalSessions,
            remainingSessions: item.totalSessions - item.doneSessions,
        };
        if (item.lastSessionDateStr) {
            result.lastSessionDateStr = item.lastSessionDateStr;
        }
        return result;
    });

/**
 * Optimized O(N) single-pass progress calculation using precomputed `sessionsIndex`.
 */
export const calculateProgressFromIndex = (
    data: ScheduleData | null | undefined,
    sessionsIndex: FlatSession[] | null | undefined,
    now: Date,
    teacherName: string,
): ScheduleProgressResult => {
    if (
        !data ||
        !Array.isArray(data.weeks) ||
        data.weeks.length === 0 ||
        !sessionsIndex ||
        sessionsIndex.length === 0
    ) {
        return EMPTY_PROGRESS_RESULT;
    }

    let todayT = 0,
        todayD = 0,
        weekT = 0,
        weekD = 0,
        monthT = 0,
        monthD = 0,
        semT = 0,
        semD = 0;

    const groupMap = new Map<string, InternalGroupAccumulator>();

    const overrides = data.overrides;
    const hasOverrides = Boolean(overrides && Object.keys(overrides).length > 0);
    const nowTs = now.getTime();
    const todayStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
    const monthSuffix = `/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
    const currentWeekIndices = findMatchingWeekIndices(data, now);

    for (let i = 0; i < sessionsIndex.length; i++) {
        const s = sessionsIndex[i];
        if (!s || isSessionCancelled(s as unknown as Record<string, unknown>)) continue;
        const p = toValidPeriods(s.periodCount);
        if (p <= 0) continue;
        if (!isMainTeacher(s.teacher, teacherName)) continue;

        const effectiveType =
            hasOverrides && overrides![s.courseCode] ? overrides![s.courseCode] : s.type;
        const isToday = s.dateStr === todayStr;
        let finished: boolean;

        if (isToday) {
            if (s.hasValidEndTime === false) {
                finished = false;
            } else if (
                effectiveType !== s.type ||
                s.hasValidEndTime === undefined ||
                !Number.isFinite(s.endTs)
            ) {
                const resolved = resolveSessionPeriodRange(s.timeSlot, effectiveType);
                if (!resolved) {
                    finished = false;
                } else {
                    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
                    finished =
                        resolved.periodEnd.end[0] * 60 + resolved.periodEnd.end[1] <=
                        currentTotalMin;
                }
            } else {
                finished = s.endTs <= nowTs;
            }
        } else if (Number.isFinite(s.endTs)) {
            finished = s.endTs <= nowTs;
        } else {
            finished = false;
        }

        semT += p;
        if (finished) semD += p;

        if (currentWeekIndices.has(s.weekIdx)) {
            weekT += p;
            if (finished) weekD += p;
        }

        if (isToday) {
            todayT += p;
            if (finished) todayD += p;
        }

        if (typeof s.dateStr === 'string' && s.dateStr.endsWith(monthSuffix)) {
            monthT += p;
            if (finished) monthD += p;
        }

        const gKey = `${s.courseCode || ''}|${s.className || ''}|${s.group || ''}`;
        let gEntry = groupMap.get(gKey);
        if (!gEntry) {
            gEntry = {
                code: s.courseCode || '',
                courseName: s.courseName || s.courseCode || '',
                className: s.className || '',
                group: s.group || '',
                type: effectiveType,
                done: 0,
                total: 0,
                doneSessions: 0,
                totalSessions: 0,
                lastDateNum: -1,
            };
            groupMap.set(gKey, gEntry);
        }
        gEntry.total += p;
        if (finished) gEntry.done += p;
        gEntry.totalSessions += 1;
        if (finished) gEntry.doneSessions += 1;

        const dateNum = parseDateStrToComparable(s.dateStr);
        if (dateNum !== null && dateNum >= gEntry.lastDateNum) {
            gEntry.lastDateNum = dateNum;
            gEntry.lastSessionDateStr = s.dateStr;
        }
    }

    return {
        progress: {
            today: toProgressStat(todayD, todayT),
            week: toProgressStat(weekD, weekT),
            month: toProgressStat(monthD, monthT),
            semester: toProgressStat(semD, semT),
        },
        groupProgress: finalizeGroupProgress(groupMap),
    };
};

/**
 * Legacy nested-loop progress calculation over `data.weeks` -> `DAYS_OF_WEEK` -> shifts.
 * Used as fallback when `sessionsIndex` is not provided and as reference oracle in unit tests.
 */
export const calculateProgressLegacy = (
    data: ScheduleData | null | undefined,
    now: Date,
    teacherName: string,
): ScheduleProgressResult => {
    if (!data || !Array.isArray(data.weeks) || data.weeks.length === 0) {
        return EMPTY_PROGRESS_RESULT;
    }

    let todayT = 0,
        todayD = 0,
        weekT = 0,
        weekD = 0,
        monthT = 0,
        monthD = 0,
        semT = 0,
        semD = 0;

    const groupMap = new Map<string, InternalGroupAccumulator>();

    const overrides = data.overrides || {};
    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
    const todayDate = new Date(now);
    todayDate.setHours(0, 0, 0, 0);
    const seenKeys = new Set<string>();

    const isSessionFinished = (
        s: { timeSlot?: string },
        effectiveType: CourseType,
        sessionDate: Date,
    ): boolean => {
        const d = new Date(sessionDate);
        d.setHours(0, 0, 0, 0);
        if (d < todayDate) return true;
        if (d > todayDate) return false;
        const resolved = resolveSessionPeriodRange(s.timeSlot, effectiveType);
        if (!resolved) return false;
        return resolved.periodEnd.end[0] * 60 + resolved.periodEnd.end[1] <= currentTotalMin;
    };

    data.weeks.forEach((w, wIdx) => {
        if (!w || !w.days || typeof w.dateRange !== 'string') return;
        const matches = w.dateRange.match(DATE_REGEX_GLOBAL);
        if (!matches || matches.length === 0) return;
        const [ds, ms, ys] = matches[0].split('/').map(Number);
        if (!ds || !ms || !ys) return;

        const weekStart = new Date(ys, ms - 1, ds, 0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        const isCurrentWeek = now >= weekStart && now < weekEnd;
        const weekIdx = wIdx + 1;

        DAYS_OF_WEEK.forEach((dName, dIdx) => {
            const dayObj = w.days[dName] as unknown as Record<string, unknown> | undefined;
            if (!dayObj) return;
            const targetDate = new Date(weekStart);
            targetDate.setDate(weekStart.getDate() + dIdx);
            const targetDay = targetDate.getDate();
            const targetMonth = targetDate.getMonth() + 1;
            const targetYear = targetDate.getFullYear();
            const targetDateStr = `${pad2(targetDay)}/${pad2(targetMonth)}/${targetYear}`;
            const targetDateNum = targetYear * 10000 + targetMonth * 100 + targetDay;

            const isToday = targetDate.getTime() === todayDate.getTime();
            const isCurrentMonth =
                targetDate.getMonth() === now.getMonth() &&
                targetDate.getFullYear() === now.getFullYear();

            (['morning', 'afternoon', 'evening', 'night'] as const).forEach((shiftKey) => {
                const shiftSessions = dayObj[shiftKey];
                if (!Array.isArray(shiftSessions)) return;

                shiftSessions.forEach((s) => {
                    if (!s || isSessionCancelled(s)) return;
                    const p = toValidPeriods(s.periodCount);
                    if (p <= 0) return;
                    if (!isMainTeacher(s.teacher, teacherName)) return;

                    const rawSlot = String(s.timeSlot || '');
                    const dedupKey = `${weekIdx}|${dIdx}|${shiftKey}|${s.courseCode || ''}|${s.className || ''}|${s.group || ''}|${rawSlot}|${s.room || ''}|${s.teacher || ''}`;
                    if (seenKeys.has(dedupKey)) return;
                    seenKeys.add(dedupKey);

                    const effectiveType = overrides[s.courseCode] || s.type;
                    const finished = isSessionFinished(s, effectiveType, targetDate);

                    semT += p;
                    if (finished) semD += p;

                    if (isCurrentWeek) {
                        weekT += p;
                        if (finished) weekD += p;
                    }

                    if (isToday) {
                        todayT += p;
                        if (finished) todayD += p;
                    }

                    if (isCurrentMonth) {
                        monthT += p;
                        if (finished) monthD += p;
                    }

                    const gKey = `${s.courseCode || ''}|${s.className || ''}|${s.group || ''}`;
                    let gEntry = groupMap.get(gKey);
                    if (!gEntry) {
                        gEntry = {
                            code: s.courseCode || '',
                            courseName: s.courseName || s.courseCode || '',
                            className: s.className || '',
                            group: s.group || '',
                            type: effectiveType,
                            done: 0,
                            total: 0,
                            doneSessions: 0,
                            totalSessions: 0,
                            lastDateNum: -1,
                        };
                        groupMap.set(gKey, gEntry);
                    }
                    gEntry.total += p;
                    if (finished) gEntry.done += p;
                    gEntry.totalSessions += 1;
                    if (finished) gEntry.doneSessions += 1;

                    if (targetDateNum >= gEntry.lastDateNum) {
                        gEntry.lastDateNum = targetDateNum;
                        gEntry.lastSessionDateStr = targetDateStr;
                    }
                });
            });
        });
    });

    return {
        progress: {
            today: toProgressStat(todayD, todayT),
            week: toProgressStat(weekD, weekT),
            month: toProgressStat(monthD, monthT),
            semester: toProgressStat(semD, semT),
        },
        groupProgress: finalizeGroupProgress(groupMap),
    };
};

/**
 * Unified entry point used by `StatisticsView`.
 * Uses `sessionsIndex` when available; falls back to `calculateProgressLegacy` only if `sessionsIndex` is null/undefined.
 */
export const calculateScheduleProgress = (
    data: ScheduleData | null | undefined,
    sessionsIndex: FlatSession[] | null | undefined,
    now: Date,
    teacherName: string,
): ScheduleProgressResult => {
    if (!data || !Array.isArray(data.weeks) || data.weeks.length === 0) {
        return EMPTY_PROGRESS_RESULT;
    }
    if (Array.isArray(sessionsIndex) && sessionsIndex.length > 0) {
        return calculateProgressFromIndex(data, sessionsIndex, now, teacherName);
    }
    return calculateProgressLegacy(data, now, teacherName);
};

/**
 * Counts how many non-cancelled sessions of the same `(courseCode, className, group)` belonging
 * to the main teacher have `endTs >= session.endTs`.
 *
 * Example: When a class has 2 final sessions on the same day (morning + afternoon):
 * - Morning session returns `2` ("Còn 2 buổi")
 * - Afternoon session returns `1` ("Buổi cuối")
 */
export const remainingFromThisSession = (
    session: Pick<FlatSession, 'courseCode' | 'className' | 'group' | 'endTs'> | null | undefined,
    sessionsIndex: readonly FlatSession[] | null | undefined,
    teacherName: string,
): number => {
    if (
        !session ||
        !Array.isArray(sessionsIndex) ||
        sessionsIndex.length === 0 ||
        !Number.isFinite(session.endTs)
    ) {
        return 0;
    }

    const targetCode = session.courseCode || '';
    const targetClass = session.className || '';
    const targetGroup = session.group || '';
    const targetEndTs = session.endTs;

    let count = 0;
    for (let i = 0; i < sessionsIndex.length; i++) {
        const s = sessionsIndex[i];
        if (!s || isSessionCancelled(s as unknown as Record<string, unknown>)) continue;
        if (toValidPeriods(s.periodCount) <= 0) continue;
        if (!isMainTeacher(s.teacher, teacherName)) continue;
        if (
            (s.courseCode || '') === targetCode &&
            (s.className || '') === targetClass &&
            (s.group || '') === targetGroup &&
            Number.isFinite(s.endTs) &&
            s.endTs >= targetEndTs
        ) {
            count += 1;
        }
    }
    return count;
};

/** Default sort direction on first click for each GroupProgressCard column */
export const getDefaultSortDir = (col: GroupProgressSortBy): SortDirection =>
    col === 'course' || col === 'classGroup' ? 'asc' : 'desc';

/**
 * Pure comparator for `GroupProgressCard` table & mobile sort bar.
 * Special rule for `sessions`:
 * - `desc` (ending-soon priority): incomplete classes (`remainingSessions > 0`) first, sorted
 *   by `remainingSessions` ascending (`1 -> 2 -> 3 -> ...`), tie-broken by earlier `lastSessionDateStr`;
 *   completed classes (`remainingSessions === 0`) pushed to the bottom.
 * - `asc`: exact reverse order.
 */
export const sortGroupProgress = (
    groups: readonly GroupProgressItem[],
    sortBy: GroupProgressSortBy,
    sortDir: SortDirection,
    abbreviations: Record<string, string> = {},
): GroupProgressItem[] => {
    const compareAlphaTieBreaker = (a: GroupProgressItem, b: GroupProgressItem): number => {
        const nameA = abbreviations[a.courseName] || a.courseName;
        const nameB = abbreviations[b.courseName] || b.courseName;
        const cmpName = nameA.localeCompare(nameB, 'vi');
        if (cmpName !== 0) return cmpName;
        const cmpClass = a.className.localeCompare(b.className, 'vi');
        if (cmpClass !== 0) return cmpClass;
        return a.group.localeCompare(b.group, 'vi');
    };

    const dirMultiplier = sortDir === 'asc' ? 1 : -1;

    return [...groups].sort((a, b) => {
        switch (sortBy) {
            case 'course': {
                const nameA = abbreviations[a.courseName] || a.courseName;
                const nameB = abbreviations[b.courseName] || b.courseName;
                const cmp = nameA.localeCompare(nameB, 'vi');
                if (cmp !== 0) return cmp * dirMultiplier;
                const cmpClass = a.className.localeCompare(b.className, 'vi');
                if (cmpClass !== 0) return cmpClass * dirMultiplier;
                return a.group.localeCompare(b.group, 'vi') * dirMultiplier;
            }
            case 'classGroup': {
                const cmpClass = a.className.localeCompare(b.className, 'vi');
                if (cmpClass !== 0) return cmpClass * dirMultiplier;
                const cmpGroup = a.group.localeCompare(b.group, 'vi');
                if (cmpGroup !== 0) return cmpGroup * dirMultiplier;
                return compareAlphaTieBreaker(a, b);
            }
            case 'periods': {
                const cmpDone = a.done - b.done;
                if (cmpDone !== 0) return cmpDone * dirMultiplier;
                const cmpTotal = a.total - b.total;
                if (cmpTotal !== 0) return cmpTotal * dirMultiplier;
                return compareAlphaTieBreaker(a, b);
            }
            case 'sessions': {
                const aDone = a.remainingSessions <= 0;
                const bDone = b.remainingSessions <= 0;
                // Compute priority order for 'desc' (ending-soon first), then negate for 'asc'
                let priorityCmp = 0;
                if (aDone !== bDone) {
                    priorityCmp = aDone ? 1 : -1;
                } else if (!aDone && !bDone) {
                    if (a.remainingSessions !== b.remainingSessions) {
                        priorityCmp = a.remainingSessions - b.remainingSessions;
                    } else {
                        const dateA = parseDateStrToComparable(a.lastSessionDateStr) ?? Number.MAX_SAFE_INTEGER;
                        const dateB = parseDateStrToComparable(b.lastSessionDateStr) ?? Number.MAX_SAFE_INTEGER;
                        priorityCmp = dateA - dateB;
                    }
                } else {
                    const dateA = parseDateStrToComparable(a.lastSessionDateStr) ?? Number.MAX_SAFE_INTEGER;
                    const dateB = parseDateStrToComparable(b.lastSessionDateStr) ?? Number.MAX_SAFE_INTEGER;
                    priorityCmp = dateA - dateB;
                }
                if (priorityCmp !== 0) {
                    return sortDir === 'desc' ? priorityCmp : -priorityCmp;
                }
                return compareAlphaTieBreaker(a, b);
            }
            default:
                return compareAlphaTieBreaker(a, b);
        }
    });
};
