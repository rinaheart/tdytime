/**
 * Schedule Diff Engine — TdyTime
 *
 * Pure, deterministic O(N) 3-pass comparison between an active schedule and an
 * incoming schedule for the same lecturer and semester:
 *   Pass 1: Exact match (unchanged)
 *   Pass 2: Same-day modification (room / timeSlot / shift / teacher changed)
 *   Pass 3: Same-week rescheduling (moved to another day in the same week)
 *   Leftovers: Added / Removed sessions
 */

import { CourseType, type Metadata, type ScheduleData } from './schedule.types';
import { buildScheduleIndex, type FlatSession } from './schedule.index';
import {
    formatGroup,
    formatRoom,
    formatSemester,
    isMainTeacher,
    normalizeTeacherName,
} from './schedule.utils';

export type DiffFieldKey = 'date' | 'room' | 'timeSlot' | 'shift' | 'teacher';
export type DiffEntryKind = 'modified' | 'added' | 'removed';
export type DiffTimeScope = 'upcoming' | 'all';

export interface DiffSessionSnapshot {
    dateStr: string;
    dayOfWeek: string;
    weekIdx: number;
    weekRange: string;
    shift: 'morning' | 'afternoon' | 'evening' | 'night';
    timeSlot: string;
    timeRangeStr: string;
    periodCount: number;
    courseCode: string;
    courseName: string;
    className: string;
    group: string;
    room: string;
    teacher: string;
    type: CourseType;
    startTs: number;
    endTs: number;
    isMainTeacher: boolean;
}

export interface ScheduleDiffEntry {
    id: string;
    kind: DiffEntryKind;
    changedFields: DiffFieldKey[];
    before: DiffSessionSnapshot | null;
    after: DiffSessionSnapshot | null;
    /** Chronological ordering timestamp (earliest relevant session timestamp) */
    sortTs: number;
    /** Latest relevant session timestamp for "from today onward" scope filtering */
    effectiveTs: number;
}

export interface ScheduleDiffReport {
    id: string;
    comparedAt: number;
    teacher: string;
    semester: string;
    academicYear: string;
    previousExtractedDate: string;
    nextExtractedDate: string;
    entries: ScheduleDiffEntry[];
    periodDelta: number;
}

export interface DiffSummaryCounts {
    total: number;
    modified: number;
    added: number;
    removed: number;
    periodDelta: number;
}

