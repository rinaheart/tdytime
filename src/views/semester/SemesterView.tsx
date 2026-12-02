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
        return <div className="p-8 text-center text-slate-400">{t('stats.today.noDataTitle')}</div>;
    }

    return (
        <div className="pt-1 pb-6 animate-in fade-in duration-300 relative">
            <div className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl -mx-4 px-4 pt-3 pb-4 space-y-4 mb-6 border-b border-slate-100 dark:border-slate-800 transition-colors font-sans">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <div>
                        <h1 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight uppercase leading-none mb-1">
                            {t('nav.semester')} {data?.metadata?.semester}
                        </h1>
                        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-num uppercase tracking-widest">
                            {data?.metadata?.academicYear}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end w-full md:w-auto md:self-auto print:hidden">
                        <button
                            onClick={scrollToCurrentWeek}
                            aria-label={t('common.current')}
                            className="flex items-center gap-2 h-11 px-4 bg-accent-action text-accent-on-action rounded-xl text-xs font-bold transition-all hover:bg-accent-action-hover shadow-sm shadow-accent-500/20 active:scale-95"
                        >
                            <Zap size={16} className="fill-current" />
                            <span className="hidden sm:inline">{t('common.current')}</span>
                        </button>
                        <button
                            onClick={() =>
                                setViewMode((v) => (v === 'vertical' ? 'horizontal' : 'vertical'))
                            }
                            aria-label={
                                viewMode === 'vertical'
                                    ? t('common.verticalList')
                                    : t('common.horizontalList')
                            }
                            className="flex items-center gap-2 h-11 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-accent-50 dark:hover:bg-accent-950/40 active:scale-95 transition-all shadow-sm"
                        >
                            {viewMode === 'vertical' ? (
                                <Columns size={16} className="text-accent-500" />
                            ) : (
                                <LayoutTemplate size={16} className="text-accent-500" />
                            )}
                            <span className="hidden sm:inline">
                                {viewMode === 'vertical'
                                    ? t('common.verticalList')
                                    : t('common.horizontalList')}
                            </span>
                        </button>
                        <button
                            onClick={toggleFilter}
                            aria-label={t('common.filter')}
                            className={`flex items-center gap-2 h-11 px-4 border rounded-xl text-xs font-bold transition-all shadow-sm relative ${
                                isFilterOpen
                                    ? 'bg-accent-action border-accent-action text-accent-on-action'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-accent-50 dark:hover:bg-accent-950/40'
                            }`}
                        >
                            <Search
                                size={16}
                                className={isFilterOpen ? 'text-accent-on-action' : 'text-accent-500'}
                            />
                            <span className="hidden sm:inline">{t('common.filter')}</span>
                            {hasActiveFilters && !isFilterOpen && (
                                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-accent-500 border-2 border-white dark:border-slate-900 rounded-full" />
                            )}
                        </button>
                        <button
                            onClick={toggleAllWeeks}
                            aria-label={
                                isAllExpanded ? t('common.collapseAll') : t('common.expandAll')
                            }
                            className="flex items-center gap-2 h-11 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all shadow-sm"
                        >
                            {isAllExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            <span className="hidden sm:inline">
                                {isAllExpanded ? t('common.collapseAll') : t('common.expandAll')}
                            </span>
                        </button>
                    </div>
                </div>
                {isFilterOpen && (
                    <div className="mb-2 animate-in fade-in slide-in-from-top-2 duration-300 print:hidden">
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
                className={`relative flex flex-col gap-8 ${
                    viewMode === 'vertical'
                        ? 'before:absolute before:left-[19px] md:before:left-[23px] before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800 before:z-0'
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
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-4 duration-300">
                    <div className="bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 dark:border-slate-200">
                        <Zap size={16} className="text-yellow-400 fill-current" />
                        <span className="text-sm font-bold">{toast}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(SemesterView);
