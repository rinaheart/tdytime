/**
 * ScheduleDiffModal — Pre-save Diff Preview & Post-Update Saved Diff Review
 *
 * Compact mobile-first bottom sheet (rounded-t-3xl) on narrow screens, expanding
 * to a balanced centered dialog on desktop. Merges summary counts into a single
 * non-scrolling interactive filter bar (omitting zero-count noise), uses dense
 * 2-line scannable rows without redundant per-row status prefixes, and maximizes
 * vertical space for actual schedule changes.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    X,
    CheckCircle2,
    RefreshCw,
    Trash2,
    ArrowRight,
} from 'lucide-react';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useDayClock } from '@/core/hooks/useCalculatedTime';
import {
    filterDiffEntriesByScope,
    formatClassDisplay,
    formatSemester,
    summarizeDiffEntries,
    type DiffSessionSnapshot,
    type DiffTimeScope,
    type ScheduleDiffEntry,
    type ScheduleDiffReport,
} from '@/core/schedule';

type CategoryFilter = 'all' | 'modified' | 'added' | 'removed';

const DAY_LABELS_VI: Record<string, string> = {
    Monday: 'T2',
    Tuesday: 'T3',
    Wednesday: 'T4',
    Thursday: 'T5',
    Friday: 'T6',
    Saturday: 'T7',
    Sunday: 'CN',
};

const DAY_LABELS_EN: Record<string, string> = {
    Monday: 'Mon',
    Tuesday: 'Tue',
    Wednesday: 'Wed',
    Thursday: 'Thu',
    Friday: 'Fri',
    Saturday: 'Sat',
    Sunday: 'Sun',
};

const formatDayShort = (dayOfWeek: string, lang: string): string => {
    const map = lang.startsWith('en') ? DAY_LABELS_EN : DAY_LABELS_VI;
    return map[dayOfWeek] || dayOfWeek;
};

/** Format "dd/MM/yyyy" -> "dd/MM/yy" (2-digit year, e.g. "27/03/26") for compact mobile scanning */
const formatDateShortYear = (dateStr: string): string => {
    const parts = dateStr.trim().split('/');
    if (parts.length === 3) {
        const dd = parts[0].padStart(2, '0');
        const mm = parts[1].padStart(2, '0');
        const yy = parts[2].length === 4 ? parts[2].slice(-2) : parts[2];
        return `${dd}/${mm}/${yy}`;
    }
    return dateStr;
};

/** Format timestamp as exact "dd/MM/yyyy HH:mm" */
const formatComparedTimestamp = (ts: number): string => {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
};

interface DiffEntryRowProps {
    entry: ScheduleDiffEntry;
    lang: string;
}

