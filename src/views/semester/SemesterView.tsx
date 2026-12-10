/**
 * SemesterView — Full Semester Timeline with Expandable Weeks
 * Orchestrates WeekAccordion items, filters, and current week jump.
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Columns,
    LayoutTemplate,
    Zap,
    Search,
    ChevronUp,
    ChevronDown,
} from 'lucide-react';
import { useScheduleStore } from '@/core/stores';
import { FilterBar } from '@/ui';
import { LazyRender } from '@/ui/LazyRender';
import { isCurrentWeek, getCurrentWeekRange } from '@/core/schedule/schedule.utils';
import { useScheduleFilter } from '@/core/hooks/useScheduleFilter';
import { useSemesterData } from './useSemesterData';
import WeekAccordion from './WeekAccordion';
import type { FlatSession } from '@/core/schedule/schedule.index';

const SemesterView: React.FC = () => {
    const { t } = useTranslation();
    const data = useScheduleStore((s) => s.data);
    const abbreviations = useScheduleStore((s) => s.abbreviations);

    const weeksMetadata = useMemo(() => data?.weeks || [], [data?.weeks]);
    const teacherName = data?.metadata?.teacher || '';
    const location = useLocation();

    const {
        filters,
        setFilters,
        isFilterOpen,
        toggleFilter,
        filterFn,
        hasActiveFilters,
        uniqueData,
        isAfterSemester,
        isBeforeSemester,
        now,
    } = useScheduleFilter(undefined, teacherName);

    const { byWeek } = useSemesterData(filterFn as (s: FlatSession) => boolean);

    const [viewMode, setViewMode] = useState<'horizontal' | 'vertical'>(
        window.innerWidth < 768 ? 'vertical' : 'horizontal',
    );
    const [expandedWeeks, setExpandedWeeks] = useState<Record<number, boolean>>({});
    const [toast, setToast] = useState<string | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((message: string, duration = 3500) => {
        if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
        setToast(message);
        toastTimerRef.current = setTimeout(() => {
            setToast(null);
            toastTimerRef.current = null;
        }, duration);
    }, []);

    const scrollToWeekCard = useCallback((wIdx: number) => {
        if (scrollTimerRef.current !== null) clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(() => {
            const element = document.getElementById(`week-card-${wIdx}`);
            if (element && typeof element.scrollIntoView === 'function') {
                element.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                });
            }
            scrollTimerRef.current = null;
        }, 50);
    }, []);

    useEffect(() => {
        return () => {
            if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
            if (scrollTimerRef.current !== null) clearTimeout(scrollTimerRef.current);
        };
    }, []);

    const visibleWeekIndices = useMemo(() => {
        return weeksMetadata
            .map((_, idx) => idx)
            .filter((idx) => {
                const weekSessions = byWeek[idx + 1] || [];
                return !hasActiveFilters || weekSessions.length > 0;
            });
    }, [weeksMetadata, byWeek, hasActiveFilters]);

    useEffect(() => {
        const state = location.state as { autoExpandWeek?: number } | null;
        if (state && typeof state.autoExpandWeek === 'number') {
            const wIdx = state.autoExpandWeek;
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setExpandedWeeks((prev) => ({
                ...prev,
                [wIdx]: true,
            }));
            scrollToWeekCard(wIdx);
            window.history.replaceState({}, document.title);
        }
    }, [location.state, scrollToWeekCard]);

    const toggleWeek = (wIdx: number) => {
        setExpandedWeeks((prev) => ({
            ...prev,
            [wIdx]: !prev[wIdx],
        }));
    };

    const isAllExpanded = useMemo(() => {
        if (visibleWeekIndices.length === 0) return false;
        return visibleWeekIndices.every((idx) => expandedWeeks[idx] === true);
    }, [visibleWeekIndices, expandedWeeks]);

    const toggleAllWeeks = () => {
        const shouldExpand = !isAllExpanded;
        const newState: Record<number, boolean> = {};
        visibleWeekIndices.forEach((idx) => {
            newState[idx] = shouldExpand;
        });
        setExpandedWeeks(newState);
    };

    const scrollToCurrentWeek = () => {
        const currentWIdx = weeksMetadata.findIndex((w) => isCurrentWeek(w.dateRange, now));
        if (currentWIdx !== -1) {
            if ((byWeek[currentWIdx + 1] || []).length > 0 || !hasActiveFilters) {
                setExpandedWeeks((prev) => ({
                    ...prev,
                    [currentWIdx]: true,
                }));
                scrollToWeekCard(currentWIdx);
                return;
            } else {
                showToast(t('semester.toast.noSchedule', { range: weeksMetadata[currentWIdx].dateRange }), 3500);
                return;
            }
        }

        if (isBeforeSemester) {
            setExpandedWeeks((prev) => ({
                ...prev,
                [0]: true,
            }));
            scrollToWeekCard(0);
            return;
        }

        if (isAfterSemester) {
            showToast(t('semester.toast.ended'), 3000);
            return;
        }

        const weekRange = getCurrentWeekRange(now);
        showToast(t('semester.toast.noSchedule', { range: weekRange }), 3500);
    };

    if (weeksMetadata.length === 0) {
        return <div className="p-8 text-center text-text-muted">{t('stats.today.noDataTitle')}</div>;
    }

    return (
        <div className="pt-1 pb-6 animate-in fade-in duration-300 relative">
            <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm -mx-4 px-4 pt-3 pb-4 space-y-4 mb-6 border-b border-border transition-colors font-sans">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <div>
                        <h1 className="text-xl font-bold text-text-primary tracking-tight uppercase leading-none mb-1">
                            {t('nav.semester')} {data?.metadata?.semester}
                        </h1>
                        <p className="text-[11px] font-semibold text-text-muted font-num uppercase tracking-wider">
                            {data?.metadata?.academicYear}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end w-full md:w-auto md:self-auto print:hidden">
                        <button
                            type="button"
                            onClick={scrollToCurrentWeek}
                            aria-label={t('common.current')}
                            className="flex items-center gap-2 h-11 px-4 bg-brand-action text-brand-on-action rounded-control text-xs font-semibold transition-colors hover:bg-brand-action-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <Zap size={16} className="fill-current" aria-hidden="true" />
                            <span className="hidden sm:inline">{t('common.current')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setViewMode((v) => (v === 'vertical' ? 'horizontal' : 'vertical'))
                            }
                            aria-label={
                                viewMode === 'vertical'
                                    ? t('common.verticalList')
                                    : t('common.horizontalList')
                            }
                            className="flex items-center gap-2 h-11 px-4 bg-surface border border-border rounded-control text-xs font-semibold text-text-primary hover:bg-surface-subtle hover:border-border-strong active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {viewMode === 'vertical' ? (
                                <Columns size={16} className="text-brand" aria-hidden="true" />
                            ) : (
                                <LayoutTemplate size={16} className="text-brand" aria-hidden="true" />
                            )}
                            <span className="hidden sm:inline">
                                {viewMode === 'vertical'
                                    ? t('common.verticalList')
                                    : t('common.horizontalList')}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={toggleFilter}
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
                        <button
                            type="button"
                            onClick={toggleAllWeeks}
                            aria-label={
                                isAllExpanded ? t('common.collapseAll') : t('common.expandAll')
                            }
                            className="flex items-center gap-2 h-11 px-4 bg-surface border border-border rounded-control text-xs font-semibold text-text-primary hover:bg-surface-subtle hover:border-border-strong active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {isAllExpanded ? (
                                <ChevronUp size={16} aria-hidden="true" />
                            ) : (
                                <ChevronDown size={16} aria-hidden="true" />
                            )}
                            <span className="hidden sm:inline">
                                {isAllExpanded ? t('common.collapseAll') : t('common.expandAll')}
                            </span>
                        </button>
                    </div>
                </div>
                {isFilterOpen && (
                    <div className="mb-2 animate-in fade-in slide-in-from-top-2 duration-200 print:hidden">
                        <FilterBar
                            filters={filters}
                            onChange={setFilters}
                            uniqueRooms={uniqueData.rooms}
                            uniqueTeachers={uniqueData.teachers}
                            uniqueClasses={uniqueData.classes}
                        />
                    </div>
                )}
            </div>

            <div
                id="semester-weeks-list"
                className={`relative flex flex-col gap-6 ${
                    viewMode === 'vertical'
                        ? 'before:absolute before:left-[19px] md:before:left-[23px] before:top-4 before:bottom-4 before:w-0.5 before:bg-border before:z-0'
                        : ''
                }`}
            >
                {visibleWeekIndices.map((wIdx) => {
                    const weekMeta = weeksMetadata[wIdx];
                    const weekSessions = byWeek[wIdx + 1] || [];
                    const isCurrent = isCurrentWeek(weekMeta.dateRange, now);
                    const isDefaultExpanded = isAfterSemester
                        ? false
                        : isCurrent
                          ? weekSessions.length > 0
                          : isBeforeSemester && wIdx === 0;
                    const isExpanded = expandedWeeks[wIdx] ?? isDefaultExpanded;

                    return (
                        <div key={wIdx} id={`week-card-${wIdx}`} className="w-full">
                            <LazyRender placeholderHeight={80} rootMargin="1000px" forceRender={isExpanded}>
                                <WeekAccordion
                                    weekSessions={weekSessions}
                                    weekIdx={wIdx}
                                    weekNumber={weekMeta.weekNumber}
                                    weekRange={weekMeta.dateRange}
                                    isExpanded={isExpanded}
                                    onToggle={() => toggleWeek(wIdx)}
                                    showTeacher={!filters.teacher}
                                    viewMode={viewMode}
                                    now={now}
                                    abbreviations={abbreviations!}
                                />
                            </LazyRender>
                        </div>
                    );
                })}
            </div>

            {toast && (
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-4 duration-200">
                    <div className="bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 px-5 py-3 rounded-container shadow-dropdown flex items-center gap-3 border border-slate-700 dark:border-slate-200">
                        <Zap size={16} className="text-amber-400 dark:text-brand-600 fill-current" aria-hidden="true" />
                        <span className="text-sm font-semibold">{toast}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(SemesterView);
