import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { isCurrentWeek, isMainTeacher } from '@/core/schedule/schedule.utils';
import type { SessionWithStatus, NextTeachingInfo, DisplayState } from './today.types';

const formatDateVN = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return { day, month, year, full: `${day}/${month}/${year}` };
};

const EMPTY_ARRAY = [] as const;
/**
 * useTodayData — Feature Hook (Adapter Refactor v2.0)
 * Refactored to leverage FlatSession index for O(1) queries.
 * Maintains event-based timers for zero-jank updates.
 */
export const useTodayData = () => {
    const { t } = useTranslation();
    
    // Select specific slices to avoid unnecessary re-renders
    const sessionsIndex = useScheduleStore(useShallow(s => s.sessionsIndex));
    const semesterBounds = useScheduleStore(useShallow(s => s.semesterBounds));
    const mockState = useScheduleStore(s => s.mockState);
    const isMockEnabled = useScheduleStore(s => s.isMockEnabled);
    const teacherName = useScheduleStore(s => s.data?.metadata?.teacher || '');
    const weekData = useScheduleStore(useShallow(s => s.data?.weeks)) || EMPTY_ARRAY;

    const mockStartLocal = mockState?.startTimeLocal ?? null;
    const mockStartMock = mockState?.startTimeMock ?? null;
    const mockMultiplier = mockState?.multiplier ?? 1;

    const [now, setNow] = useState(() =>
        isMockEnabled && mockStartLocal !== null && mockStartMock !== null
            ? new Date(mockStartMock + (Date.now() - mockStartLocal) * mockMultiplier)
            : new Date(),
    );

    /**
     * Logic to compute current time based on MockState if active.
     */
    const getCalculatedTime = useCallback(() => {
        if (isMockEnabled && mockStartLocal !== null && mockStartMock !== null) {
            const elapsedReal = Date.now() - mockStartLocal;
            return new Date(mockStartMock + elapsedReal * mockMultiplier);
        }
        return new Date();
    }, [isMockEnabled, mockStartLocal, mockStartMock, mockMultiplier]);

    /**
     * Event-based Timer: Reschedules itself only when a state change is expected.
     */
    useEffect(() => {
        let timerId: ReturnType<typeof setTimeout>;

        const scheduleUpdate = (syncState = true) => {
            const currentNow = getCalculatedTime();
            if (syncState) {
                setNow((prev) => (prev.getTime() === currentNow.getTime() ? prev : currentNow));
            }

            const currentTimeMs = currentNow.getTime();
            
            // 1. Find the next relevant event today (start or end of a session)
            const todayEnd = new Date(currentNow);
            todayEnd.setHours(23, 59, 59, 999);

            const upcomingEvents = sessionsIndex
                .flatMap(s => [s.startTs, s.endTs]) 
                .filter(time => time > currentTimeMs && time <= todayEnd.getTime())
                .sort((a, b) => a - b);

            let nextEventTime = upcomingEvents[0];

            // 2. If no more events today, schedule for next midnight
            if (!nextEventTime) {
                const tomorrow = new Date(currentNow);
                tomorrow.setDate(tomorrow.getDate() + 1);
                tomorrow.setHours(0, 0, 0, 500); // Slight buffer after midnight
                nextEventTime = tomorrow.getTime();
            }

            // 3. Calculate delay (accounting for mock multiplier)
            let delay = nextEventTime - currentTimeMs;
            if (isMockEnabled && mockStartLocal !== null && mockMultiplier > 1) {
                delay = delay / mockMultiplier;
            }

            // Cap delay to 1 hour to prevent extreme drifts, but > 1 minute
            const safeDelay = Math.max(1000, Math.min(delay, 3600000));
            timerId = setTimeout(() => scheduleUpdate(true), safeDelay);
        };

        scheduleUpdate(false);

        const handleSync = () => {
            if (document.visibilityState === 'visible') {
                clearTimeout(timerId);
                scheduleUpdate(true);
            }
        };

        document.addEventListener('visibilitychange', handleSync);
        window.addEventListener('focus', handleSync);

        return () => {
            clearTimeout(timerId);
            document.removeEventListener('visibilitychange', handleSync);
            window.removeEventListener('focus', handleSync);
        };
    }, [sessionsIndex, getCalculatedTime, isMockEnabled, mockStartLocal, mockMultiplier]);

    // Pre-calculate primitives for dependency arrays to satisfy ESLint exhaustive-deps
    const nowTs = now.getTime();

    const nowHour = now.getHours();

    // Calendar Day Level derived state (Memoized)
    const currentJsDay = now.getDay();
    const todayDayIdx = currentJsDay === 0 ? 6 : currentJsDay - 1; // 0=Mon, 6=Sun
    const dateInfo = useMemo(() => formatDateVN(now), [now]);

    // Derive current week index (1-based) from weekData if available, matching buildScheduleIndex logic
    const currentWeekIdx = useMemo(() => {
        if (!weekData.length) return -1;
        const index = weekData.findIndex(w => isCurrentWeek(w.dateRange, now));
        return index !== -1 ? index + 1 : -1;
    }, [weekData, now]);


    // Performance P0: Precompute today's sessions from index
    const todaySessions: SessionWithStatus[] = useMemo(() => {
        const result = sessionsIndex
            .filter(s => s.weekIdx === currentWeekIdx && s.dayIdx === todayDayIdx && isMainTeacher(s.teacher, teacherName))
            .map(s => {
                let status: 'PENDING' | 'LIVE' | 'COMPLETED' = 'PENDING';
                const t = nowTs;
                if (t >= s.endTs) status = 'COMPLETED';
                else if (t >= s.startTs) status = 'LIVE';
                
                return { ...s, status } as SessionWithStatus;
            });

        return result.sort((a, b) => {
            const priority = { LIVE: 0, PENDING: 1, COMPLETED: 2 };
            if (priority[a.status] !== priority[b.status]) return priority[a.status] - priority[b.status];
            return a.startTs - b.startTs;
        });
    }, [sessionsIndex, currentWeekIdx, todayDayIdx, teacherName, nowTs]);

    const isWeekEmpty = useMemo(() => {
        if (currentWeekIdx === -1) return true;
        const weekSessions = sessionsIndex.filter(s => s.weekIdx === currentWeekIdx);
        return !weekSessions.some(s => isMainTeacher(s.teacher, teacherName));
    }, [sessionsIndex, currentWeekIdx, teacherName]);

    const nextTeaching: NextTeachingInfo | null = useMemo(() => {
        const todayEnd = new Date(nowTs);
        todayEnd.setHours(23, 59, 59, 999);
        const endOfTodayTs = todayEnd.getTime();

        // Find the first main-teacher session that starts strictly after today
        const next = sessionsIndex.find(
            s => s.startTs > endOfTodayTs && isMainTeacher(s.teacher, teacherName),
        );
        if (!next) return null;

        // Get all main-teacher sessions for that future day
        const nextSessions = sessionsIndex.filter(
            s =>
                s.weekIdx === next.weekIdx &&
                s.dayIdx === next.dayIdx &&
                isMainTeacher(s.teacher, teacherName),
        );

        return {
            date: new Date(next.startTs),
            sessions: nextSessions,
            weekIdx: next.weekIdx - 1,
            dayIdx: next.dayIdx
        };
    }, [sessionsIndex, nowTs, teacherName]);

    const displayState: DisplayState = useMemo(() => {
        if (sessionsIndex.length === 0) return 'NO_DATA';
        
        const nowTsLocal = nowTs;
        const startOfDay = new Date(nowTsLocal); startOfDay.setHours(0, 0, 0, 0);
        
        // 1. Semester End Priority (Day-gated transition)
        // Only trigger AFTER_SEMESTER once the entire day of the last session has passed (local wall-clock contract).
        if (semesterBounds?.end) {
            const endOfDay = new Date(semesterBounds.end);
            endOfDay.setHours(23, 59, 59, 999);
            if (nowTs > endOfDay.getTime()) {
                return 'AFTER_SEMESTER';
            }
        }

        // 2. Before Semester (Day-based comparison for "Not started yet")
        if (semesterBounds?.start && startOfDay.getTime() < new Date(semesterBounds.start).setHours(0, 0, 0, 0)) {
            return 'BEFORE_SEMESTER';
        }

        // 3. Daily Content
        if (todaySessions.length === 0) return 'NO_SESSIONS';
        
        return 'HAS_SESSIONS';
    }, [sessionsIndex.length, semesterBounds, todaySessions.length, nowTs]);

    const currentWeek = useMemo(() => {
        if (currentWeekIdx === -1) return null;
        return weekData[currentWeekIdx - 1] || null;
    }, [weekData, currentWeekIdx]);

    const currentWeekRange = useMemo(() => {
        if (currentWeek) return currentWeek.dateRange;
        // Fallback calculation
        const d = new Date(nowTs);
        d.setHours(0, 0, 0, 0);
        const day = d.getDay();
        const diff = d.getDate() - (day === 0 ? 6 : day - 1);
        const mon = new Date(d.setDate(diff));
        const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
        const fmt = (dt: Date) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
        return `${fmt(mon)} - ${fmt(sun)}`;
    }, [currentWeek, nowTs]);

    const greeting = useMemo(() => {
        const name = teacherName.split(' ').pop() || '';
        if (nowHour < 12) return t('stats.today.greeting.morning', { name });
        if (nowHour < 18) return t('stats.today.greeting.afternoon', { name });
        return t('stats.today.greeting.evening', { name });
    }, [nowHour, teacherName, t]);

    const totalPeriods = useMemo(() => 
        todaySessions.reduce((acc, s) => acc + s.periodCount, 0), 
    [todaySessions]);

    const daysUntilSemester = useMemo(() => {
        if (!semesterBounds?.start) return null;
        return Math.ceil((semesterBounds.start - nowTs) / (1000 * 60 * 60 * 24));
    }, [semesterBounds, nowTs]);

    const isSemesterOver = useMemo(() => {
        if (!semesterBounds?.end) return false;
        return nowTs >= semesterBounds.end;
    }, [semesterBounds, nowTs]);

    const isAfterSemester = displayState === 'AFTER_SEMESTER';
    const isBeforeSemester = displayState === 'BEFORE_SEMESTER';

    return { 
        now, 
        dateInfo, 
        dayOfWeekIdx: todayDayIdx, 
        displayState, 
        todaySessions, 
        nextTeaching, 
        totalPeriods, 
        daysUntilSemester, 
        greeting, 
        isWeekEmpty, 
        currentWeek, 
        currentWeekRange, 
        isAfterSemester, 
        isBeforeSemester,
        isSemesterOver
    };
};