const DiffEntryRow = React.memo(({ entry, lang }: DiffEntryRowProps) => {
    const { t } = useTranslation();
    const primary: DiffSessionSnapshot = (entry.after || entry.before)!;
    const classLabel = formatClassDisplay({
        className: primary.className,
        group: primary.group,
    });
    const hasClassInfo = Boolean(primary.className || primary.group);

    const dateWithShortYear = `${formatDayShort(primary.dayOfWeek, lang)} ${formatDateShortYear(primary.dateStr)}`;
    const showTimeChanged =
        entry.kind === 'modified' &&
        (entry.changedFields.includes('timeSlot') || entry.changedFields.includes('shift'));
    const showRoomChanged = entry.kind === 'modified' && entry.changedFields.includes('room');
    const showDateChanged = entry.kind === 'modified' && entry.changedFields.includes('date');
    const showTeacherChanged = entry.kind === 'modified' && entry.changedFields.includes('teacher');

    const weekText = t('scheduleDiff.weekLabel', {
        week: primary.weekIdx,
        defaultValue: `Tuần ${primary.weekIdx}`,
    });

    return (
        <li className="py-2.5 first:pt-2 last:pb-1">
            {/* Line 1: Course (1-line truncate) + atomic class/group wrap on left, dd/MM/yy date on right */}
            <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[13.5px] leading-snug">
                    <span
                        title={primary.courseName || primary.courseCode}
                        className={`max-w-full truncate ${
                            entry.kind === 'removed'
                                ? 'font-semibold line-through text-slate-500 dark:text-slate-400'
                                : 'font-bold text-slate-900 dark:text-slate-100'
                        }`}
                    >
                        {primary.courseName || primary.courseCode}
                    </span>
                    {hasClassInfo && (
                        <span className="shrink-0 whitespace-nowrap font-normal text-xs text-slate-500 dark:text-slate-400">
                            {classLabel}
                        </span>
                    )}
                </div>
                <span className="shrink-0 text-xs font-semibold font-num tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap leading-snug">
                    {dateWithShortYear}
                </span>
            </div>

            {/* Line 2: Compact Before -> After diff or single-line session metadata ("Tiết 6-9 · B.301 · Tuần 8") */}
            {entry.kind === 'modified' && entry.before && entry.after ? (
                <div className="mt-1 space-y-0.5 text-xs leading-snug">
                    {showDateChanged && (
                        <div className="flex flex-wrap items-center gap-1.5 font-num tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t('scheduleDiff.fields.date', 'Ngày')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {formatDayShort(entry.before.dayOfWeek, lang)}{' '}
                                {formatDateShortYear(entry.before.dateStr)}
                            </span>
                            <ArrowRight size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {formatDayShort(entry.after.dayOfWeek, lang)}{' '}
                                {formatDateShortYear(entry.after.dateStr)}
                            </span>
                        </div>
                    )}

                    {showTimeChanged && (
                        <div className="flex flex-wrap items-center gap-1.5 font-num tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t('scheduleDiff.fields.time', 'Tiết')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.timeSlot}
                            </span>
                            <ArrowRight size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.timeSlot}
                            </span>
                        </div>
                    )}

                    {showRoomChanged && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t('scheduleDiff.fields.room', 'Phòng')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.room}
                            </span>
                            <ArrowRight size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.room}
                            </span>
                        </div>
                    )}

                    {showTeacherChanged && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 dark:text-slate-400">
                                {t('scheduleDiff.fields.teacher', 'GV')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.teacher}
                            </span>
                            <ArrowRight size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.teacher}
                            </span>
                        </div>
                    )}

                    {/* Quiet unchanged context: Tiết 6-9 · B.301 · Tuần 8 */}
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-num tabular-nums">
                        {[
                            !showTimeChanged
                                ? `${t('scheduleDiff.fields.time', 'Tiết')} ${entry.after.timeSlot}`
                                : null,
                            !showRoomChanged ? entry.after.room : null,
                            weekText,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </div>
                </div>
            ) : (
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 font-num tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span>
                        {t('scheduleDiff.fields.time', 'Tiết')} {primary.timeSlot}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <span>{primary.room}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <span>{weekText}</span>
                    {!primary.isMainTeacher && primary.teacher && (
                        <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                                ·
                            </span>
                            <span>{primary.teacher}</span>
                        </>
                    )}
                </div>
            )}
        </li>
    );
});
DiffEntryRow.displayName = 'DiffEntryRow';

interface ScheduleDiffDialogProps {
    mode: 'preview' | 'review';
    report: ScheduleDiffReport;
    isProcessing: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    onClearSaved: () => void;
}