const normalizeText = (value: string | undefined | null): string =>
    String(value ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();

const normalizeAcademicYear = (year: string | undefined | null): string =>
    String(year ?? '')
        .replace(/\s+/g, '')
        .toLowerCase();

const isUnknownToken = (normalized: string): boolean =>
    !normalized ||
    normalized === 'unknown' ||
    normalized === 'unknown teacher' ||
    normalized === 'hk unknown';

/**
 * Returns true only when both schedules belong to the same lecturer, same semester,
 * and same academic year (with safe normalization and rejection of Unknown metadata).
 */
export const isSameTeacherAndSemester = (
    oldMeta?: Partial<Metadata> | null,
    newMeta?: Partial<Metadata> | null,
): boolean => {
    if (!oldMeta || !newMeta) return false;

    const oldTeacher = normalizeTeacherName(oldMeta.teacher || '');
    const newTeacher = normalizeTeacherName(newMeta.teacher || '');
    if (isUnknownToken(oldTeacher) || isUnknownToken(newTeacher) || oldTeacher !== newTeacher) {
        return false;
    }

    const oldSemester = normalizeText(formatSemester(oldMeta.semester || ''));
    const newSemester = normalizeText(formatSemester(newMeta.semester || ''));
    if (isUnknownToken(oldSemester) || isUnknownToken(newSemester) || oldSemester !== newSemester) {
        return false;
    }

    const oldYear = normalizeAcademicYear(oldMeta.academicYear);
    const newYear = normalizeAcademicYear(newMeta.academicYear);
    if (isUnknownToken(oldYear) || isUnknownToken(newYear) || oldYear !== newYear) {
        return false;
    }

    return true;
};

/**
 * Check whether a persisted diff report matches the currently active schedule.
 */
export const doesDiffMatchSchedule = (
    diff: ScheduleDiffReport | null | undefined,
    schedule: ScheduleData | null | undefined,
): boolean => {
    if (!diff || !schedule?.metadata) return false;
    return isSameTeacherAndSemester(
        {
            teacher: diff.teacher,
            semester: diff.semester,
            academicYear: diff.academicYear,
        },
        schedule.metadata,
    );
};

/**
 * Preserve user LT/TH course-type overrides from the active schedule for courses
 * still present in the incoming schedule (explicit incoming overrides take precedence).
 */
export const mergePreservedOverrides = (
    prevOverrides: Record<string, CourseType> | undefined,
    incomingData: ScheduleData,
): Record<string, CourseType> => {
    const incomingOverrides = incomingData.overrides || {};
    if (!prevOverrides || Object.keys(prevOverrides).length === 0) {
        return { ...incomingOverrides };
    }

    const validCodes = new Set<string>();
    for (const course of incomingData.allCourses || []) {
        if (course?.code) validCodes.add(course.code);
    }
    for (const week of incomingData.weeks || []) {
        if (!week?.days) continue;
        for (const day of Object.values(week.days)) {
            if (!day) continue;
            for (const s of [...(day.morning || []), ...(day.afternoon || []), ...(day.evening || [])]) {
                if (s?.courseCode) validCodes.add(s.courseCode);
            }
        }
    }

    const merged: Record<string, CourseType> = {};
    for (const [code, type] of Object.entries(prevOverrides)) {
        if (validCodes.has(code) && (type === CourseType.LT || type === CourseType.TH)) {
            merged[code] = type;
        }
    }
    for (const [code, type] of Object.entries(incomingOverrides)) {
        if (type === CourseType.LT || type === CourseType.TH) {
            merged[code] = type;
        }
    }
    return merged;
};

const toSnapshot = (s: FlatSession, mainTeacherName: string): DiffSessionSnapshot => ({
    dateStr: s.dateStr,
    dayOfWeek: s.dayOfWeek,
    weekIdx: s.weekIdx,
    weekRange: s.weekRange,
    shift: s.shift,
    timeSlot: String(s.timeSlot || '').trim(),
    timeRangeStr: s.timeRangeStr,
    periodCount: s.periodCount,
    courseCode: String(s.courseCode || '').trim(),
    courseName: String(s.courseName || '').trim(),
    className: String(s.className || '').trim(),
    group: formatGroup(s.group),
    room: formatRoom(s.room),
    teacher: String(s.teacher || '').trim(),
    type: s.type,
    startTs: s.startTs,
    endTs: s.endTs,
    isMainTeacher: isMainTeacher(s.teacher, mainTeacherName),
});

const getExactKey = (s: DiffSessionSnapshot): string =>
    [
        s.dateStr,
        s.shift,
        normalizeText(s.timeSlot),
        normalizeText(s.courseCode),
        normalizeText(s.className),
        normalizeText(s.group),
        normalizeText(s.room),
        normalizeTeacherName(s.teacher),
    ].join('|');

const getSameDayCourseKey = (s: DiffSessionSnapshot): string =>
    [
        s.dateStr,
        normalizeText(s.courseCode),
        normalizeText(s.className),
        normalizeText(s.group),
    ].join('|');

const getSameDaySlotKey = (s: DiffSessionSnapshot): string =>
    [s.dateStr, normalizeText(s.courseCode), normalizeText(s.timeSlot)].join('|');

const getSameWeekCourseKey = (s: DiffSessionSnapshot): string =>
    [
        normalizeText(s.weekRange),
        normalizeText(s.courseCode),
        normalizeText(s.className),
        normalizeText(s.group),
    ].join('|');

const detectChangedFields = (
    before: DiffSessionSnapshot,
    after: DiffSessionSnapshot,
): DiffFieldKey[] => {
    const fields: DiffFieldKey[] = [];
    if (before.dateStr !== after.dateStr) fields.push('date');
    if (normalizeText(before.room) !== normalizeText(after.room)) fields.push('room');
    if (normalizeText(before.timeSlot) !== normalizeText(after.timeSlot)) fields.push('timeSlot');
    if (before.shift !== after.shift) fields.push('shift');
    if (normalizeTeacherName(before.teacher) !== normalizeTeacherName(after.teacher)) {
        fields.push('teacher');
    }
    return fields;
};

/** Higher score = better candidate match for two modified sessions */
const scoreCandidatePair = (oldSnap: DiffSessionSnapshot, newSnap: DiffSessionSnapshot): number => {
    let score = 0;
    if (oldSnap.dateStr === newSnap.dateStr) score += 100;
    if (normalizeText(oldSnap.timeSlot) === normalizeText(newSnap.timeSlot)) score += 40;
    if (oldSnap.shift === newSnap.shift) score += 20;
    if (normalizeText(oldSnap.room) === normalizeText(newSnap.room)) score += 15;
    if (normalizeTeacherName(oldSnap.teacher) === normalizeTeacherName(newSnap.teacher)) score += 10;
    if (normalizeText(oldSnap.className) === normalizeText(newSnap.className)) score += 8;
    if (normalizeText(oldSnap.group) === normalizeText(newSnap.group)) score += 8;
    // Tie-break by temporal closeness
    const hoursDiff = Math.abs(oldSnap.startTs - newSnap.startTs) / (1000 * 60 * 60);
    score -= Math.min(hoursDiff * 0.05, 5);
    return score;
};

const popBestMatch = (
    bucket: DiffSessionSnapshot[],
    target: DiffSessionSnapshot,
): DiffSessionSnapshot | null => {
    if (bucket.length === 0) return null;
    if (bucket.length === 1) return bucket.shift()!;

    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < bucket.length; i++) {
        const s = scoreCandidatePair(bucket[i], target);
        if (s > bestScore) {
            bestScore = s;
            bestIdx = i;
        }
    }
    return bucket.splice(bestIdx, 1)[0];
};

