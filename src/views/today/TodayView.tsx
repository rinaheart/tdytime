/**
 * TodayView — Main Today Dashboard
 * Orchestrates header, session list, empty states, and next teaching preview.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, ChevronRight, PartyPopper } from 'lucide-react';
import { useScheduleStore, useUIStore } from '@/core/stores';
import {
    getHolidayForDate,
    getMilestonesForDate,
    getLocalizedHolidayName,
    getLocalizedMilestoneTitle,
} from '@/core/calendar';
import { isSessionCancelled } from '@/core/schedule/schedule.index';
import type { CourseSession } from '@/core/schedule/schedule.types';
import { calculateScheduleProgress } from '@/views/statistics/stats.utils';
import { useTodayData } from './useTodayData';
import TodayHeader from './TodayHeader';
import SessionList from './SessionList';
import { EmptyState } from '@/ui';
import NextTeachingSection from './NextTeachingSection';

const TodayView: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const data = useScheduleStore((s) => s.data);
    const sessionsIndex = useScheduleStore((s) => s.sessionsIndex);
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);
    const { 
        now, dateInfo, dayOfWeekIdx, displayState, todaySessions, 
        nextTeaching, greeting, daysUntilSemester, isWeekEmpty, 
        currentWeekRange, isSemesterOver 
    } = useTodayData();

    const isFinished = todaySessions.length > 0 && todaySessions.every((s) => s.status === 'COMPLETED');
    const teacherName = data?.metadata?.teacher || '';

    const todayHoliday = useMemo(() => getHolidayForDate(now), [now]);
    const todayTetMilestone = useMemo(
        () => getMilestonesForDate(now).find((m) => m.type === 'tet') ?? null,
        [now],
    );
    const hasActiveHolidaySession = useMemo(() => {
        if (!todayHoliday || displayState !== 'HAS_SESSIONS') return false;
        return todaySessions.some(
            (s) => !isSessionCancelled(s as unknown as Partial<CourseSession> & Record<string, unknown>),
        );
    }, [todayHoliday, displayState, todaySessions]);

    const todayCalendarLabel = todayHoliday
        ? getLocalizedHolidayName(todayHoliday, i18n.language)
        : todayTetMilestone
          ? getLocalizedMilestoneTitle(todayTetMilestone, i18n.language)
          : '';

    const endingSoonGroups = useMemo(() => {
        if (
            endingSoonThreshold <= 0 ||
            !data ||
            sessionsIndex.length === 0 ||
            isSemesterOver ||
            displayState === 'BEFORE_SEMESTER' ||
            displayState === 'AFTER_SEMESTER'
        ) {
            return [];
        }
        const { groupProgress } = calculateScheduleProgress(data, sessionsIndex, now, teacherName);
        return groupProgress.filter(
            (g) => g.remainingSessions >= 1 && g.remainingSessions <= endingSoonThreshold
        );
    }, [endingSoonThreshold, data, sessionsIndex, now, teacherName, isSemesterOver, displayState]);

    const showEndingSoonBanner =
        endingSoonThreshold > 0 &&
        endingSoonGroups.length > 0 &&
        !isSemesterOver &&
        displayState !== 'BEFORE_SEMESTER' &&
        displayState !== 'AFTER_SEMESTER';

    return (
        <div className="max-w-3xl mx-auto pb-6 animate-in fade-in duration-300">
            <TodayHeader dayOfWeekIdx={dayOfWeekIdx} dateInfo={dateInfo} greeting={greeting} nowTs={now.getTime()} />

            <section aria-label="Lịch hôm nay" className="mt-0">
                {/* Semester Completion Banner (Flat vNext Surface) */}
                <div
                    className={`
                        px-2 overflow-hidden transition-all duration-300 ease-in-out
                        ${isSemesterOver && displayState === 'HAS_SESSIONS'
                            ? 'max-h-[400px] opacity-100 mb-8'
                            : 'max-h-0 opacity-0 mb-0'
                        }
                    `}
                    aria-live="polite"
                >
                    <div className="bg-surface rounded-container p-6 md:p-8 text-center border border-border border-l-[3px] border-l-brand flex flex-col items-center justify-center transition-colors">
                        <div className="mb-3 w-12 h-12 rounded-container bg-brand-subtle flex items-center justify-center">
                            <PartyPopper size={24} strokeWidth={1.75} className="text-brand" aria-hidden="true" />
                        </div>

                        <h2 className="text-base font-semibold mb-1 text-text-primary">
                            {t('stats.today.emptyStates.afterSemester')}
                        </h2>

                        <div className="mb-4 text-text-secondary text-sm max-w-xs mx-auto">
                            {t('stats.today.emptyStates.afterSemesterHint')}
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate('/stats')}
                            className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors cursor-pointer bg-surface-subtle px-4 min-h-[40px] py-2 rounded-control border border-border hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {t('stats.today.afterSemester.action', { defaultValue: 'Xem thống kê' })}
                        </button>
                    </div>
                </div>

                {(todayHoliday || todayTetMilestone) && (
                    <div className="px-2 mb-4" data-testid="today-academic-calendar-strip">
                        <div
                            className={`rounded-container border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                                hasActiveHolidaySession
                                    ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-warning'
                                    : 'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-info'
                            }`}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <CalendarDays size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                                <span className="text-xs font-semibold leading-snug">
                                    {todayCalendarLabel}
                                </span>
                            </div>
                            {hasActiveHolidaySession ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0">
                                    <AlertTriangle size={13} strokeWidth={2} aria-hidden="true" />
                                    {t('academicCalendar.holidaySessionWarning')}
                                </span>
                            ) : todayHoliday?.isCompensatory ? (
                                <span className="text-[11px] font-semibold shrink-0">
                                    {t('academicCalendar.compensatoryBadge')}
                                </span>
                            ) : null}
                        </div>
                    </div>
                )}

                {displayState === 'HAS_SESSIONS' ? (
                    <SessionList sessions={todaySessions} />
                ) : (
                    <EmptyState type={displayState} daysUntilStart={daysUntilSemester} isWeekEmpty={isWeekEmpty} currentWeekRange={currentWeekRange} />
                )}

                {showEndingSoonBanner && (
                    <div className="px-2 mt-4">
                        <button
                            type="button"
                            onClick={() =>
                                navigate('/stats', {
                                    state: {
                                        autoExpandGroupProgress: true,
                                        sortBy: 'sessions',
                                        sortDir: 'desc',
                                    },
                                })
                            }
                            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-container border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors hover:border-warning/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus group"
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <AlertTriangle
                                    size={16}
                                    strokeWidth={2}
                                    className="text-warning shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="text-xs font-semibold text-warning font-num tabular-nums leading-snug truncate">
                                    {t('endingSoon.bannerText', {
                                        count: endingSoonGroups.length,
                                        threshold: endingSoonThreshold,
                                        defaultValue: `${endingSoonGroups.length} lớp còn ≤ ${endingSoonThreshold} buổi`,
                                    })}
                                </span>
                            </div>
                            <ChevronRight
                                size={16}
                                strokeWidth={2}
                                className="shrink-0 text-warning/80 group-hover:translate-x-0.5 transition-transform"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}

                {nextTeaching && displayState !== 'AFTER_SEMESTER' && (
                    <NextTeachingSection nextTeaching={nextTeaching} displayState={displayState} isTodayFinished={isFinished} isWeekEmpty={isWeekEmpty} now={now} />
                )}
            </section>
        </div>
    );
};

export default React.memo(TodayView);