const ScheduleDiffDialog: React.FC<ScheduleDiffDialogProps> = ({
    mode,
    report,
    isProcessing,
    onConfirm,
    onCancel,
    onClearSaved,
}) => {
    const { t, i18n } = useTranslation();
    const today = useDayClock();

    const [scope, setScope] = useState<DiffTimeScope>('upcoming');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isProcessing) {
                onCancel();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isProcessing, onCancel]);

    const upcomingEntries = useMemo(
        () => filterDiffEntriesByScope(report.entries, 'upcoming', today),
        [report.entries, today],
    );
    const allEntries = report.entries;

    const upcomingCounts = useMemo(() => summarizeDiffEntries(upcomingEntries), [upcomingEntries]);
    const allCounts = useMemo(() => summarizeDiffEntries(allEntries), [allEntries]);

    const activeEntries = scope === 'upcoming' ? upcomingEntries : allEntries;
    const activeCounts = scope === 'upcoming' ? upcomingCounts : allCounts;

    const groupedEntries = useMemo(() => {
        const modified: ScheduleDiffEntry[] = [];
        const added: ScheduleDiffEntry[] = [];
        const removed: ScheduleDiffEntry[] = [];

        for (const entry of activeEntries) {
            if (entry.kind === 'modified') modified.push(entry);
            else if (entry.kind === 'added') added.push(entry);
            else removed.push(entry);
        }

        return { modified, added, removed };
    }, [activeEntries]);

    const visibleGroups = useMemo(() => {
        const sections: {
            kind: 'modified' | 'added' | 'removed';
            symbol: string;
            title: string;
            accentClass: string;
            items: ScheduleDiffEntry[];
        }[] = [];

        if ((categoryFilter === 'all' || categoryFilter === 'modified') && groupedEntries.modified.length > 0) {
            sections.push({
                kind: 'modified',
                symbol: '↻',
                title: t('scheduleDiff.groups.modified', 'Đổi phòng / giờ / ngày'),
                accentClass: 'text-amber-700 dark:text-amber-300',
                items: groupedEntries.modified,
            });
        }
        if ((categoryFilter === 'all' || categoryFilter === 'added') && groupedEntries.added.length > 0) {
            sections.push({
                kind: 'added',
                symbol: '+',
                title: t('scheduleDiff.groups.added', 'Buổi mới thêm'),
                accentClass: 'text-emerald-700 dark:text-emerald-300',
                items: groupedEntries.added,
            });
        }
        if ((categoryFilter === 'all' || categoryFilter === 'removed') && groupedEntries.removed.length > 0) {
            sections.push({
                kind: 'removed',
                symbol: '−',
                title: t('scheduleDiff.groups.removed', 'Buổi đã hủy'),
                accentClass: 'text-red-700 dark:text-red-300',
                items: groupedEntries.removed,
            });
        }

        return sections;
    }, [categoryFilter, groupedEntries, t]);

    const nonZeroFilterTabs = useMemo(() => {
        const tabs: {
            id: Exclude<CategoryFilter, 'all'>;
            label: string;
            inactiveTone: string;
        }[] = [];

        if (activeCounts.modified > 0) {
            tabs.push({
                id: 'modified',
                label: t('scheduleDiff.filters.modified', {
                    count: activeCounts.modified,
                    defaultValue: `Đổi (${activeCounts.modified})`,
                }),
                inactiveTone: 'text-amber-800 dark:text-amber-300',
            });
        }
        if (activeCounts.added > 0) {
            tabs.push({
                id: 'added',
                label: t('scheduleDiff.filters.added', {
                    count: activeCounts.added,
                    defaultValue: `Thêm (+${activeCounts.added})`,
                }),
                inactiveTone: 'text-emerald-700 dark:text-emerald-300',
            });
        }
        if (activeCounts.removed > 0) {
            tabs.push({
                id: 'removed',
                label: t('scheduleDiff.filters.removed', {
                    count: activeCounts.removed,
                    defaultValue: `Hủy (−${activeCounts.removed})`,
                }),
                inactiveTone: 'text-red-700 dark:text-red-300',
            });
        }

        return tabs;
    }, [activeCounts.modified, activeCounts.added, activeCounts.removed, t]);

    const isIdenticalAll = allCounts.total === 0;
    const isNoUpcomingButPastChanged =
        scope === 'upcoming' && upcomingCounts.total === 0 && allCounts.total > 0;

    const comparedTimeLabel = useMemo(
        () => formatComparedTimestamp(report.comparedAt),
        [report.comparedAt],
    );

    const periodDeltaDisplay =
        activeCounts.periodDelta > 0
            ? `+${activeCounts.periodDelta}`
            : activeCounts.periodDelta < 0
              ? `−${Math.abs(activeCounts.periodDelta)}`
              : null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-diff-modal-title"
            onClick={() => {
                if (!isProcessing) onCancel();
            }}
            className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[85vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            >
                {/* Compact Header */}
                <div className="px-4 sm:px-5 pt-2.5 sm:pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    {/* Mobile grab handle */}
                    <div
                        aria-hidden="true"
                        className="sm:hidden w-9 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-2"
                    />
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h2
                                id="schedule-diff-modal-title"
                                className="text-[15px] sm:text-base font-black text-slate-900 dark:text-white tracking-tight leading-snug"
                            >
                                {mode === 'preview'
                                    ? t('scheduleDiff.previewTitle', 'So sánh thay đổi lịch giảng')
                                    : t('scheduleDiff.reviewTitle', 'Thay đổi lịch gần nhất')}
                            </h2>
                            {report.teacher && (
                                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-0.5 truncate">
                                    {report.teacher}
                                </p>
                            )}
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate font-num tabular-nums">
                                <span>
                                    {`${formatSemester(report.semester)} (${report.academicYear})`}
                                </span>
                                {comparedTimeLabel && <span> · {comparedTimeLabel}</span>}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={isProcessing}
                            aria-label={t('common.close', 'Đóng')}
                            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1.5 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Scope Switcher + Unified Interactive Filter/Summary Row */}
                    {!isIdenticalAll && (
                        <div className="mt-2.5 space-y-2">
                            <div
                                role="tablist"
                                aria-label={t('scheduleDiff.scopeLabel', 'Phạm vi thời gian so sánh')}
                                className="grid grid-cols-2 p-0.5 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-xl"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={scope === 'upcoming'}
                                    onClick={() => {
                                        setScope('upcoming');
                                        setCategoryFilter('all');
                                    }}
                                    className={`min-h-[38px] px-2 rounded-[10px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                        scope === 'upcoming'
                                            ? 'bg-white dark:bg-slate-800 text-accent-700 dark:text-accent-300 shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                                >
                                    {t('scheduleDiff.scopeUpcoming', {
                                        count: upcomingCounts.total,
                                        defaultValue: `Từ hôm nay trở đi (${upcomingCounts.total})`,
                                    })}
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={scope === 'all'}
                                    onClick={() => {
                                        setScope('all');
                                        setCategoryFilter('all');
                                    }}
                                    className={`min-h-[38px] px-2 rounded-[10px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                        scope === 'all'
                                            ? 'bg-white dark:bg-slate-800 text-accent-700 dark:text-accent-300 shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                                >
                                    {t('scheduleDiff.scopeAll', {
                                        count: allCounts.total,
                                        defaultValue: `Toàn bộ học kỳ (${allCounts.total})`,
                                    })}
                                </button>
                            </div>

                            {/* Merged Summary & Filter Bar — only when changes exist in active scope */}
                            {activeCounts.total > 0 && (
                                <div className="flex items-center justify-between gap-2">
                                    {nonZeroFilterTabs.length >= 2 ? (
                                        <div
                                            role="tablist"
                                            aria-label={t('scheduleDiff.filterLabel', 'Lọc theo loại thay đổi')}
                                            className="flex flex-wrap items-center gap-1"
                                        >
                                            <button
                                                type="button"
                                                role="tab"
                                                aria-selected={categoryFilter === 'all'}
                                                onClick={() => setCategoryFilter('all')}
                                                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                    categoryFilter === 'all'
                                                        ? 'bg-accent-action text-accent-on-action'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {t('scheduleDiff.filters.all', {
                                                    count: activeCounts.total,
                                                    defaultValue: `Tất cả (${activeCounts.total})`,
                                                })}
                                            </button>
                                            {nonZeroFilterTabs.map((tab) => {
                                                const selected = categoryFilter === tab.id;
                                                return (
                                                    <button
                                                        key={tab.id}
                                                        type="button"
                                                        role="tab"
                                                        aria-selected={selected}
                                                        onClick={() => setCategoryFilter(tab.id)}
                                                        className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                            selected
                                                                ? 'bg-accent-action text-accent-on-action'
                                                                : `bg-slate-100 dark:bg-slate-800 ${tab.inactiveTone} hover:bg-slate-200 dark:hover:bg-slate-700`
                                                        }`}
                                                    >
                                                        {tab.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="text-xs font-bold font-num tabular-nums">
                                            {nonZeroFilterTabs[0] && (
                                                <span className={nonZeroFilterTabs[0].inactiveTone}>
                                                    {nonZeroFilterTabs[0].label}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {periodDeltaDisplay && (
                                        <span
                                            className={`shrink-0 text-xs font-bold font-num tabular-nums whitespace-nowrap ${
                                                activeCounts.periodDelta > 0
                                                    ? 'text-emerald-700 dark:text-emerald-300'
                                                    : 'text-red-700 dark:text-red-300'
                                            }`}
                                        >
                                            {t('scheduleDiff.periodDeltaLabel', {
                                                delta: periodDeltaDisplay,
                                                defaultValue: `${periodDeltaDisplay} tiết`,
                                            })}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Scrollable Diff List */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 custom-scrollbar">
                    {isIdenticalAll ? (
                        <div className="py-8 text-center flex flex-col items-center justify-center gap-2.5">
                            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <CheckCircle2 size={22} />
                            </div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                {t('scheduleDiff.identicalTitle', 'Lịch giảng không có thay đổi nào')}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
                                {t(
                                    'scheduleDiff.identicalDesc',
                                    'Dữ liệu mới trùng khớp hoàn toàn với lịch hiện tại của học kỳ này. Bạn có thể giữ nguyên lịch đang dùng.',
                                )}
                            </p>
                        </div>
                    ) : isNoUpcomingButPastChanged ? (
                        <div className="py-7 text-center flex flex-col items-center justify-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <CheckCircle2 size={22} />
                            </div>
                            <div className="space-y-1 max-w-sm">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    {t('scheduleDiff.noUpcomingTitle', 'Không có thay đổi từ hôm nay trở đi')}
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {t('scheduleDiff.noUpcomingDesc', {
                                        count: allCounts.total,
                                        defaultValue: `Có ${allCounts.total} thay đổi thuộc các tuần đã qua trong học kỳ.`,
                                    })}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setScope('all')}
                                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            >
                                {t('scheduleDiff.viewFullSemester', 'Xem thay đổi toàn bộ học kỳ')}
                            </button>
                        </div>
                    ) : visibleGroups.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                            {t('scheduleDiff.emptyCategory', 'Không có thay đổi nào thuộc mục lọc này.')}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {visibleGroups.map((group) => (
                                <section key={group.kind} aria-label={group.title}>
                                    <div className="flex items-baseline justify-between pb-1 border-b border-slate-200/80 dark:border-slate-800">
                                        <h3 className={`text-xs font-bold flex items-center gap-1 ${group.accentClass}`}>
                                            <span aria-hidden="true">{group.symbol}</span>
                                            <span>{group.title}</span>
                                        </h3>
                                        <span className="text-[11px] font-num tabular-nums text-slate-500 dark:text-slate-400">
                                            {t('scheduleDiff.sessionCount', {
                                                count: group.items.length,
                                                defaultValue: `${group.items.length} buổi`,
                                            })}
                                        </span>
                                    </div>
                                    <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                        {group.items.map((entry) => (
                                            <DiffEntryRow key={entry.id} entry={entry} lang={i18n.language} />
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    )}
                </div>

                {/* Compact Sticky Bottom Action Footer */}
                <div className="px-4 sm:px-5 py-2.5 sm:py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                    {mode === 'preview' ? (
                        isIdenticalAll ? (
                            <div className="flex items-center justify-end">
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    disabled={isProcessing}
                                    className="w-full sm:w-auto min-w-[160px] h-11 px-5 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                                >
                                    {t('scheduleDiff.keepCurrentClose', 'Đóng (Giữ nguyên)')}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                                    {t(
                                        'scheduleDiff.preserveNote',
                                        'Giữ nguyên viết tắt và phân loại LT/TH hiện có.',
                                    )}
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        disabled={isProcessing}
                                        className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                                    >
                                        {t('scheduleDiff.cancelKeepOld', 'Giữ lịch cũ')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onConfirm}
                                        disabled={isProcessing}
                                        className="flex-1 h-11 px-4 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] shadow-sm cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                                    >
                                        {isProcessing && <RefreshCw size={15} className="animate-spin" />}
                                        <span>{t('scheduleDiff.confirmApply', 'Áp dụng lịch mới')}</span>
                                    </button>
                                </div>
                            </div>
                        )
                    ) : (
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={onClearSaved}
                                className="h-11 px-3.5 rounded-xl text-red-700 dark:text-red-300 bg-red-50/80 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            >
                                <Trash2 size={14} />
                                <span>{t('scheduleDiff.clearSavedBtn', 'Xóa bản ghi')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onCancel}
                                className="h-11 px-5 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            >
                                {t('common.close', 'Đóng')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export const ScheduleDiffModal: React.FC = () => {
    const { t } = useTranslation();
    const pendingImport = useScheduleStore((s) => s.pendingImport);
    const lastScheduleDiff = useScheduleStore((s) => s.lastScheduleDiff);
    const isDiffReviewOpen = useScheduleStore((s) => s.isDiffReviewOpen);
    const isProcessing = useScheduleStore((s) => s.isProcessing);
    const confirmPendingImport = useScheduleStore((s) => s.confirmPendingImport);
    const cancelPendingImport = useScheduleStore((s) => s.cancelPendingImport);
    const closeDiffReview = useScheduleStore((s) => s.closeDiffReview);
    const clearLastScheduleDiff = useScheduleStore((s) => s.clearLastScheduleDiff);

    const mode: 'preview' | 'review' | null = pendingImport
        ? 'preview'
        : isDiffReviewOpen && lastScheduleDiff
          ? 'review'
          : null;

    const report = mode === 'preview' ? pendingImport?.diff ?? null : lastScheduleDiff;

    if (!mode || !report) return null;

    return (
        <ScheduleDiffDialog
            key={`${mode}-${report.id}`}
            mode={mode}
            report={report}
            isProcessing={isProcessing}
            onConfirm={() => {
                void confirmPendingImport(t);
            }}
            onCancel={() => {
                if (mode === 'preview') cancelPendingImport();
                else closeDiffReview();
            }}
            onClearSaved={clearLastScheduleDiff}
        />
    );
};

export default ScheduleDiffModal;
