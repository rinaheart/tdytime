/**
 * RankingListCard — Unified Statistics Ranking Card + Sortable Full-List Modal/Sheet
 * Used across Top Teaching Subjects, Top Student Classes, and Primary Classrooms.
 * Keeps compact summary card layout by default and adds a top-right expand button
 * when hidden items exist, opening a full list sortable by item label or metric value.
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
    ChevronDown,
    ChevronsUpDown,
    ChevronUp,
    Maximize2,
    X,
    type LucideIcon,
} from 'lucide-react';
import {
    buildSortedRankingItems,
    formatSharePercent,
    getDefaultRankingSortDir,
    type RankingItem,
    type RankingSortBy,
    type RankingSortDir,
} from './ranking.utils';

export interface RankingListCardProps {
    title: string;
    icon: LucideIcon;
    items: readonly RankingItem[];
    defaultLimit: number;
    totalValue: number;
    /** Column header label for the item name (e.g. "Môn học", "Lớp sinh viên", "Phòng học") */
    labelColumnHeader?: string;
    /** Column header label for the statistical metric (defaults to "Số tiết · %") */
    valueColumnHeader?: string;
    valueUnitLabel?: string;
    testId?: string;
}

const RankingListCard: React.FC<RankingListCardProps> = ({
    title,
    icon: Icon,
    items,
    defaultLimit,
    totalValue,
    labelColumnHeader,
    valueColumnHeader,
    valueUnitLabel,
    testId,
}) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [sortBy, setSortBy] = useState<RankingSortBy>('value');
    const [sortDir, setSortDir] = useState<RankingSortDir>('desc');

    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeBtnRef = useRef<HTMLButtonElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const unitLabel = valueUnitLabel ?? t('common.periods');
    const resolvedLabelHeader = labelColumnHeader ?? t('stats.ranking.columns.item', 'Tên mục');
    const resolvedValueHeader =
        valueColumnHeader ?? t('stats.ranking.columns.metric', 'Số tiết · %');

    const sessionUnitLabel = t('common.sessions', 'buổi');
    const canExpand = items.length > defaultLimit;

    const effectiveTotal = useMemo(() => {
        if (totalValue > 0) return totalValue;
        return items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    }, [items, totalValue]);

    const rankedDefaultItems = useMemo(
        () => buildSortedRankingItems(items, effectiveTotal, 'value', 'desc'),
        [items, effectiveTotal],
    );

    const previewItems = useMemo(
        () => rankedDefaultItems.slice(0, defaultLimit),
        [rankedDefaultItems, defaultLimit],
    );

    const sortedItems = useMemo(() => {
        if (!isOpen) return [];
        if (sortBy === 'value' && sortDir === 'desc') return rankedDefaultItems;
        return buildSortedRankingItems(items, effectiveTotal, sortBy, sortDir);
    }, [isOpen, items, effectiveTotal, sortBy, sortDir, rankedDefaultItems]);

    const handleClose = useCallback(() => {
        setIsOpen(false);
        setSortBy('value');
        setSortDir('desc');
    }, []);

    const handleSortToggle = useCallback(
        (column: RankingSortBy) => {
            if (sortBy === column) {
                setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            } else {
                setSortBy(column);
                setSortDir(getDefaultRankingSortDir(column));
            }
        },
        [sortBy],
    );

    const renderSortIcon = (column: RankingSortBy) => {
        if (sortBy !== column) {
            return <ChevronsUpDown size={13} className="opacity-50 shrink-0" aria-hidden="true" />;
        }
        return sortDir === 'desc' ? (
            <ChevronDown size={14} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
        ) : (
            <ChevronUp size={14} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
        );
    };

    const getSortAriaLabel = (column: RankingSortBy, colLabel: string): string => {
        if (sortBy !== column) {
            return t('stats.ranking.sortByColumn', {
                column: colLabel,
                defaultValue: `Sắp xếp theo ${colLabel}`,
            });
        }
        const dirText =
            sortDir === 'asc'
                ? t('stats.ranking.sortAsc', 'tăng dần')
                : t('stats.ranking.sortDesc', 'giảm dần');
        return t('stats.ranking.sortedByColumn', {
            column: colLabel,
            direction: dirText,
            defaultValue: `Đang sắp xếp theo ${colLabel} (${dirText}), bấm để đảo chiều`,
        });
    };

    useEffect(() => {
        if (!isOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const triggerEl = triggerRef.current;

        const focusTimer = setTimeout(() => {
            closeBtnRef.current?.focus();
        }, 10);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                handleClose();
                return;
            }
            if (e.key === 'Tab' && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
                );
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (e.shiftKey) {
                    if (
                        document.activeElement === first ||
                        !dialogRef.current.contains(document.activeElement)
                    ) {
                        e.preventDefault();
                        last.focus();
                    }
                } else if (
                    document.activeElement === last ||
                    !dialogRef.current.contains(document.activeElement)
                ) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => {
            clearTimeout(focusTimer);
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown, true);
            if (triggerEl && typeof triggerEl.focus === 'function') {
                triggerEl.focus();
            }
        };
    }, [isOpen, handleClose]);

    return (
        <>
            <div
                data-testid={testId}
                className="bg-surface rounded-container p-4 md:p-5 border border-border flex flex-col h-full"
            >
                {/* Unified Card Header */}
                <div className="flex items-center justify-between gap-2 mb-5">
                    <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2 min-w-0">
                        <Icon size={15} className="text-brand shrink-0" aria-hidden="true" />
                        <span className="truncate">{title}</span>
                    </h2>

                    {canExpand && (
                        <button
                            ref={triggerRef}
                            type="button"
                            onClick={() => setIsOpen(true)}
                            title={t('stats.ranking.viewAll')}
                            className="group min-h-[40px] min-w-[40px] -my-2 -mr-2 px-2 inline-flex items-center justify-end gap-1.5 rounded-control text-text-secondary hover:text-brand hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <span className="sr-only">
                                {t('stats.ranking.expandAria', {
                                    title,
                                    count: items.length,
                                })}{' '}
                            </span>
                            <span className="text-[11px] font-num tabular-nums font-medium">
                                {defaultLimit}/{items.length}
                            </span>
                            <Maximize2
                                size={14}
                                strokeWidth={2}
                                className="text-text-secondary group-hover:text-brand transition-colors shrink-0"
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </div>

                {/* Unified Preview Rows */}
                {previewItems.length === 0 ? (
                    <p className="text-xs text-text-muted py-4 text-center">
                        {t('common.noData', 'Không có dữ liệu')}
                    </p>
                ) : (
                    <div className="flex-1 flex flex-col divide-y divide-border">
                        {previewItems.map((item) => {
                            const rankColor =
                                item.rank === 1
                                    ? 'bg-brand-subtle text-brand'
                                    : 'bg-surface-subtle text-text-secondary';

                            return (
                                <div
                                    key={item.key}
                                    className="py-2.5 first:pt-0 last:pb-0 space-y-1.5 w-full"
                                >
                                    <div className="flex items-center justify-between gap-2 w-full">
                                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                            <span
                                                className={`text-xs font-bold w-6 h-6 shrink-0 flex items-center justify-center rounded-full font-num tabular-nums ${rankColor}`}
                                                title={
                                                    item.rank !== null
                                                        ? t('stats.ranking.rankTooltip', {
                                                              rank: item.rank,
                                                              defaultValue: `Hạng #${item.rank} theo số tiết`,
                                                          })
                                                        : undefined
                                                }
                                            >
                                                {item.rank !== null ? item.rank : '—'}
                                            </span>
                                            <span
                                                className={`text-xs font-semibold truncate min-w-0 ${
                                                    item.isUnknown
                                                        ? 'text-text-secondary italic'
                                                        : 'text-text-primary'
                                                }`}
                                                title={item.fullLabel || item.label}
                                            >
                                                {item.label}
                                            </span>
                                        </div>
                                        <div className="inline-flex items-baseline gap-1 shrink-0 font-num tabular-nums">
                                            <span className="text-xs font-bold text-text-primary">
                                                {item.value}
                                            </span>
                                            <span className="text-[11px] font-medium text-text-muted">
                                                {unitLabel}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ${
                                                item.isUnknown
                                                    ? 'bg-border-strong'
                                                    : 'bg-brand-chart'
                                            }`}
                                            style={{ width: `${item.barPercent}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Full-List Modal (Desktop) / Bottom Sheet (Mobile) */}
            {isOpen &&
                createPortal(
                    <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div
                            className="absolute inset-0 bg-slate-950/50 dark:bg-black/75 backdrop-blur-[2px] animate-in fade-in duration-150"
                            onClick={handleClose}
                            aria-hidden="true"
                        />
                        <div
                            ref={dialogRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={titleId}
                            className="relative w-full sm:max-w-lg max-h-[85vh] sm:max-h-[80vh] bg-surface rounded-t-dialog sm:rounded-dialog shadow-modal border border-border flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-150"
                        >
                            {/* Modal Header */}
                            <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 shrink-0">
                                <div className="min-w-0">
                                    <h2
                                        id={titleId}
                                        className="text-sm font-bold text-text-primary flex items-center gap-2 truncate"
                                    >
                                        <Icon
                                            size={16}
                                            className="text-brand shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">{title}</span>
                                    </h2>
                                    <p className="text-xs text-text-muted font-num tabular-nums mt-0.5">
                                        {t('stats.ranking.summary', {
                                            count: items.length,
                                            total: effectiveTotal,
                                            unit: unitLabel,
                                        })}
                                    </p>
                                </div>

                                <button
                                    ref={closeBtnRef}
                                    type="button"
                                    onClick={handleClose}
                                    aria-label={t('common.close')}
                                    title={t('common.close')}
                                    className="w-11 h-11 -mr-1.5 flex items-center justify-center rounded-control text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    <X size={18} aria-hidden="true" />
                                </button>
                            </div>

                            {/* Full Scrollable Semantic Table with Sticky Sortable Column Headers */}
                            <div className="overflow-y-auto flex-1 custom-scrollbar">
                                <table className="w-full border-collapse" aria-label={title}>
                                    <thead className="sticky top-0 z-10 bg-surface-subtle border-b border-border">
                                        <tr>
                                            <th
                                                scope="col"
                                                aria-sort={
                                                    sortBy === 'label'
                                                        ? sortDir === 'asc'
                                                            ? 'ascending'
                                                            : 'descending'
                                                        : 'none'
                                                }
                                                className="pl-4 sm:pl-5 pr-2 py-0 text-left font-normal"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => handleSortToggle('label')}
                                                    aria-pressed={sortBy === 'label'}
                                                    aria-label={getSortAriaLabel(
                                                        'label',
                                                        resolvedLabelHeader,
                                                    )}
                                                    className={`min-h-[40px] -ml-2 px-2 py-2 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider rounded-control transition-colors cursor-pointer max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                                        sortBy === 'label'
                                                            ? 'text-brand font-bold'
                                                            : 'text-text-secondary hover:text-text-primary font-semibold'
                                                    }`}
                                                >
                                                    <span className="truncate">
                                                        {resolvedLabelHeader}
                                                    </span>
                                                    {renderSortIcon('label')}
                                                </button>
                                            </th>
                                            <th
                                                scope="col"
                                                aria-sort={
                                                    sortBy === 'value'
                                                        ? sortDir === 'asc'
                                                            ? 'ascending'
                                                            : 'descending'
                                                        : 'none'
                                                }
                                                className="pl-2 pr-4 sm:pr-5 py-0 text-right font-normal whitespace-nowrap w-[1%]"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => handleSortToggle('value')}
                                                    aria-pressed={sortBy === 'value'}
                                                    aria-label={getSortAriaLabel(
                                                        'value',
                                                        resolvedValueHeader,
                                                    )}
                                                    className={`min-h-[40px] -mr-2 px-2 py-2 inline-flex items-center justify-end gap-1.5 text-[11px] uppercase tracking-wider rounded-control transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                                        sortBy === 'value'
                                                            ? 'text-brand font-bold'
                                                            : 'text-text-secondary hover:text-text-primary font-semibold'
                                                    }`}
                                                >
                                                    <span>{resolvedValueHeader}</span>
                                                    {renderSortIcon('value')}
                                                </button>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {sortedItems.map((item) => {
                                            const isLabelSorted = sortBy === 'label';
                                            const rankColor =
                                                !isLabelSorted && item.rank === 1
                                                    ? 'bg-brand-subtle text-brand'
                                                    : 'bg-surface-subtle text-text-secondary';
                                            const rankBadgeShape =
                                                isLabelSorted && item.rank !== null
                                                    ? 'min-w-[28px] h-6 px-1.5 rounded-badge text-[11px]'
                                                    : 'w-6 h-6 rounded-full text-xs';
                                            const rankLabel =
                                                item.rank === null
                                                    ? '—'
                                                    : isLabelSorted
                                                      ? `#${item.rank}`
                                                      : String(item.rank);
                                            const displayTitle = item.fullLabel || item.label;
                                            const hasSessions =
                                                typeof item.sessions === 'number' &&
                                                item.sessions > 0;

                                            return (
                                                <tr key={item.key}>
                                                    <td className="pl-4 sm:pl-5 pr-2 py-3 align-top">
                                                        <div className="space-y-1.5 min-w-0">
                                                            <div className="flex items-start gap-2.5 min-w-0">
                                                                <span
                                                                    className={`font-bold shrink-0 flex items-center justify-center font-num tabular-nums mt-0.5 ${rankBadgeShape} ${rankColor}`}
                                                                    title={
                                                                        item.rank !== null
                                                                            ? t(
                                                                                  'stats.ranking.rankTooltip',
                                                                                  {
                                                                                      rank: item.rank,
                                                                                      defaultValue: `Hạng #${item.rank} theo số tiết`,
                                                                                  },
                                                                              )
                                                                            : undefined
                                                                    }
                                                                >
                                                                    {rankLabel}
                                                                </span>
                                                                <span
                                                                    className={`text-xs font-semibold leading-snug break-words min-w-0 pt-0.5 ${
                                                                        item.isUnknown
                                                                            ? 'text-text-secondary italic'
                                                                            : 'text-text-primary'
                                                                    }`}
                                                                >
                                                                    {displayTitle}
                                                                </span>
                                                            </div>
                                                            <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                                        item.isUnknown
                                                                            ? 'bg-border-strong'
                                                                            : 'bg-brand-chart'
                                                                    }`}
                                                                    style={{
                                                                        width: `${item.barPercent}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="pl-2 pr-4 sm:pr-5 py-3 align-top text-right whitespace-nowrap w-[1%]">
                                                        <div className="flex flex-col items-end font-num tabular-nums pt-0.5">
                                                            <div className="inline-flex items-baseline justify-end gap-1">
                                                                <span className="text-xs font-bold text-text-primary">
                                                                    {item.value}
                                                                </span>
                                                                <span className="text-[11px] font-medium text-text-muted">
                                                                    {unitLabel}
                                                                </span>
                                                                <span
                                                                    className="text-[11px] text-text-muted"
                                                                    aria-hidden="true"
                                                                >
                                                                    ·
                                                                </span>
                                                                <span className="text-[11px] font-semibold text-text-secondary">
                                                                    {formatSharePercent(
                                                                        item.sharePercent,
                                                                    )}
                                                                </span>
                                                            </div>
                                                            {hasSessions && (
                                                                <span className="text-[11px] font-medium text-text-muted mt-0.5">
                                                                    {item.sessions}{' '}
                                                                    {sessionUnitLabel}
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
                    </div>,
                    document.body,
                )}
        </>
    );
};

export default React.memo(RankingListCard);
