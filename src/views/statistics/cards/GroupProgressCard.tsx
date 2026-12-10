/**
 * GroupProgressCard — Collapsible table & progress bar view for each teaching group/class.
 * Supports 4-column sorting (defaulting to ending-soon priority on `sessions`), ending-soon summary pill,
 * 5-column desktop table with merged progress bar in `Tiết`, and 4-column segmented Sort Bar on mobile.
 */

import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Layers,
    ChevronDown,
    ChevronUp,
    ChevronsUpDown,
    CheckCircle2,
} from 'lucide-react';
import { useScheduleStore, useUIStore } from '@/core/stores';
import { CourseType } from '@/core/schedule/schedule.types';
import {
    formatShortDateDDMM,
    getDefaultSortDir,
    sortGroupProgress,
    type GroupProgressItem,
    type GroupProgressSortBy,
    type SortDirection,
} from '../stats.utils';

export type { GroupProgressItem };

interface GroupProgressCardProps {
    groups: GroupProgressItem[];
    initialExpanded?: boolean;
    initialSortBy?: GroupProgressSortBy;
    initialSortDir?: SortDirection;
}

const GroupProgressCard: React.FC<GroupProgressCardProps> = ({
    groups,
    initialExpanded = false,
    initialSortBy,
    initialSortDir,
}) => {
    const { t } = useTranslation();
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);

    const resolvedInitialSortBy: GroupProgressSortBy = initialSortBy ?? 'sessions';
    const resolvedInitialSortDir: SortDirection =
        initialSortDir ?? getDefaultSortDir(resolvedInitialSortBy);

    const [isExpanded, setIsExpanded] = useState<boolean>(initialExpanded);
    const [sortBy, setSortBy] = useState<GroupProgressSortBy>(resolvedInitialSortBy);
    const [sortDir, setSortDir] = useState<SortDirection>(resolvedInitialSortDir);
    const currentInitKey = `${initialExpanded}|${initialSortBy ?? ''}|${initialSortDir ?? ''}`;
    const [prevInitKey, setPrevInitKey] = useState<string>(currentInitKey);

    if (currentInitKey !== prevInitKey) {
        setPrevInitKey(currentInitKey);
        if (initialExpanded) {
            setIsExpanded(true);
        }
        if (initialSortBy) {
            setSortBy(initialSortBy);
            setSortDir(initialSortDir ?? getDefaultSortDir(initialSortBy));
        }
    }

    const sortedGroups = useMemo(
        () => sortGroupProgress(groups, sortBy, sortDir, abbreviations),
        [groups, sortBy, sortDir, abbreviations]
    );

    const completedCount = useMemo(
        () => groups.filter((g) => g.total > 0 && g.done >= g.total).length,
        [groups]
    );

    const endingSoonCount = useMemo(() => {
        if (endingSoonThreshold <= 0) return 0;
        return groups.filter(
            (g) => g.remainingSessions >= 1 && g.remainingSessions <= endingSoonThreshold
        ).length;
    }, [groups, endingSoonThreshold]);

    const handleSort = (col: GroupProgressSortBy) => {
        if (sortBy === col) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortBy(col);
            setSortDir(getDefaultSortDir(col));
        }
    };

    const getAriaSort = (col: GroupProgressSortBy): 'ascending' | 'descending' | 'none' => {
        if (sortBy !== col) return 'none';
        return sortDir === 'asc' ? 'ascending' : 'descending';
    };

    const renderSortIcon = (col: GroupProgressSortBy) => {
        if (sortBy !== col) {
            return <ChevronsUpDown size={12} className="opacity-45 shrink-0" aria-hidden="true" />;
        }
        return sortDir === 'desc' ? (
            <ChevronDown size={13} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
        ) : (
            <ChevronUp size={13} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
        );
    };

    const sortColumns: { id: GroupProgressSortBy; label: string }[] = [
        { id: 'course', label: t('stats.groupProgress.course', 'Học phần') },
        { id: 'classGroup', label: t('stats.groupProgress.classGroup', 'Lớp') },
        { id: 'periods', label: t('stats.groupProgress.periods', 'Tiết') },
        { id: 'sessions', label: t('stats.groupProgress.sessions', 'Buổi') },
    ];

    const getRemainingLabel = (remaining: number, dateStr?: string): string => {
        const shortDate = formatShortDateDDMM(dateStr);
        const baseText =
            endingSoonThreshold > 0 && remaining === 1
                ? t('endingSoon.lastSession', { defaultValue: 'Buổi cuối' })
                : t('endingSoon.remainingSessions', {
                      count: remaining,
                      defaultValue: `Còn ${remaining} buổi`,
                  });
        return shortDate ? `${baseText} · ${shortDate}` : baseText;
    };

    if (sortedGroups.length === 0) return null;

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-300">
            {/* Header — Clickable to expand/collapse (min-h-[44px] touch target) */}
            <button
                id="group-progress-header"
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
                aria-controls={isExpanded ? 'group-progress-panel' : undefined}
                className="w-full min-h-[44px] px-4 md:px-5 py-3.5 md:py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-focus"
            >
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <Layers size={16} className="text-accent-600 dark:text-accent-400 shrink-0" />
                        <h2 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest truncate">
                            {t('stats.groupProgress.title', 'Tiến độ theo Nhóm/Lớp')}
                        </h2>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 gap-y-0.5 mt-1 pl-6">
                        <span className="text-xs font-normal text-accent-600 dark:text-accent-400 font-num">
                            {t('stats.groupProgress.completedGroups', {
                                done: completedCount,
                                total: sortedGroups.length,
                                defaultValue: `${completedCount}/${sortedGroups.length} nhóm hoàn thành`,
                            })}
                        </span>
                        {endingSoonThreshold > 0 && endingSoonCount > 0 && (
                            <>
                                <span
                                    aria-hidden="true"
                                    className="hidden sm:inline text-slate-300 dark:text-slate-600"
                                >
                                    ·
                                </span>
                                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 font-num tabular-nums">
                                    {t('stats.groupProgress.endingSoonPill', {
                                        count: endingSoonCount,
                                        threshold: endingSoonThreshold,
                                        defaultValue: `${endingSoonCount} lớp còn ≤ ${endingSoonThreshold} buổi`,
                                    })}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                <div
                    className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-transform duration-300 ${
                        isExpanded
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rotate-180'
                            : 'bg-accent-50 dark:bg-accent-900/40 text-accent-600 dark:text-accent-400'
                    }`}
                >
                    <ChevronDown size={16} />
                </div>
            </button>

            {/* Collapsible Body (Lazy-mounted only when expanded) */}
            {isExpanded && (
                <div
                    id="group-progress-panel"
                    role="region"
                    aria-labelledby="group-progress-header"
                    className="border-t border-slate-100 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200"
                >
                    {/* Mobile View */}
                    <div className="md:hidden">
                        {/* Mobile 4-Column Lightweight Segmented Sort Bar */}
                        <div
                            role="toolbar"
                            aria-label={t('stats.groupProgress.sortBy', 'Sắp xếp')}
                            className="grid grid-cols-4 gap-1 mx-3.5 my-2 p-0.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70"
                        >
                            {sortColumns.map((col) => {
                                const isActive = sortBy === col.id;
                                return (
                                    <button
                                        key={col.id}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() => handleSort(col.id)}
                                        className={`py-1.5 min-h-[36px] px-1 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-0.5 whitespace-nowrap transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                            isActive
                                                ? 'bg-white dark:bg-slate-900 text-accent-600 dark:text-accent-400 shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                        }`}
                                    >
                                        <span>{col.label}</span>
                                        {renderSortIcon(col.id)}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
                            {sortedGroups.map((g) => {
                                const displayName = abbreviations[g.courseName] || g.courseName;
                                const isDone = g.total > 0 && g.done >= g.total;
                                const isSessionsDone = g.totalSessions > 0 && g.remainingSessions === 0;
                                const isAlertEndingSoon =
                                    endingSoonThreshold > 0 &&
                                    g.remainingSessions >= 1 &&
                                    g.remainingSessions <= endingSoonThreshold;
                                const isLastSession = isAlertEndingSoon && g.remainingSessions === 1;
                                const classGroupLabel =
                                    [g.className, g.group].filter(Boolean).join(' • ') || g.code;
                                const clampedPercent = Math.min(100, Math.max(0, g.percent));

                                return (
                                    <div key={g.key} className="px-3.5 py-3 space-y-1.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5">
                                                    <span
                                                        className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate"
                                                        title={g.courseName}
                                                    >
                                                        {displayName}
                                                    </span>
                                                    {g.type === CourseType.TH && (
                                                        <span className="text-xs font-black px-1.5 py-0.5 rounded uppercase shrink-0 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                                            {g.type}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                                    {classGroupLabel}
                                                </div>
                                            </div>

                                            <div className="text-right shrink-0 font-num tabular-nums">
                                                <span
                                                    className={`text-xs font-black ${
                                                        isDone
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-slate-800 dark:text-slate-100'
                                                    }`}
                                                >
                                                    {clampedPercent}%
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold ml-1">
                                                    ({g.done}/{g.total})
                                                </span>
                                            </div>
                                        </div>

                                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-700 ${
                                                    isDone
                                                        ? 'bg-emerald-500'
                                                        : g.done > 0
                                                          ? 'bg-accent-500'
                                                          : 'bg-transparent'
                                                }`}
                                                style={{ width: `${clampedPercent}%` }}
                                            />
                                        </div>

                                        {/* Mobile Session Progress + Plain Text Remaining Label */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-num tabular-nums">
                                                <span>
                                                    {t('stats.groupProgress.sessions', 'Buổi')}:{' '}
                                                    <strong className="font-bold text-slate-700 dark:text-slate-200">
                                                        {g.doneSessions}/{g.totalSessions}
                                                    </strong>
                                                </span>
                                                {isSessionsDone && (
                                                    <CheckCircle2
                                                        size={13}
                                                        className="text-emerald-500 shrink-0"
                                                        aria-label={t(
                                                            'common.completedItem',
                                                            'Đã hoàn thành'
                                                        )}
                                                    />
                                                )}
                                            </span>
                                            {!isSessionsDone && (
                                                <span
                                                    className={`text-xs font-num tabular-nums ${
                                                        isLastSession
                                                            ? 'font-bold text-red-600 dark:text-red-400'
                                                            : isAlertEndingSoon
                                                              ? 'font-bold text-amber-700 dark:text-amber-400'
                                                              : 'text-slate-400 dark:text-slate-500'
                                                    }`}
                                                >
                                                    {getRemainingLabel(
                                                        g.remainingSessions,
                                                        g.lastSessionDateStr
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Desktop View */}
                    <div
                        className="hidden md:block overflow-x-auto"
                        tabIndex={0}
                        role="region"
                        aria-label={t('stats.groupProgress.title', 'Tiến độ theo Nhóm/Lớp')}
                    >
                        <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                                <tr>
                                    <th className="pl-6 pr-2 py-3 font-bold text-xs uppercase text-slate-500 dark:text-slate-400 tracking-wider w-10 text-center">
                                        #
                                    </th>
                                    <th
                                        aria-sort={getAriaSort('course')}
                                        className="px-4 py-2.5 font-bold text-xs uppercase text-slate-500 dark:text-slate-400 tracking-wider"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort('course')}
                                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg uppercase tracking-wider text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                sortBy === 'course'
                                                    ? 'bg-accent-50/80 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 font-black'
                                                    : 'font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/40'
                                            }`}
                                        >
                                            <span>{t('stats.groupProgress.course', 'Học phần')}</span>
                                            {renderSortIcon('course')}
                                        </button>
                                    </th>
                                    <th
                                        aria-sort={getAriaSort('classGroup')}
                                        className="px-4 py-2.5 font-bold text-xs uppercase text-slate-500 dark:text-slate-400 tracking-wider"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort('classGroup')}
                                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg uppercase tracking-wider text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                sortBy === 'classGroup'
                                                    ? 'bg-accent-50/80 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 font-black'
                                                    : 'font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/40'
                                            }`}
                                        >
                                            <span>{t('stats.groupProgress.classGroup', 'Lớp')}</span>
                                            {renderSortIcon('classGroup')}
                                        </button>
                                    </th>
                                    <th
                                        aria-sort={getAriaSort('periods')}
                                        className="px-4 py-2.5 font-bold text-xs uppercase text-slate-500 dark:text-slate-400 tracking-wider text-right whitespace-nowrap w-1/4 min-w-[160px]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort('periods')}
                                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg uppercase tracking-wider text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                sortBy === 'periods'
                                                    ? 'bg-accent-50/80 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 font-black'
                                                    : 'font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/40'
                                            }`}
                                        >
                                            <span>{t('stats.groupProgress.periods', 'Tiết')}</span>
                                            {renderSortIcon('periods')}
                                        </button>
                                    </th>
                                    <th
                                        aria-sort={getAriaSort('sessions')}
                                        className="pl-4 pr-6 py-2.5 font-bold text-xs uppercase text-slate-500 dark:text-slate-400 tracking-wider text-right whitespace-nowrap"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort('sessions')}
                                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg uppercase tracking-wider text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                sortBy === 'sessions'
                                                    ? 'bg-accent-50/80 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 font-black'
                                                    : 'font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/40'
                                            }`}
                                        >
                                            <span>{t('stats.groupProgress.sessions', 'Buổi')}</span>
                                            {renderSortIcon('sessions')}
                                        </button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                {sortedGroups.map((g, idx) => {
                                    const displayName = abbreviations[g.courseName] || g.courseName;
                                    const isDone = g.total > 0 && g.done >= g.total;
                                    const isSessionsDone =
                                        g.totalSessions > 0 && g.remainingSessions === 0;
                                    const isAlertEndingSoon =
                                        endingSoonThreshold > 0 &&
                                        g.remainingSessions >= 1 &&
                                        g.remainingSessions <= endingSoonThreshold;
                                    const isLastSession =
                                        isAlertEndingSoon && g.remainingSessions === 1;
                                    const classGroupLabel =
                                        [g.className, g.group].filter(Boolean).join(' • ') || '—';
                                    const clampedPercent = Math.min(100, Math.max(0, g.percent));

                                    return (
                                        <tr
                                            key={g.key}
                                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="pl-6 pr-2 py-3.5 text-center text-xs font-medium text-slate-400 font-num">
                                                {idx + 1}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className="font-bold text-slate-800 dark:text-slate-100"
                                                        title={g.courseName}
                                                    >
                                                        {displayName}
                                                    </span>
                                                    {g.type === CourseType.TH && (
                                                        <span className="text-xs font-black px-1.5 py-0.5 rounded uppercase shrink-0 bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                                            {g.type}
                                                        </span>
                                                    )}
                                                </div>
                                                {g.code && (
                                                    <div className="text-xs text-slate-400 dark:text-slate-500 font-num mt-0.5">
                                                        {g.code}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                                                {classGroupLabel}
                                            </td>
                                            <td className="px-4 py-3.5 w-1/4 min-w-[160px]">
                                                <div className="flex items-center justify-end gap-1.5 font-num tabular-nums whitespace-nowrap mb-1.5">
                                                    <span
                                                        className={`text-xs font-black ${
                                                            isDone
                                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                                : 'text-slate-800 dark:text-slate-100'
                                                        }`}
                                                    >
                                                        {clampedPercent}%
                                                    </span>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                                                        ({g.done}/{g.total})
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-700 ${
                                                            isDone
                                                                ? 'bg-emerald-500'
                                                                : g.done > 0
                                                                  ? 'bg-accent-500'
                                                                  : 'bg-transparent'
                                                        }`}
                                                        style={{ width: `${clampedPercent}%` }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="pl-4 pr-6 py-3.5 text-right font-num tabular-nums whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <span className="font-black text-slate-800 dark:text-slate-100">
                                                        {g.doneSessions}
                                                    </span>
                                                    <span className="text-slate-400 dark:text-slate-500">
                                                        /
                                                    </span>
                                                    <span className="font-bold text-slate-500 dark:text-slate-400">
                                                        {g.totalSessions}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 flex items-center justify-end">
                                                    {isSessionsDone ? (
                                                        <CheckCircle2
                                                            size={13}
                                                            className="text-emerald-500 shrink-0"
                                                            aria-label={t(
                                                                'common.completedItem',
                                                                'Đã hoàn thành'
                                                            )}
                                                        />
                                                    ) : (
                                                        <span
                                                            className={`text-[11px] font-num tabular-nums ${
                                                                isLastSession
                                                                    ? 'font-bold text-red-600 dark:text-red-400'
                                                                    : isAlertEndingSoon
                                                                      ? 'font-bold text-amber-700 dark:text-amber-400'
                                                                      : 'font-medium text-slate-400 dark:text-slate-500'
                                                            }`}
                                                        >
                                                            {getRemainingLabel(
                                                                g.remainingSessions,
                                                                g.lastSessionDateStr
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(GroupProgressCard);
