/**
 * TodayHeader — Stacked date display with greeting.
 * Includes conditional exam button based on exam proximity.
 */

import React, { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { useExamStore } from '@/core/stores/exam.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { computeCalculatedTime, useDayClock } from '@/core/hooks/useCalculatedTime';
import { getExamProximity, getUpcomingExamCount, hasOngoingExam } from '@/core/exam/exam.utils';

interface TodayHeaderProps {
    dayOfWeekIdx: number;
    dateInfo: { day: string; month: string; year: number };
    greeting: string;
    nowTs?: number;
}

const EMPTY_ARRAY = [] as never[];
const TodayHeader: React.FC<TodayHeaderProps> = ({ dayOfWeekIdx, dateInfo, greeting, nowTs }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const examSessions = useExamStore((s) => s.data?.sessions) || EMPTY_ARRAY;
    const isMockEnabled = useScheduleStore((s) => s.isMockEnabled);
    const mockState = useScheduleStore((s) => s.mockState);
    const dayClock = useDayClock();

    const [examWakeupTs, setExamWakeupTs] = useState<number | null>(null);
    const baseNowTs = nowTs ?? dayClock.getTime();
    const effectiveNowTs = examWakeupTs !== null && examWakeupTs > baseNowTs ? examWakeupTs : baseNowTs;

    // Wake up precisely at the next exam start/end boundary within 24h (mock-aware)
    useEffect(() => {
        if (examSessions.length === 0) return;

        let timerId: ReturnType<typeof setTimeout> | null = null;
        let cancelled = false;

        const scheduleFrom = (referenceTs: number) => {
            const horizon = referenceTs + 24 * 60 * 60 * 1000;
            let nextBoundary = Number.POSITIVE_INFINITY;
            for (const s of examSessions) {
                if (s.startTime > referenceTs && s.startTime <= horizon && s.startTime < nextBoundary) {
                    nextBoundary = s.startTime;
                }
                const endBoundary = s.endTime + 1;
                if (endBoundary > referenceTs && endBoundary <= horizon && endBoundary < nextBoundary) {
                    nextBoundary = endBoundary;
                }
            }

            if (Number.isFinite(nextBoundary)) {
                let delay = nextBoundary - referenceTs;
                if (isMockEnabled && mockState && mockState.multiplier > 1) {
                    delay = delay / mockState.multiplier;
                }
                const safeDelay = Math.max(250, Math.min(delay, 3600000));
                timerId = setTimeout(() => {
                    if (cancelled) return;
                    const updatedTs = computeCalculatedTime(isMockEnabled, mockState).getTime();
                    setExamWakeupTs(updatedTs);
                    scheduleFrom(updatedTs);
                }, safeDelay);
            }
        };

        scheduleFrom(effectiveNowTs);
        return () => {
            cancelled = true;
            if (timerId !== null) clearTimeout(timerId);
        };
    }, [examSessions, isMockEnabled, mockState, effectiveNowTs]);

    const proximity = useMemo(() => getExamProximity(examSessions, effectiveNowTs), [examSessions, effectiveNowTs]);
    const upcomingCount = useMemo(() => getUpcomingExamCount(examSessions, 7, effectiveNowTs), [examSessions, effectiveNowTs]);
    const isOngoing = useMemo(() => hasOngoingExam(examSessions, effectiveNowTs), [examSessions, effectiveNowTs]);

    return (
        <header className="px-2 pt-1 pb-8 md:pb-10 flex justify-between items-start">
            <div className="flex flex-col gap-0.5 select-none">
                <h1 className="text-[22px] md:text-2xl font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                    {t(`days.${dayOfWeekIdx}`)}, {dateInfo.day}/{dateInfo.month}/{dateInfo.year}
                </h1>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 tracking-tight text-balance">
                    {greeting}
                </p>
            </div>

            {/* Conditional Exam Button — Prominence scales with proximity */}
            {proximity !== 'none' && (
                <>
                    {/* === DISTANT: Accent Circle (A2) — compact icon only === */}
                    {proximity === 'distant' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            aria-label={t('exam.viewAction', 'Xem lịch coi thi')}
                            className="w-10 h-10 mt-1 bg-accent-action text-accent-on-action rounded-full shadow-sm hover:bg-accent-action-hover transition-all active:scale-95 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            title={t('exam.viewAction', 'Xem lịch coi thi')}
                        >
                            <CalendarCheck size={16} strokeWidth={2} />
                        </button>
                    )}

                    {/* === UPCOMING: Pill Badge (A1) — icon + text + count === */}
                    {proximity === 'upcoming' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            aria-label={`${t('exam.viewAction', 'Xem lịch coi thi')}: ${upcomingCount}`}
                            className="mt-1 px-3 min-h-[36px] py-1.5 bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 border border-accent-200 dark:border-accent-800 rounded-full hover:bg-accent-100 dark:hover:bg-accent-900/50 hover:shadow-sm transition-all active:scale-95 flex items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                        >
                            <CalendarCheck size={14} strokeWidth={2} />
                            <span className="hidden md:inline text-xs font-bold tracking-tight">{t('exam.shortLabel', 'Coi thi')}</span>
                            <span className="text-[10px] font-black bg-accent-action text-accent-on-action rounded-full w-5 h-5 flex items-center justify-center leading-none">
                                {upcomingCount}
                            </span>
                        </button>
                    )}

                    {/* === TODAY: Pill Badge + animation (A1 enhanced) === */}
                    {proximity === 'today' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            aria-label={`${t('exam.viewAction', 'Xem lịch coi thi')}: ${upcomingCount || 1}`}
                            className="mt-1 px-3 min-h-[36px] py-1.5 bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 border border-accent-300 dark:border-accent-700 rounded-full hover:bg-accent-100 dark:hover:bg-accent-900/50 hover:shadow-sm transition-all active:scale-95 flex items-center gap-1.5 shrink-0 ring-1 ring-accent-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                        >
                            {/* Red pulsing dot for ongoing */}
                            {isOngoing && (
                                <span className="relative flex h-3 w-3">
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border border-white dark:border-slate-900" />
                                </span>
                            )}
                            <CalendarCheck size={14} strokeWidth={2} />
                            <span className="hidden md:inline text-xs font-bold tracking-tight">
                                {isOngoing ? t('exam.ongoingShort', 'Đang thi') : t('exam.shortLabel', 'Coi thi')}
                            </span>
                            <span className="text-[10px] font-black bg-accent-action text-accent-on-action rounded-full w-5 h-5 flex items-center justify-center leading-none">
                                {upcomingCount || '!'}
                            </span>
                        </button>
                    )}
                </>
            )}
        </header>
    );
};

export default React.memo(TodayHeader);
