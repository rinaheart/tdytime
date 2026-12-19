/**
 * Schedule Analyzer — TdyTime v2
 * Calculates comprehensive metrics from parsed schedule data.
 * Logic preserved from v1 (battle-tested through 9 versions).
 */

import { ScheduleData, Metrics, CourseType, DaySchedule, CourseSession, TranslationItem } from './schedule.types';
import { DAYS_OF_WEEK, CHUA_RO } from '../constants';
import { normalizeTeacherName, isMainTeacher } from './schedule.utils';

/**
 * Calculate all analytics metrics from a parsed schedule.
 * Filters for main teacher only; co-teachers are tracked separately.
 */
export const calculateMetrics = (data: ScheduleData): Metrics => {
    let totalHours = 0;
    let totalSessions = 0;
    const hoursByDay: Record<string, number> = {};
    const hoursByWeek: Record<number, number> = {};
    const typeDistribution = { [CourseType.LT]: 0, [CourseType.TH]: 0 };
    const roomMetrics: Record<string, { periods: number; sessions: number }> = {};
    const classMetrics: Record<string, { periods: number; sessions: number }> = {};
    const subjectMetrics: Record<string, { periods: number; sessions: number }> = {};
    const coTeacherMap = new Map<string, { periods: number; details: Map<string, { subject: string; class: string; group: string; periods: number }> }>();

    const shiftStats = {
        morning: { hours: 0, sessions: 0 },
        afternoon: { hours: 0, sessions: 0 },
        evening: { hours: 0, sessions: 0 },
    };

    const warnings: string[] = [];

    const mainTeacherName = normalizeTeacherName(data.metadata.teacher);

    DAYS_OF_WEEK.forEach((d) => (hoursByDay[d] = 0));

    // Internal helper for localized check if needed, or just use shared one
    const checkIsMain = (t: string) => isMainTeacher(t, mainTeacherName);

    // Check if two time slots overlap (rejects empty/non-numeric/inverted slots)
    const isTimeOverlap = (slot1: string, slot2: string) => {
        const parseSlot = (s: string) => {
            const trimmed = (s || '').trim();
            if (!trimmed) return null;
            const parts = trimmed.split('-').map((p) => Number(p.trim()));
            if (parts.length === 1 && Number.isFinite(parts[0]) && parts[0] > 0) {
                return { start: parts[0], end: parts[0] };
            }
            if (
                parts.length === 2 &&
                Number.isFinite(parts[0]) &&
                Number.isFinite(parts[1]) &&
                parts[0] > 0 &&
                parts[1] >= parts[0]
            ) {
                return { start: parts[0], end: parts[1] };
            }
            return null;
        };
        const s1 = parseSlot(slot1);
        const s2 = parseSlot(slot2);
        if (!s1 || !s2) return false;
        return Math.max(s1.start, s2.start) <= Math.min(s1.end, s2.end);
    };

    // --- Pass 1: Detect Conflicts (pure, without mutating input ScheduleData) ---
    let totalConflictsCount = 0;
    data.weeks.forEach((w) => {
        Object.values(w.days).forEach((day) => {
            const parts = day as DaySchedule;
            const allDaySessions = [...parts.morning, ...parts.afternoon, ...parts.evening];

            for (let i = 0; i < allDaySessions.length; i++) {
                const s1 = allDaySessions[i];
                for (let j = i + 1; j < allDaySessions.length; j++) {
                    const s2 = allDaySessions[j];
                    const hasValidOverlap = isTimeOverlap(s1.timeSlot, s2.timeSlot);
                    if (!hasValidOverlap) continue;

                    const isTeacherConflict =
                        s1.teacher === s2.teacher &&
                        s1.teacher !== 'Unknown' &&
                        s1.teacher !== CHUA_RO &&
                        (s1.room !== s2.room || s1.courseCode !== s2.courseCode || s1.group !== s2.group);

                    const isRoomConflict =
                        s1.room === s2.room &&
                        s1.room !== CHUA_RO &&
                        s1.room !== 'Unknown' &&
                        (s1.courseCode !== s2.courseCode || s1.group !== s2.group || s1.teacher !== s2.teacher);

                    if (isTeacherConflict || isRoomConflict) {
                        totalConflictsCount++;
                    }
                }
            }
        });
    });

    let busiestWeek = { week: 1, hours: 0, range: '' };
    let peakWeekHeatmap: { day: string; count: number }[] = [];
    let peakWeekShiftStats = { morning: 0, afternoon: 0, evening: 0 };
    const heatmapData: number[][] = [];

    // --- Pass 2: Calculate Metrics (main teacher only) ---
    data.weeks.forEach((w) => {

        let weekTotal = 0;
        const currentWeekHeatmap: Record<string, number> = {};
        DAYS_OF_WEEK.forEach((d) => (currentWeekHeatmap[d] = 0));
        const currentWeekShifts = { morning: 0, afternoon: 0, evening: 0 };
        const weekMatrixRow: number[] = new Array(7).fill(0);

        Object.entries(w.days).forEach(([day, sessions]) => {
            const parts = sessions as DaySchedule;
            const dayIndex = DAYS_OF_WEEK.indexOf(day);

            const processPart = (part: CourseSession[], shift: 'morning' | 'afternoon' | 'evening') => {
                part.forEach((s) => {
                    // Co-teacher → track separately, skip main stats
                    if (!checkIsMain(s.teacher)) {
                        if (!coTeacherMap.has(s.teacher)) {
                            coTeacherMap.set(s.teacher, { periods: 0, details: new Map() });
                        }
                        const co = coTeacherMap.get(s.teacher)!;
                        co.periods += s.periodCount;
                        const detailKey = `${s.courseName}|${s.className}|${s.group}`;
                        if (!co.details.has(detailKey)) {
                            co.details.set(detailKey, { subject: s.courseName, class: s.className, group: s.group, periods: 0 });
                        }
                        co.details.get(detailKey)!.periods += s.periodCount;
                        return;
                    }

                    // Main teacher stats
                    const effectiveType = data.overrides?.[s.courseCode] || s.type;
                    const roomName = s.room?.trim() || CHUA_RO;
                    shiftStats[shift].sessions += 1;
                    shiftStats[shift].hours += s.periodCount;
                    totalSessions += 1;
                    typeDistribution[effectiveType] = (typeDistribution[effectiveType] || 0) + s.periodCount;
                    if (!roomMetrics[roomName]) roomMetrics[roomName] = { periods: 0, sessions: 0 };
                    roomMetrics[roomName].periods += s.periodCount;
                    roomMetrics[roomName].sessions += 1;
                    if (s.className) {
                        if (!classMetrics[s.className]) classMetrics[s.className] = { periods: 0, sessions: 0 };
                        classMetrics[s.className].periods += s.periodCount;
                        classMetrics[s.className].sessions += 1;
                    }
                    if (!subjectMetrics[s.courseName]) {
                        subjectMetrics[s.courseName] = { periods: 0, sessions: 0 };
                    }
                    subjectMetrics[s.courseName].periods += s.periodCount;
                    subjectMetrics[s.courseName].sessions += 1;
                    totalHours += s.periodCount;
                    hoursByDay[day] += s.periodCount;
                    weekTotal += s.periodCount;
                    currentWeekHeatmap[day] += s.periodCount;
                    currentWeekShifts[shift] += 1;
                    if (dayIndex !== -1) weekMatrixRow[dayIndex] += s.periodCount;

                    // Warnings
                    if (s.sessionTime === 'evening') warnings.push('EVENING_CLASS');
                    if (['Saturday', 'Sunday'].includes(s.dayOfWeek)) warnings.push('WEEKEND_CLASS');
                    if (s.periodCount === 1) warnings.push('SINGLE_PERIOD');
                });
            };

            processPart(parts.morning, 'morning');
            processPart(parts.afternoon, 'afternoon');
            processPart(parts.evening, 'evening');
        });

        heatmapData.push(weekMatrixRow);
        hoursByWeek[w.weekNumber] = weekTotal;

        // Track peak week
        if (weekTotal > busiestWeek.hours) {
            busiestWeek = { week: w.weekNumber, hours: weekTotal, range: w.dateRange };
            peakWeekHeatmap = Object.entries(currentWeekHeatmap).map(([d, c]) => ({ day: d, count: c }));
            peakWeekShiftStats = currentWeekShifts;
        }
    });

    // Busiest day
    let busiestDay = { day: 'Monday', hours: 0 };
    Object.entries(hoursByDay).forEach(([day, hours]) => {
        if (hours > busiestDay.hours) busiestDay = { day, hours };
    });

    const uniqueSubjects = new Set(Object.keys(subjectMetrics));

    const isUnknownBucket = (label: string): boolean => {
        const norm = label.trim().toLowerCase();
        return !norm || norm === CHUA_RO.toLowerCase() || norm === 'unknown' || norm === '—';
    };

    const compareDistribution = (
        aLabel: string,
        aPeriods: number,
        bLabel: string,
        bPeriods: number,
    ): number => {
        const aUnknown = isUnknownBucket(aLabel);
        const bUnknown = isUnknownBucket(bLabel);
        if (aUnknown !== bUnknown) return aUnknown ? 1 : -1;
        if (bPeriods !== aPeriods) return bPeriods - aPeriods;
        return aLabel.localeCompare(bLabel, 'vi', { numeric: true, sensitivity: 'base' });
    };

    const roomDistribution = Object.entries(roomMetrics)
        .map(([room, m]) => ({ room, periods: m.periods, sessions: m.sessions }))
        .sort((a, b) => compareDistribution(a.room, a.periods, b.room, b.periods));

    const topRooms = roomDistribution.slice(0, 10);

    const classDistribution = Object.entries(classMetrics)
        .map(([className, m]) => ({ className, periods: m.periods, sessions: m.sessions }))
        .sort((a, b) => compareDistribution(a.className, a.periods, b.className, b.periods));

    const subjectDistribution = Object.entries(subjectMetrics)
        .map(([name, m]) => ({ name, periods: m.periods, sessions: m.sessions }))
        .sort((a, b) => compareDistribution(a.name, a.periods, b.name, b.periods));

    const coTeachers = Array.from(coTeacherMap.entries()).map(([name, d]) => ({
        name,
        periods: d.periods,
        details: Array.from(d.details.values()),
    })).sort((a, b) => b.periods - a.periods);

    // --- Distinct Warnings ---
    const distinctWarnings: TranslationItem[] = [];
    
    const eveningCount = warnings.filter((w) => w === 'EVENING_CLASS').length;
    if (eveningCount > 0) {
        distinctWarnings.push({
            key: 'stats.warningsList.evening',
            params: { count: eveningCount }
        });
    }
    const weekendCount = warnings.filter((w) => w === 'WEEKEND_CLASS').length;
    if (weekendCount > 0) {
        distinctWarnings.push({
            key: 'stats.warningsList.weekend',
            params: { count: weekendCount }
        });
    }
    const singlePeriodCount = warnings.filter((w) => w === 'SINGLE_PERIOD').length;
    if (singlePeriodCount > 0) {
        distinctWarnings.push({
            key: 'stats.warningsList.singlePeriod',
            params: { count: singlePeriodCount }
        });
    }
    if (totalConflictsCount > 0) {
        distinctWarnings.push({
            key: 'stats.warningsList.conflicts',
            params: { count: totalConflictsCount }
        });
    }

    // --- Conclusions ---
    const conclusions: TranslationItem[] = [];

    if (totalHours > 0) {
        // Time distribution
        const firstHalfWeeks = data.weeks.length / 2;
        const firstHalfHours = Object.entries(hoursByWeek)
            .filter(([w]) => parseInt(w, 10) <= firstHalfWeeks)
            .reduce((acc, [, h]) => acc + h, 0);

        if (firstHalfHours > totalHours * 0.6) {
            conclusions.push({ key: 'stats.conclusionsList.earlyFocused' });
        } else if (firstHalfHours < totalHours * 0.4) {
            conclusions.push({ key: 'stats.conclusionsList.lateFocused' });
        } else {
            conclusions.push({ key: 'stats.conclusionsList.balanced' });
        }

        // Type dominance
        if (typeDistribution[CourseType.TH] > typeDistribution[CourseType.LT]) {
            conclusions.push({
                key: 'stats.conclusionsList.practiceDominant',
                params: { percent: Math.round((typeDistribution[CourseType.TH] / totalHours) * 100) }
            });
        } else {
            conclusions.push({
                key: 'stats.conclusionsList.theoryDominant',
                params: { percent: Math.round((typeDistribution[CourseType.LT] / totalHours) * 100) }
            });
        }

        // Peak time
        const maxShift = Object.entries(shiftStats).sort((a, b) => b[1].hours - a[1].hours)[0][0];
        const busyDayIndex = DAYS_OF_WEEK.indexOf(busiestDay.day);

        conclusions.push({
            key: 'stats.conclusionsList.peakTime',
            params: {
                shift: `shifts.${maxShift}`, // Nested key reference
                day: `days.${busyDayIndex}` // Nested key reference
            }
        });

        // Efficiency
        if (singlePeriodCount > 0 || weekendCount > 0) {
            conclusions.push({ key: 'stats.conclusionsList.optimizeNeeded' });
        }
    }

    return {
        totalWeeks: data.weeks.length,
        totalHours,
        totalSessions,
        totalCourses: uniqueSubjects.size,
        totalGroups: data.allCourses.length,
        totalRooms: Object.keys(roomMetrics).length,
        busiestDay,
        busiestWeek,
        hoursByDay,
        hoursByWeek,
        typeDistribution,
        shiftStats,
        topRooms,
        roomDistribution,
        classDistribution,
        subjectDistribution,
        coTeachers,
        totalConflicts: totalConflictsCount,
        warnings: distinctWarnings,
        conclusions,
        peakWeekHeatmap,
        peakWeekShiftStats,
        heatmapData,
    };
};
