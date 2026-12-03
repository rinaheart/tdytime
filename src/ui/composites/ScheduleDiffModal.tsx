/**
 * ScheduleDiffModal — Pre-save Diff Preview & Post-Update Saved Diff Review
 *
 * Mobile-first bottom sheet (rounded-t-3xl) on narrow screens, expanding to a
 * balanced centered dialog on desktop. Uses zero-pill inline typography, tabular
 * numerals, WCAG 2.2 AA action tokens, and smart 3-group categorization:
 *   1. Modified / Rescheduled (Room, Period/Shift, Date, Lecturer)
 *   2. Added sessions
 *   3. Removed / Cancelled sessions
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
    CourseType,
    filterDiffEntriesByScope,
    formatClassDisplay,
    formatSemester,
    summarizeDiffEntries,
    type DiffFieldKey,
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

const formatComparedTimestamp = (ts: number, lang: string): string => {
    try {
        const d = new Date(ts);
        return d.toLocaleString(lang.startsWith('en') ? 'en-US' : 'vi-VN', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        });
    } catch {
        return '';
    }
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

    const fieldChangeSummary = useMemo(() => {
        if (entry.kind !== 'modified') return '';
        const labels: string[] = [];
        const has = (k: DiffFieldKey) => entry.changedFields.includes(k);
        if (has('date')) labels.push(t('scheduleDiff.tags.date', 'Dời ngày'));
        if (has('room')) labels.push(t('scheduleDiff.tags.room', 'Đổi phòng'));
        if (has('timeSlot') || has('shift')) labels.push(t('scheduleDiff.tags.time', 'Đổi tiết'));
        if (has('teacher')) labels.push(t('scheduleDiff.tags.teacher', 'Đổi GV'));
        return labels.join(' · ');
    }, [entry.kind, entry.changedFields, t]);

    const statusMeta =
        entry.kind === 'modified'
            ? {
                  label: fieldChangeSummary || t('scheduleDiff.groups.modified', 'Đổi phòng / giờ'),
                  colorClass: 'text-amber-700 dark:text-amber-300',
              }
            : entry.kind === 'added'
              ? {
                    label: `+ ${t('scheduleDiff.tags.added', 'Thêm mới')}`,
                    colorClass: 'text-emerald-700 dark:text-emerald-300',
                }
              : {
                    label: `− ${t('scheduleDiff.tags.removed', 'Đã hủy')}`,
                    colorClass: 'text-red-700 dark:text-red-300',
                };

    const dateShort = `${formatDayShort(primary.dayOfWeek, lang)} ${primary.dateStr}`;
    const showTimeChanged =
        entry.kind === 'modified' &&
        (entry.changedFields.includes('timeSlot') || entry.changedFields.includes('shift'));
    const showRoomChanged = entry.kind === 'modified' && entry.changedFields.includes('room');
    const showDateChanged = entry.kind === 'modified' && entry.changedFields.includes('date');
    const showTeacherChanged = entry.kind === 'modified' && entry.changedFields.includes('teacher');

    return (
        <li className="py-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 space-y-1.5">
            {/* Top metadata line — clean unboxed typography */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-snug">
                <span className={`font-bold ${statusMeta.colorClass}`}>{statusMeta.label}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                </span>
                <span className="font-num tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                    {dateShort}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                </span>
                <span className="font-num tabular-nums text-slate-500 dark:text-slate-400">
                    {t('scheduleDiff.weekLabel', { week: primary.weekIdx, defaultValue: `Tuần ${primary.weekIdx}` })}
                </span>
                {primary.type === CourseType.TH && (
                    <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                        </span>
                        <span className="font-bold text-slate-600 dark:text-slate-300">TH</span>
                    </>
                )}
            </div>

            {/* Course title + class/group */}
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                <span className={entry.kind === 'removed' ? 'line-through text-slate-500 dark:text-slate-400' : ''}>
                    {primary.courseName || primary.courseCode}
                </span>
                {hasClassInfo && (
                    <span className="font-medium text-xs text-slate-500 dark:text-slate-400">
                        {' '}
                        · {classLabel}
                    </span>
                )}
            </div>

            {/* Detailed Before -> After lines for modified entries */}
            {entry.kind === 'modified' && entry.before && entry.after ? (
                <div className="space-y-1 text-xs leading-relaxed">
                    {showDateChanged && (
                        <div className="flex flex-wrap items-center gap-1.5 font-num tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                                {t('scheduleDiff.fields.date', 'Ngày')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {formatDayShort(entry.before.dayOfWeek, lang)} {entry.before.dateStr}
                            </span>
                            <ArrowRight size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {formatDayShort(entry.after.dayOfWeek, lang)} {entry.after.dateStr}
                            </span>
                        </div>
                    )}

                    {showTimeChanged && (
                        <div className="flex flex-wrap items-center gap-1.5 font-num tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                                {t('scheduleDiff.fields.time', 'Tiết')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.timeSlot} ({entry.before.timeRangeStr})
                            </span>
                            <ArrowRight size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.timeSlot} ({entry.after.timeRangeStr})
                            </span>
                        </div>
                    )}

                    {showRoomChanged && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                                {t('scheduleDiff.fields.room', 'Phòng')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.room}
                            </span>
                            <ArrowRight size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.room}
                            </span>
                        </div>
                    )}

                    {showTeacherChanged && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                                {t('scheduleDiff.fields.teacher', 'GV')}:
                            </span>
                            <span className="line-through text-slate-500 dark:text-slate-400">
                                {entry.before.teacher}
                            </span>
                            <ArrowRight size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                                {entry.after.teacher}
                            </span>
                        </div>
                    )}

                    {/* Compact unchanged context so teacher immediately knows slot & room */}
                    {(!showTimeChanged || !showRoomChanged) && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-num tabular-nums">
                            {[
                                !showTimeChanged
                                    ? `${t('scheduleDiff.fields.time', 'Tiết')} ${entry.after.timeSlot} (${entry.after.timeRangeStr})`
                                    : null,
                                !showRoomChanged
                                    ? `${t('scheduleDiff.fields.room', 'Phòng')} ${entry.after.room}`
                                    : null,
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </div>
                    )}
                </div>
            ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400 font-num tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span>
                        {t('scheduleDiff.fields.time', 'Tiết')} {primary.timeSlot} ({primary.timeRangeStr})
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <span>
                        {t('scheduleDiff.fields.room', 'Phòng')} {primary.room}
                    </span>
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
            title: string;
            accentClass: string;
            items: ScheduleDiffEntry[];
        }[] = [];

        if ((categoryFilter === 'all' || categoryFilter === 'modified') && groupedEntries.modified.length > 0) {
            sections.push({
                kind: 'modified',
                title: t('scheduleDiff.groups.modified', 'Đổi phòng / giờ / ngày'),
                accentClass: 'text-amber-700 dark:text-amber-300',
                items: groupedEntries.modified,
            });
        }
        if ((categoryFilter === 'all' || categoryFilter === 'added') && groupedEntries.added.length > 0) {
            sections.push({
                kind: 'added',
                title: t('scheduleDiff.groups.added', 'Buổi mới thêm'),
                accentClass: 'text-emerald-700 dark:text-emerald-300',
                items: groupedEntries.added,
            });
        }
        if ((categoryFilter === 'all' || categoryFilter === 'removed') && groupedEntries.removed.length > 0) {
            sections.push({
                kind: 'removed',
                title: t('scheduleDiff.groups.removed', 'Buổi đã hủy'),
                accentClass: 'text-red-700 dark:text-red-300',
                items: groupedEntries.removed,
            });
        }

        return sections;
    }, [categoryFilter, groupedEntries, t]);

    const isIdenticalAll = allCounts.total === 0;
    const isNoUpcomingButPastChanged =
        scope === 'upcoming' && upcomingCounts.total === 0 && allCounts.total > 0;

    const comparedTimeLabel = useMemo(
        () => formatComparedTimestamp(report.comparedAt, i18n.language),
        [report.comparedAt, i18n.language],
    );

    const periodDeltaDisplay =
        activeCounts.periodDelta > 0
            ? `+${activeCounts.periodDelta}`
            : String(activeCounts.periodDelta);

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
                className="w-full sm:max-w-2xl max-h-[90dvh] sm:max-h-[85vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            >
                {/* Header */}
                <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    {/* Mobile grab handle */}
                    <div
                        aria-hidden="true"
                        className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3"
                    />
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h2
                                id="schedule-diff-modal-title"
                                className="text-base font-black text-slate-900 dark:text-white tracking-tight"
                            >
                                {mode === 'preview'
                                    ? t('scheduleDiff.previewTitle', 'So sánh thay đổi lịch giảng')
                                    : t('scheduleDiff.reviewTitle', 'Thay đổi lịch gần nhất')}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate font-num tabular-nums">
                                {[
                                    report.teacher,
                                    `${formatSemester(report.semester)} (${report.academicYear})`,
                                    comparedTimeLabel,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={isProcessing}
                            aria-label={t('common.close', 'Đóng')}
                            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Scope switcher (Upcoming vs Full Semester) */}
                    {!isIdenticalAll && (
                        <div className="mt-3 space-y-2.5">
                            <div
                                role="tablist"
                                aria-label={t('scheduleDiff.scopeLabel', 'Phạm vi thời gian so sánh')}
                                className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-xl"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={scope === 'upcoming'}
                                    onClick={() => {
                                        setScope('upcoming');
                                        setCategoryFilter('all');
                                    }}
                                    className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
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
                                    className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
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

                            {/* Compact 4-metric tabular summary strip */}
                            <div className="grid grid-cols-4 gap-2 text-center">
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 py-2 px-1.5">
                                    <div className="text-base font-black font-num tabular-nums text-amber-700 dark:text-amber-300 leading-tight">
                                        {activeCounts.modified}
                                    </div>
                                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                        {t('scheduleDiff.summary.modified', 'Đổi lịch')}
                                    </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 py-2 px-1.5">
                                    <div className="text-base font-black font-num tabular-nums text-emerald-700 dark:text-emerald-300 leading-tight">
                                        +{activeCounts.added}
                                    </div>
                                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                        {t('scheduleDiff.summary.added', 'Thêm mới')}
                                    </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 py-2 px-1.5">
                                    <div className="text-base font-black font-num tabular-nums text-red-700 dark:text-red-300 leading-tight">
                                        −{activeCounts.removed}
                                    </div>
                                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                        {t('scheduleDiff.summary.removed', 'Đã hủy')}
                                    </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 py-2 px-1.5">
                                    <div className="text-base font-black font-num tabular-nums text-slate-800 dark:text-slate-100 leading-tight">
                                        {periodDeltaDisplay}
                                    </div>
                                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                        {t('scheduleDiff.summary.periods', 'Tiết')}
                                    </div>
                                </div>
                            </div>

                            {/* Interactive category filter buttons */}
                            {activeCounts.total > 0 && (
                                <div
                                    role="tablist"
                                    aria-label={t('scheduleDiff.filterLabel', 'Lọc theo loại thay đổi')}
                                    className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                                >
                                    {(
                                        [
                                            {
                                                id: 'all' as const,
                                                label: t('scheduleDiff.filters.all', {
                                                    count: activeCounts.total,
                                                    defaultValue: `Tất cả (${activeCounts.total})`,
                                                }),
                                            },
                                            {
                                                id: 'modified' as const,
                                                label: t('scheduleDiff.filters.modified', {
                                                    count: activeCounts.modified,
                                                    defaultValue: `Đổi phòng/giờ (${activeCounts.modified})`,
                                                }),
                                            },
                                            {
                                                id: 'added' as const,
                                                label: t('scheduleDiff.filters.added', {
                                                    count: activeCounts.added,
                                                    defaultValue: `Thêm (${activeCounts.added})`,
                                                }),
                                            },
                                            {
                                                id: 'removed' as const,
                                                label: t('scheduleDiff.filters.removed', {
                                                    count: activeCounts.removed,
                                                    defaultValue: `Hủy (${activeCounts.removed})`,
                                                }),
                                            },
                                        ]
                                    ).map((tab) => {
                                        const selected = categoryFilter === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                role="tab"
                                                aria-selected={selected}
                                                onClick={() => setCategoryFilter(tab.id)}
                                                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer font-num tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                                    selected
                                                        ? 'bg-accent-action text-accent-on-action shadow-xs'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 custom-scrollbar">
                    {isIdenticalAll ? (
                        <div className="py-8 text-center flex flex-col items-center justify-center gap-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <CheckCircle2 size={24} />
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
                        <div className="py-8 text-center flex flex-col items-center justify-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <CheckCircle2 size={24} />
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
                        <div className="space-y-5">
                            {visibleGroups.map((group) => (
                                <section key={group.kind} aria-label={group.title}>
                                    <div className="flex items-baseline justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800">
                                        <h3 className={`text-xs font-bold ${group.accentClass}`}>
                                            {group.title}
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

                {/* Sticky Bottom Action Footer (thumb-friendly 48px primary CTA) */}
                <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                    {mode === 'preview' ? (
                        isIdenticalAll ? (
                            <div className="flex items-center justify-end">
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    disabled={isProcessing}
                                    className="w-full sm:w-auto min-w-[160px] h-12 px-5 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                                >
                                    {t('scheduleDiff.keepCurrentClose', 'Đóng (Giữ nguyên)')}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {t(
                                        'scheduleDiff.preserveNote',
                                        'Các tùy chỉnh viết tắt và phân loại LT/TH hiện có sẽ được giữ nguyên khi áp dụng.',
                                    )}
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        disabled={isProcessing}
                                        className="min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                                    >
                                        {t('scheduleDiff.cancelKeepOld', 'Giữ lịch cũ')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onConfirm}
                                        disabled={isProcessing}
                                        className="flex-1 h-12 px-5 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] shadow-sm cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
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
                                className="min-h-[44px] px-3.5 rounded-xl text-red-700 dark:text-red-300 bg-red-50/80 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            >
                                <Trash2 size={14} />
                                <span>{t('scheduleDiff.clearSavedBtn', 'Xóa bản ghi')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onCancel}
                                className="min-h-[44px] px-5 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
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
