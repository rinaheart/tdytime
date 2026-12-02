import { useState, useEffect, useCallback, useRef } from 'react';
import { useScheduleStore } from '../stores/schedule.store';

export const computeCalculatedTime = (
    isMockEnabled: boolean,
    mockState: { startTimeLocal: number; startTimeMock: number; multiplier: number } | null,
): Date => {
    if (isMockEnabled && mockState) {
        const elapsedReal = Date.now() - mockState.startTimeLocal;
        return new Date(mockState.startTimeMock + elapsedReal * mockState.multiplier);
    }
    return new Date();
};

/**
 * useCalculatedTime — Hook to get current time (mock-aware)
 * Synchronized with global mockState from schedule store.
 * Automatically pauses the polling interval when the tab is hidden in the background.
 */
export const useCalculatedTime = (tickInterval = 30000): Date => {
    const mockState = useScheduleStore((s) => s.mockState);
    const isMockEnabled = useScheduleStore((s) => s.isMockEnabled);
    const mockStartLocal = mockState?.startTimeLocal ?? null;
    const mockStartMock = mockState?.startTimeMock ?? null;
    const mockMultiplier = mockState?.multiplier ?? 1;

    const getCalculatedTime = useCallback(() => {
        if (isMockEnabled && mockStartLocal !== null && mockStartMock !== null) {
            const elapsedReal = Date.now() - mockStartLocal;
            return new Date(mockStartMock + elapsedReal * mockMultiplier);
        }
        return new Date();
    }, [isMockEnabled, mockStartLocal, mockStartMock, mockMultiplier]);

    const [now, setNow] = useState<Date>(() => getCalculatedTime());
    const hasMountedRef = useRef(false);

    useEffect(() => {
        let cancelled = false;
        if (hasMountedRef.current) {
            queueMicrotask(() => {
                if (!cancelled) {
                    const next = getCalculatedTime();
                    setNow((prev) => (prev.getTime() === next.getTime() ? prev : next));
                }
            });
        } else {
            hasMountedRef.current = true;
        }

        const effectiveInterval =
            isMockEnabled && mockStartLocal !== null && mockMultiplier > 1
                ? Math.max(1000, tickInterval / mockMultiplier)
                : tickInterval;

        let interval: ReturnType<typeof setInterval> | null = null;

        const startTimer = () => {
            if (interval !== null) clearInterval(interval);
            interval = setInterval(() => {
                setNow(getCalculatedTime());
            }, effectiveInterval);
        };

        const stopTimer = () => {
            if (interval !== null) {
                clearInterval(interval);
                interval = null;
            }
        };

        if (typeof document === 'undefined' || document.visibilityState === 'visible') {
            startTimer();
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                setNow(getCalculatedTime());
                startTimer();
            } else {
                stopTimer();
            }
        };

        const handleFocus = () => {
            if (typeof document === 'undefined' || document.visibilityState === 'visible') {
                setNow(getCalculatedTime());
            }
        };

        window.addEventListener('focus', handleFocus);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            cancelled = true;
            stopTimer();
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [getCalculatedTime, isMockEnabled, mockStartLocal, mockMultiplier, tickInterval]);

    return now;
};

/**
 * useDayClock — Lightweight shared clock hook that updates at local midnight transitions,
 * tab visibility/focus resume, and whenever mock time is toggled or updated.
 * Prevents stale calendar day/week checks when a PWA tab remains open across midnight.
 */
export const useDayClock = (): Date => {
    const mockState = useScheduleStore((s) => s.mockState);
    const isMockEnabled = useScheduleStore((s) => s.isMockEnabled);
    const mockStartLocal = mockState?.startTimeLocal ?? null;
    const mockStartMock = mockState?.startTimeMock ?? null;
    const mockMultiplier = mockState?.multiplier ?? 1;

    const getCalculatedTime = useCallback(() => {
        if (isMockEnabled && mockStartLocal !== null && mockStartMock !== null) {
            const elapsedReal = Date.now() - mockStartLocal;
            return new Date(mockStartMock + elapsedReal * mockMultiplier);
        }
        return new Date();
    }, [isMockEnabled, mockStartLocal, mockStartMock, mockMultiplier]);

    const [now, setNow] = useState<Date>(() => getCalculatedTime());
    const hasMountedRef = useRef(false);

    useEffect(() => {
        let timerId: ReturnType<typeof setTimeout> | null = null;
        let cancelled = false;

        const scheduleNextMidnightSync = (syncState: boolean) => {
            if (timerId !== null) clearTimeout(timerId);
            const currentNow = getCalculatedTime();
            if (syncState) {
                setNow((prev) => (prev.getTime() === currentNow.getTime() ? prev : currentNow));
            }

            const nextMidnight = new Date(currentNow);
            nextMidnight.setDate(nextMidnight.getDate() + 1);
            nextMidnight.setHours(0, 0, 0, 500);

            let delay = nextMidnight.getTime() - currentNow.getTime();
            if (isMockEnabled && mockStartLocal !== null && mockMultiplier > 1) {
                delay = delay / mockMultiplier;
            }

            // Cap delay at 1 hour to avoid timer drift/overflow while keeping CPU usage near zero
            const safeDelay = Math.max(1000, Math.min(delay, 3600000));
            timerId = setTimeout(() => scheduleNextMidnightSync(true), safeDelay);
        };

        scheduleNextMidnightSync(false);
        if (hasMountedRef.current) {
            queueMicrotask(() => {
                if (!cancelled) {
                    const currentNow = getCalculatedTime();
                    setNow((prev) => (prev.getTime() === currentNow.getTime() ? prev : currentNow));
                }
            });
        } else {
            hasMountedRef.current = true;
        }

        const handleSync = () => {
            if (typeof document === 'undefined' || document.visibilityState === 'visible') {
                scheduleNextMidnightSync(true);
            }
        };

        window.addEventListener('focus', handleSync);
        document.addEventListener('visibilitychange', handleSync);

        return () => {
            cancelled = true;
            if (timerId !== null) clearTimeout(timerId);
            window.removeEventListener('focus', handleSync);
            document.removeEventListener('visibilitychange', handleSync);
        };
    }, [getCalculatedTime, isMockEnabled, mockStartLocal, mockMultiplier]);

    return now;
};

export default useCalculatedTime;

