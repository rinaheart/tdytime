import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { FilterBar, EmptyState } from '@/ui';
import { isCurrentWeek, getCurrentWeekRange } from '@/core/schedule/schedule.utils';
import { useScheduleFilter } from '@/core/hooks/useScheduleFilter';
import { useWeeklyData } from './useWeeklyData';
import WeekNavigation from './WeekNavigation';
import WeekTableLayout from '../shared/WeekTableLayout';
import WeekCardLayout from '../shared/WeekCardLayout';
import type { FlatSession } from '@/core/schedule/schedule.index';

const WeeklyView: React.FC = () => {
    const { t } = useTranslation();
    const hasWeeks = useScheduleStore((s) => (s.data?.weeks?.length ?? 0) > 0);
    const currentWeekIndex = useScheduleStore((s) => s.currentWeekIndex);
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    const teacherName = useScheduleStore((s) => s.data?.metadata?.teacher || '');

    const {
        filters, setFilters,
        isFilterOpen, toggleFilter,
        filterFn, hasActiveFilters,
        uniqueData, isAfterSemester, now
    } = useScheduleFilter(undefined, teacherName);

    const maxWeekIdx = useScheduleStore((s) => s.maxWeekIdx);

    const { grouped, hasSessions, unfilteredTotal, weekRange } = useWeeklyData(
        currentWeekIndex + 1,
        filterFn as (s: FlatSession) => boolean
    );

    const [viewMode, setViewMode] = useState<'horizontal' | 'vertical'>(window.innerWidth < 768 ? 'vertical' : 'horizontal');

    const effectiveWeekRange = useMemo(() => {
        if (weekRange) return weekRange;
        return getCurrentWeekRange(now);
    }, [weekRange, now]);

    const isCurrent = useMemo(() => {
        if (!effectiveWeekRange) return false;
        return isCurrentWeek(effectiveWeekRange, now);
    }, [effectiveWeekRange, now]);

    const isWeekEmpty = unfilteredTotal === 0;

    if (!hasWeeks) {
        return <h1 className="p-8 text-center text-base font-bold text-slate-600 dark:text-slate-400">{t('weekly.noData')}</h1>;
    }

    return (
        <div className="pb-6 max-w-full animate-in fade-in duration-300 relative">
            <WeekNavigation
                viewMode={viewMode}
                onToggleViewMode={() => setViewMode((v) => (v === 'vertical' ? 'horizontal' : 'vertical'))}
                isFilterOpen={isFilterOpen}
                onToggleFilter={toggleFilter}
                hasActiveFilters={hasActiveFilters}
            />

            {isFilterOpen && (
                <div className="mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <FilterBar
                        filters={filters}
                        onChange={setFilters}
                        uniqueRooms={uniqueData.rooms}
                        uniqueTeachers={uniqueData.teachers}
                        uniqueClasses={uniqueData.classes}
                    />
                </div>
            )}

            {isAfterSemester && (currentWeekIndex + 1 > maxWeekIdx) ? (
                <EmptyState type="AFTER_SEMESTER" variant="weekly" />
            ) : isWeekEmpty ? (
                <EmptyState type="NO_SESSIONS" isWeekEmpty={true} currentWeekRange={effectiveWeekRange} variant="weekly" />
            ) : !hasSessions && hasActiveFilters ? (
                /* Active filters returned zero sessions for this week */
                <EmptyState type="NO_SESSIONS" isWeekEmpty={true} currentWeekRange={effectiveWeekRange} variant="weekly" />
            ) : (
                <div className={`transition-all duration-300 ${viewMode === 'vertical' ? 'max-w-4xl mx-auto' : 'max-w-full'}`}>
                    {viewMode === 'horizontal' ? (
                        <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${isCurrent
                            ? 'border-accent-500 dark:border-accent-400 ring-2 ring-accent-500/20 shadow-sm'
                            : 'border-slate-200/80 dark:border-slate-800/80 shadow-sm'}`}>
                            <WeekTableLayout
                                grouped={grouped}
                                weekRange={weekRange}
                                now={now}
                                abbreviations={abbreviations!}
                                showTeacher={!filters.teacher}
                                isCurrent={isCurrent}
                                fullBleed={true}
                            />
                        </div>
                    ) : (
                        /* ─── VERTICAL CARD MODE (No Outer Border) ───────────────────────── */
                        <div className="w-full">
                            <WeekCardLayout
                                grouped={grouped}
                                weekRange={weekRange}
                                now={now}
                                abbreviations={abbreviations!}
                                showTeacher={!filters.teacher}
                                isCurrent={isCurrent}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default React.memo(WeeklyView);
