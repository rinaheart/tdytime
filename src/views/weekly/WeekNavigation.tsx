/**
 * WeekNavigation — Week prev/next/current controls + header.
 */

import React, { useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Zap, Columns, LayoutTemplate, Search } from 'lucide-react';
import { useScheduleStore } from '@/core/stores';
import { isCurrentWeek, getCurrentWeekRange, parseDateFromRange } from '@/core/schedule/schedule.utils';
import { getDisplayWeekNumber, resolveKhdtWeekNumber } from '@/core/schedule/khdt';
import {
    getHolidaysInWeek,
    getMilestonesForWeek,
    getLocalizedMilestoneTitle,
    formatWeekHolidaysSummary,
} from '@/core/calendar';
import { isArrowWeekNavigationBlocked } from '@/core/utils/keyboard';
import { useDayClock } from '@/core/hooks/useCalculatedTime';

const DATE_RANGE_REGEX = /\d{2}\/\d{2}\/\d{4}/g;

interface WeekNavigationProps {
    viewMode: 'horizontal' | 'vertical';
    onToggleViewMode: () => void;
    isFilterOpen: boolean;
    onToggleFilter: () => void;
    hasActiveFilters: boolean;
}

const WeekNavigation: React.FC<WeekNavigationProps> = ({ viewMode, onToggleViewMode, isFilterOpen, onToggleFilter, hasActiveFilters }) => {
    const { t, i18n } = useTranslation();
    const data = useScheduleStore((s) => s.data);
    const currentWeekIndex = useScheduleStore((s) => s.currentWeekIndex);
    const setCurrentWeekIndex = useScheduleStore((s) => s.setCurrentWeekIndex);
    const jumpToCurrentWeek = useScheduleStore((s) => s.jumpToCurrentWeek);

    const now = useDayClock();
    const weeks = useMemo(() => data?.weeks || [], [data?.weeks]);
    const week = currentWeekIndex === -1 ? undefined : weeks[currentWeekIndex];

    const gapNeighbors = useMemo(() => {
        if (currentWeekIndex !== -1 || weeks.length === 0) {
            return { prevIdx: -1, nextIdx: -1 };
        }
        const todayMidnight = new Date(now);
        todayMidnight.setHours(0, 0, 0, 0);
        const todayMs = todayMidnight.getTime();

        let prevIdx = -1;
        let nextIdx = -1;

        weeks.forEach((w, idx) => {
            const start = parseDateFromRange(w.dateRange, 'start');
            const end = parseDateFromRange(w.dateRange, 'end');
            if (end && end.getTime() < todayMs) {
                prevIdx = idx;
            }
            if (nextIdx === -1 && start && start.getTime() > todayMs) {
                nextIdx = idx;
            }
        });

        if (prevIdx === -1 && nextIdx === -1 && weeks.length > 0) {
            nextIdx = 0;
        }
        return { prevIdx, nextIdx };
    }, [currentWeekIndex, weeks, now]);

    const canGoPrev = currentWeekIndex === -1 ? gapNeighbors.prevIdx !== -1 : currentWeekIndex > 0;
    const canGoNext = currentWeekIndex === -1 ? gapNeighbors.nextIdx !== -1 : currentWeekIndex < weeks.length - 1;

    const goToPrevWeek = useCallback(() => {
        if (!canGoPrev) return;
        setCurrentWeekIndex((i) =>
            i === -1
                ? gapNeighbors.prevIdx !== -1
                    ? gapNeighbors.prevIdx
                    : 0
                : Math.max(0, i - 1),
        );
    }, [canGoPrev, gapNeighbors.prevIdx, setCurrentWeekIndex]);

    const goToNextWeek = useCallback(() => {
        if (!canGoNext) return;
        setCurrentWeekIndex((i) =>
            i === -1
                ? gapNeighbors.nextIdx !== -1
                    ? gapNeighbors.nextIdx
                    : weeks.length - 1
                : Math.min(weeks.length - 1, i + 1),
        );
    }, [canGoNext, gapNeighbors.nextIdx, setCurrentWeekIndex, weeks.length]);

    useEffect(() => {
        if (!week && currentWeekIndex !== -1) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            if (isArrowWeekNavigationBlocked(e)) return;

            if (e.key === 'ArrowLeft' && canGoPrev) {
                e.preventDefault();
                goToPrevWeek();
            } else if (e.key === 'ArrowRight' && canGoNext) {
                e.preventDefault();
                goToNextWeek();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [week, currentWeekIndex, canGoPrev, canGoNext, goToPrevWeek, goToNextWeek]);

    const isCurrent = currentWeekIndex === -1 || (week ? isCurrentWeek(week.dateRange, now) : false);

    const weekDateRange = useMemo(() => {
        if (week) return week.dateRange;
        return getCurrentWeekRange(now);
    }, [week, now]);

    const weekLabel = useMemo(() => {
        if (currentWeekIndex === -1) {
            const khdtWeek = resolveKhdtWeekNumber(weekDateRange);
            return khdtWeek !== null ? t('weekly.week', { number: khdtWeek }) : t('common.current');
        }
        const displayWeekNumber = getDisplayWeekNumber(
            week?.dateRange,
            week?.weekNumber ?? currentWeekIndex + 1,
        );
        return t('weekly.week', { number: displayWeekNumber });
    }, [currentWeekIndex, week?.dateRange, week?.weekNumber, weekDateRange, t]);

    const formatDateRange = (range: string) => {
        const dates = range.match(DATE_RANGE_REGEX);
        if (dates && dates.length >= 2) return `${dates[0]} → ${dates[1]}`;
        return range;
    };

    const khdtWeekNumber = useMemo(() => resolveKhdtWeekNumber(weekDateRange), [weekDateRange]);
    const weekMilestones = useMemo(() => getMilestonesForWeek(khdtWeekNumber), [khdtWeekNumber]);
    const weekHolidays = useMemo(() => getHolidaysInWeek(khdtWeekNumber), [khdtWeekNumber]);
    const hasCalendarContext = weekMilestones.length > 0 || weekHolidays.length > 0;

    if (!week && currentWeekIndex !== -1) return null;

    return (
        <div className="mb-6 pt-1">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-xl font-bold text-text-primary tracking-tight uppercase">
                        {weekLabel}
                    </h1>
                    {isCurrent && (
                        <span className="px-2 py-0.5 rounded-badge bg-brand-subtle text-brand border border-brand-200 dark:border-brand-800 text-[11px] font-semibold uppercase tracking-wide">
                            {t('weekly.currentWeek')}
                        </span>
                    )}
                </div>
                <p className="text-xs font-medium text-text-muted font-num tabular-nums">{formatDateRange(weekDateRange)}</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end w-full md:w-auto md:self-auto">
                <button
                    type="button"
                    onClick={() => data && jumpToCurrentWeek(data)}
                    aria-label={t('common.current')}
                    className={`flex items-center gap-2 h-11 px-4 rounded-control text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                        isCurrent
                            ? 'bg-surface-subtle text-text-secondary border border-border cursor-default'
                            : 'bg-brand-action text-brand-on-action hover:bg-brand-action-hover active:scale-95'
                    }`}
                >
                    <Zap size={16} className="fill-current" aria-hidden="true" />
                    <span className="hidden sm:inline">{t('common.current')}</span>
                </button>

                <button
                    type="button"
                    onClick={onToggleViewMode}
                    aria-label={viewMode === 'vertical' ? t('common.verticalList') : t('common.horizontalList')}
                    className="flex items-center gap-2 h-11 px-4 bg-surface border border-border rounded-control text-xs font-semibold text-text-primary hover:bg-surface-subtle hover:border-border-strong active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                    {viewMode === 'vertical' ? (
                        <Columns size={16} className="text-brand" aria-hidden="true" />
                    ) : (
                        <LayoutTemplate size={16} className="text-brand" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{viewMode === 'vertical' ? t('common.verticalList') : t('common.horizontalList')}</span>
                </button>

                <button
                    type="button"
                    onClick={onToggleFilter}
                    aria-label={t('common.filter')}
                    className={`flex items-center gap-2 h-11 px-4 border rounded-control text-xs font-semibold transition-colors relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                        isFilterOpen
                            ? 'bg-brand-action border-brand-action text-brand-on-action'
                            : 'bg-surface border-border text-text-primary hover:bg-surface-subtle hover:border-border-strong'
                    }`}
                >
                    <Search
                        size={16}
                        className={isFilterOpen ? 'text-brand-on-action' : 'text-brand'}
                        aria-hidden="true"
                    />
                    <span className="hidden sm:inline">{t('common.filter')}</span>
                    {hasActiveFilters && !isFilterOpen && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-brand border-2 border-surface rounded-full" />
                    )}
                </button>

                <div className="flex bg-surface rounded-control border border-border overflow-hidden h-11">
                    <button
                        type="button"
                        onClick={goToPrevWeek}
                        disabled={!canGoPrev}
                        aria-label="Previous Week"
                        title={`${t('weekly.prevWeek')} (←)`}
                        className="px-4 h-full hover:bg-surface-subtle text-brand disabled:opacity-35 disabled:text-text-disabled border-r border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                    >
                        <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={goToNextWeek}
                        disabled={!canGoNext}
                        aria-label="Next Week"
                        title={`${t('weekly.nextWeek')} (→)`}
                        className="px-4 h-full hover:bg-surface-subtle text-brand disabled:opacity-35 disabled:text-text-disabled transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                    >
                        <ChevronRight size={20} aria-hidden="true" />
                    </button>
                </div>
            </div>
            </div>

            {hasCalendarContext && (
                <div
                    data-testid="weekly-academic-calendar-strip"
                    className="mt-3 px-3 py-2 rounded-container bg-surface border border-border flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                >
                    {weekMilestones.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 min-w-0 text-text-secondary">
                            <span className="font-semibold text-brand shrink-0">
                                {t('academicCalendar.khdtLabel')}:
                            </span>
                            <span className="font-medium text-text-primary">
                                {weekMilestones
                                    .map((milestone) => getLocalizedMilestoneTitle(milestone, i18n.language))
                                    .join(' · ')}
                            </span>
                        </span>
                    )}
                    {weekHolidays.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 min-w-0 text-text-secondary">
                            <span className="font-semibold text-warning shrink-0">
                                {t('academicCalendar.holidayLabel')}:
                            </span>
                            <span className="font-medium text-text-primary">
                                {formatWeekHolidaysSummary(weekHolidays, i18n.language)}
                            </span>
                        </span>
                    )}
                </div>
            )}
        </div>
    );
};

export default React.memo(WeekNavigation);