const createDiffId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `diff_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const KIND_ORDER: Record<DiffEntryKind, number> = {
    modified: 0,
    added: 1,
    removed: 2,
};

/**
 * Compute a structured, smart-grouped diff between two schedules of the same teacher & semester.
 */
export const computeScheduleDiff = (
    oldData: ScheduleData,
    newData: ScheduleData,
    options: { timezone?: string; comparedAt?: number } = {},
): ScheduleDiffReport => {
    const { timezone, comparedAt = Date.now() } = options;

    // Apply preserved LT/TH overrides onto candidate preview so period time ranges stay consistent
    const mergedOverrides = mergePreservedOverrides(oldData.overrides, newData);
    const alignedNewData: ScheduleData =
        Object.keys(mergedOverrides).length > 0
            ? { ...newData, overrides: mergedOverrides }
            : newData;

    const oldMainTeacher = oldData.metadata.teacher || '';
    const newMainTeacher = alignedNewData.metadata.teacher || oldMainTeacher;

    const oldSnaps = buildScheduleIndex(oldData, { timezone }).map((s) =>
        toSnapshot(s, oldMainTeacher),
    );
    const newSnaps = buildScheduleIndex(alignedNewData, { timezone }).map((s) =>
        toSnapshot(s, newMainTeacher),
    );

    // Pass 1: Exact match elimination (multiset-safe)
    const exactBuckets = new Map<string, DiffSessionSnapshot[]>();
    for (const snap of oldSnaps) {
        const key = getExactKey(snap);
        const list = exactBuckets.get(key);
        if (list) list.push(snap);
        else exactBuckets.set(key, [snap]);
    }

    const afterPass1New: DiffSessionSnapshot[] = [];
    for (const snap of newSnaps) {
        const key = getExactKey(snap);
        const list = exactBuckets.get(key);
        if (list && list.length > 0) {
            list.shift();
        } else {
            afterPass1New.push(snap);
        }
    }

    const afterPass1Old: DiffSessionSnapshot[] = [];
    for (const list of exactBuckets.values()) {
        for (const snap of list) afterPass1Old.push(snap);
    }

    const entries: ScheduleDiffEntry[] = [];
    let seq = 0;

    // Pass 2a: Same day + same courseCode + className + group → Modified (room/time/shift/teacher)
    const dayCourseBuckets = new Map<string, DiffSessionSnapshot[]>();
    for (const snap of afterPass1Old) {
        const key = getSameDayCourseKey(snap);
        const list = dayCourseBuckets.get(key);
        if (list) list.push(snap);
        else dayCourseBuckets.set(key, [snap]);
    }

    const afterPass2aNew: DiffSessionSnapshot[] = [];
    for (const newSnap of afterPass1New) {
        const key = getSameDayCourseKey(newSnap);
        const list = dayCourseBuckets.get(key);
        const matchedOld = list ? popBestMatch(list, newSnap) : null;
        if (matchedOld) {
            const changedFields = detectChangedFields(matchedOld, newSnap);
            if (changedFields.length > 0) {
                entries.push({
                    id: `mod-${seq++}-${newSnap.dateStr}-${newSnap.courseCode}`,
                    kind: 'modified',
                    changedFields,
                    before: matchedOld,
                    after: newSnap,
                    sortTs: Math.min(matchedOld.startTs, newSnap.startTs),
                    effectiveTs: Math.max(matchedOld.startTs, newSnap.startTs),
                });
            }
        } else {
            afterPass2aNew.push(newSnap);
        }
    }

    const afterPass2aOld: DiffSessionSnapshot[] = [];
    for (const list of dayCourseBuckets.values()) {
        for (const snap of list) afterPass2aOld.push(snap);
    }

    // Pass 2b: Same day + same courseCode + same timeSlot (handles slight group/class rename or room+teacher swap)
    const daySlotBuckets = new Map<string, DiffSessionSnapshot[]>();
    for (const snap of afterPass2aOld) {
        const key = getSameDaySlotKey(snap);
        const list = daySlotBuckets.get(key);
        if (list) list.push(snap);
        else daySlotBuckets.set(key, [snap]);
    }

    const afterPass2bNew: DiffSessionSnapshot[] = [];
    for (const newSnap of afterPass2aNew) {
        const key = getSameDaySlotKey(newSnap);
        const list = daySlotBuckets.get(key);
        const matchedOld = list ? popBestMatch(list, newSnap) : null;
        if (matchedOld) {
            const changedFields = detectChangedFields(matchedOld, newSnap);
            if (changedFields.length > 0) {
                entries.push({
                    id: `mod-${seq++}-${newSnap.dateStr}-${newSnap.courseCode}`,
                    kind: 'modified',
                    changedFields,
                    before: matchedOld,
                    after: newSnap,
                    sortTs: Math.min(matchedOld.startTs, newSnap.startTs),
                    effectiveTs: Math.max(matchedOld.startTs, newSnap.startTs),
                });
            }
        } else {
            afterPass2bNew.push(newSnap);
        }
    }

    const afterPass2bOld: DiffSessionSnapshot[] = [];
    for (const list of daySlotBuckets.values()) {
        for (const snap of list) afterPass2bOld.push(snap);
    }

    // Pass 3: Same week + same courseCode + className + group (moved to a different day in the same week)
    const weekCourseBuckets = new Map<string, DiffSessionSnapshot[]>();
    for (const snap of afterPass2bOld) {
        const key = getSameWeekCourseKey(snap);
        const list = weekCourseBuckets.get(key);
        if (list) list.push(snap);
        else weekCourseBuckets.set(key, [snap]);
    }

    const remainingNew: DiffSessionSnapshot[] = [];
    for (const newSnap of afterPass2bNew) {
        const key = getSameWeekCourseKey(newSnap);
        const list = weekCourseBuckets.get(key);
        const matchedOld = list ? popBestMatch(list, newSnap) : null;
        if (matchedOld) {
            const changedFields = detectChangedFields(matchedOld, newSnap);
            entries.push({
                id: `resched-${seq++}-${newSnap.dateStr}-${newSnap.courseCode}`,
                kind: 'modified',
                changedFields: changedFields.length > 0 ? changedFields : ['date'],
                before: matchedOld,
                after: newSnap,
                sortTs: Math.min(matchedOld.startTs, newSnap.startTs),
                effectiveTs: Math.max(matchedOld.startTs, newSnap.startTs),
            });
        } else {
            remainingNew.push(newSnap);
        }
    }

    const remainingOld: DiffSessionSnapshot[] = [];
    for (const list of weekCourseBuckets.values()) {
        for (const snap of list) remainingOld.push(snap);
    }

    // Remaining unmatched new sessions -> Added
    for (const snap of remainingNew) {
        entries.push({
            id: `add-${seq++}-${snap.dateStr}-${snap.courseCode}`,
            kind: 'added',
            changedFields: [],
            before: null,
            after: snap,
            sortTs: snap.startTs,
            effectiveTs: snap.startTs,
        });
    }

    // Remaining unmatched old sessions -> Removed
    for (const snap of remainingOld) {
        entries.push({
            id: `rem-${seq++}-${snap.dateStr}-${snap.courseCode}`,
            kind: 'removed',
            changedFields: [],
            before: snap,
            after: null,
            sortTs: snap.startTs,
            effectiveTs: snap.startTs,
        });
    }

    // Sort chronologically, tie-breaking by operational priority (modified -> added -> removed)
    entries.sort((a, b) => {
        if (a.sortTs !== b.sortTs) return a.sortTs - b.sortTs;
        if (a.kind !== b.kind) return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
        const codeA = (a.after || a.before)?.courseCode || '';
        const codeB = (b.after || b.before)?.courseCode || '';
        return codeA.localeCompare(codeB);
    });

    const summary = summarizeDiffEntries(entries);

    return {
        id: createDiffId(),
        comparedAt,
        teacher: alignedNewData.metadata.teacher,
        semester: alignedNewData.metadata.semester,
        academicYear: alignedNewData.metadata.academicYear,
        previousExtractedDate: oldData.metadata.extractedDate || '',
        nextExtractedDate: alignedNewData.metadata.extractedDate || '',
        entries,
        periodDelta: summary.periodDelta,
    };
};

/**
 * Filter diff entries by time scope ('upcoming' = from start of today onward, or 'all').
 */
export const filterDiffEntriesByScope = (
    entries: ScheduleDiffEntry[],
    scope: DiffTimeScope,
    now: Date = new Date(),
): ScheduleDiffEntry[] => {
    if (scope === 'all') return entries;
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const cutoffTs = startOfToday.getTime();
    return entries.filter((entry) => entry.effectiveTs >= cutoffTs);
};

/**
 * Compute counts and net period delta for a list of diff entries.
 */
export const summarizeDiffEntries = (entries: ScheduleDiffEntry[]): DiffSummaryCounts => {
    let modified = 0;
    let added = 0;
    let removed = 0;
    let periodDelta = 0;

    for (const entry of entries) {
        if (entry.kind === 'modified') {
            modified += 1;
            periodDelta += (entry.after?.periodCount ?? 0) - (entry.before?.periodCount ?? 0);
        } else if (entry.kind === 'added') {
            added += 1;
            periodDelta += entry.after?.periodCount ?? 0;
        } else {
            removed += 1;
            periodDelta -= entry.before?.periodCount ?? 0;
        }
    }

    return {
        total: modified + added + removed,
        modified,
        added,
        removed,
        periodDelta,
    };
};

/**
 * Runtime schema validator when reading persisted `lastScheduleDiff` from localStorage.
 */
export const isValidStoredDiffReport = (raw: unknown): raw is ScheduleDiffReport => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const obj = raw as Record<string, unknown>;
    if (
        typeof obj.id !== 'string' ||
        typeof obj.comparedAt !== 'number' ||
        !Number.isFinite(obj.comparedAt) ||
        typeof obj.teacher !== 'string' ||
        typeof obj.semester !== 'string' ||
        typeof obj.academicYear !== 'string' ||
        typeof obj.periodDelta !== 'number' ||
        !Array.isArray(obj.entries)
    ) {
        return false;
    }

    for (const item of obj.entries) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
        const entry = item as Record<string, unknown>;
        if (
            typeof entry.id !== 'string' ||
            (entry.kind !== 'modified' && entry.kind !== 'added' && entry.kind !== 'removed') ||
            !Array.isArray(entry.changedFields) ||
            typeof entry.sortTs !== 'number' ||
            typeof entry.effectiveTs !== 'number'
        ) {
            return false;
        }
    }

    return true;
};
