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
import { getExamProximity, getRemainingExamCount, hasOngoingExam } from '@/core/exam/exam.utils';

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
    const remainingCount = useMemo(() => getRemainingExamCount(examSessions, effectiveNowTs), [examSessions, effectiveNowTs]);
    const isOngoing = useMemo(() => hasOngoingExam(examSessions, effectiveNowTs), [examSessions, effectiveNowTs]);

    return (
        <header className="px-2 pt-1 pb-8 md:pb-10 flex justify-between items-start gap-3">
            <div className="flex flex-col gap-0.5 select-none min-w-0">
                <h1 className="text-[22px] md:text-2xl font-bold text-text-primary tracking-tight">
                    {t(`days.${dayOfWeekIdx}`)}, {dateInfo.day}/{dateInfo.month}/{dateInfo.year}
                </h1>
                <p className="text-sm font-normal text-text-secondary tracking-tight text-balance">
                    {greeting}
                </p>
            </div>

            {/* Conditional Exam Button — Prominence scales with proximity */}
            {proximity !== 'none' && (
                <>
                    {/* === DISTANT: Compact brand action icon === */}
                    {proximity === 'distant' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            aria-label={t('exam.viewAction', 'Xem lịch coi thi')}
                            className="w-11 h-11 mt-0.5 bg-brand-action text-brand-on-action rounded-control hover:bg-brand-action-hover transition-colors active:scale-95 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            title={t('exam.viewAction', 'Xem lịch coi thi')}
                        >
                            <CalendarCheck size={17} strokeWidth={2} aria-hidden="true" />
                        </button>
                    )}

                    {/* === UPCOMING: Bordered brand control — icon + text + count === */}
                    {proximity === 'upcoming' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            title={t('exam.viewAction', 'Xem lịch coi thi')}
                            className="mt-0.5 px-3 min-h-[44px] md:min-h-[38px] py-1.5 bg-brand-subtle text-brand border border-brand-200 dark:border-brand-800 rounded-control hover:border-brand transition-colors active:scale-95 flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            <CalendarCheck size={15} strokeWidth={2} aria-hidden="true" />
                            <span className="hidden md:inline text-xs font-semibold tracking-tight">{t('exam.shortLabel', 'Coi thi')}</span>
                            {' '}
                            <span className="text-[11px] font-bold font-num tabular-nums bg-brand-action text-brand-on-action rounded-badge min-w-[20px] h-5 px-1 flex items-center justify-center leading-none">
                                {remainingCount}
                            </span>
                            <span className="sr-only"> — {t('exam.viewAction', 'Xem lịch coi thi')}</span>
                        </button>
                    )}

                    {/* === TODAY: Emphasized exam button with live status indicator === */}
                    {proximity === 'today' && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            title={t('exam.viewAction', 'Xem lịch coi thi')}
                            className="mt-0.5 px-3 min-h-[44px] md:min-h-[38px] py-1.5 bg-brand-subtle text-brand border border-brand rounded-control hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors active:scale-95 flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                            {isOngoing && (
                                <span
                                    aria-hidden="true"
                                    className="inline-flex rounded-full h-2 w-2 bg-danger shrink-0"
                                />
                            )}
                            <CalendarCheck size={15} strokeWidth={2} aria-hidden="true" />
                            <span className="hidden md:inline text-xs font-semibold tracking-tight">
                                {isOngoing ? t('exam.ongoingShort', 'Đang thi') : t('exam.shortLabel', 'Coi thi')}
                            </span>
                            {' '}
                            <span className="text-[11px] font-bold font-num tabular-nums bg-brand-action text-brand-on-action rounded-badge min-w-[20px] h-5 px-1 flex items-center justify-center leading-none">
                                {remainingCount || '!'}
                            </span>
                            <span className="sr-only"> — {t('exam.viewAction', 'Xem lịch coi thi')}</span>
                        </button>
                    )}
                </>
            )}
        </header>
    );
};

export default React.memo(TodayHeader);
