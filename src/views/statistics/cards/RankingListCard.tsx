/**
 * RankingListCard — Unified Statistics Ranking Card + Full-List Modal/Sheet
 * Used across Top Teaching Subjects, Top Student Classes, and Primary Classrooms.
 * Keeps compact summary card layout by default and adds a top-right expand button
 * when hidden items exist, opening a searchable full list with period share %.
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Maximize2, Search, X, type LucideIcon } from 'lucide-react';
import {
    buildRankedSearchItems,
    computeBarPercent,
    formatSharePercent,
    type RankingItem,
} from './ranking.utils';

export interface RankingListCardProps {
    title: string;
    icon: LucideIcon;
    items: readonly RankingItem[];
    defaultLimit: number;
    totalValue: number;
    valueUnitLabel?: string;
    testId?: string;
}

const RankingListCard: React.FC<RankingListCardProps> = ({
    title,
    icon: Icon,
    items,
    defaultLimit,
    totalValue,
    valueUnitLabel,
    testId,
}) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');

    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const closeBtnRef = useRef<HTMLButtonElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const unitLabel = valueUnitLabel ?? t('common.periods');
    const canExpand = items.length > defaultLimit;
    const previewItems = useMemo(() => items.slice(0, defaultLimit), [items, defaultLimit]);
    const maxPreviewValue = items[0]?.value || 1;

    const effectiveTotal = useMemo(() => {
        if (totalValue > 0) return totalValue;
        return items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    }, [items, totalValue]);

    const filteredItems = useMemo(
        () => (isOpen ? buildRankedSearchItems(items, effectiveTotal, query) : []),
        [isOpen, items, effectiveTotal, query],
    );

    const handleClose = useCallback(() => {
        setIsOpen(false);
        setQuery('');
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const triggerEl = triggerRef.current;

        const focusTimer = setTimeout(() => {
            if (searchInputRef.current) {
                searchInputRef.current.focus();
            } else {
                closeBtnRef.current?.focus();
            }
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
                    'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

    const hasQuery = query.trim().length > 0;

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
                            aria-label={t('stats.ranking.expandAria', {
                                title,
                                count: items.length,
                            })}
                            title={t('stats.ranking.viewAll')}
                            className="group min-h-[40px] min-w-[40px] -my-2 -mr-2 px-2 inline-flex items-center justify-end gap-1.5 rounded-control text-text-muted hover:text-brand hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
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
                    <div className="flex-1 flex flex-col justify-between divide-y divide-border">
                        {previewItems.map((item, idx) => {
                            const barPct = computeBarPercent(item.value, maxPreviewValue);
                            const rankColor =
                                idx === 0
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
                                            >
                                                {idx + 1}
                                            </span>
                                            <span
                                                className="text-xs font-semibold text-text-primary truncate min-w-0"
                                                title={item.fullLabel || item.label}
                                            >
                                                {item.label}
                                            </span>
                                        </div>
                                        <span className="text-xs font-bold font-num tabular-nums text-text-primary shrink-0">
                                            {item.value}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-500 bg-brand-chart"
                                            style={{ width: `${barPct}%` }}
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
                                    className="w-11 h-11 -mr-1.5 flex items-center justify-center rounded-control text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    <X size={18} aria-hidden="true" />
                                </button>
                            </div>

                            {/* Search Bar */}
                            <div className="px-4 sm:px-5 py-3 border-b border-border bg-surface shrink-0">
                                <div className="relative flex items-center">
                                    <Search
                                        size={15}
                                        className="absolute left-3 text-text-muted pointer-events-none"
                                        aria-hidden="true"
                                    />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder={t('stats.ranking.searchPlaceholder')}
                                        aria-label={t('stats.ranking.searchPlaceholder')}
                                        className="w-full min-h-[40px] pl-9 pr-10 py-2 text-xs font-medium bg-surface-subtle text-text-primary placeholder:text-text-muted border border-border rounded-control focus:outline-none focus:border-brand focus:ring-2 focus:ring-focus/25 transition-colors"
                                    />
                                    {hasQuery && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQuery('');
                                                searchInputRef.current?.focus();
                                            }}
                                            aria-label={t('stats.ranking.clearSearch')}
                                            className="absolute right-1 w-9 h-9 flex items-center justify-center rounded-control text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                        >
                                            <X size={14} aria-hidden="true" />
                                        </button>
                                    )}
                                </div>
                                {hasQuery && (
                                    <p className="mt-1.5 text-[11px] font-medium text-text-muted font-num tabular-nums">
                                        {t('stats.ranking.filteredCount', {
                                            shown: filteredItems.length,
                                            total: items.length,
                                        })}
                                    </p>
                                )}
                            </div>

                            {/* Full Scrollable List */}
                            <div className="overflow-y-auto flex-1 px-4 sm:px-5 py-3 custom-scrollbar">
                                {filteredItems.length === 0 ? (
                                    <div className="py-10 text-center space-y-3">
                                        <p className="text-xs text-text-muted">
                                            {t('stats.ranking.noResults')}
                                        </p>
                                        {hasQuery && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setQuery('');
                                                    searchInputRef.current?.focus();
                                                }}
                                                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-brand bg-surface-subtle hover:bg-surface-muted border border-border rounded-control transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                            >
                                                {t('stats.ranking.clearSearch')}
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="divide-y divide-border">
                                        {filteredItems.map((item) => {
                                            const rankColor =
                                                item.rank === 1
                                                    ? 'bg-brand-subtle text-brand'
                                                    : 'bg-surface-subtle text-text-secondary';
                                            const displayTitle = item.fullLabel || item.label;

                                            return (
                                                <div
                                                    key={item.key}
                                                    className="py-3 first:pt-0.5 last:pb-1 space-y-1.5"
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                                            <span
                                                                className={`text-xs font-bold w-6 h-6 shrink-0 flex items-center justify-center rounded-full font-num tabular-nums mt-0.5 ${rankColor}`}
                                                            >
                                                                {item.rank}
                                                            </span>
                                                            <span className="text-xs font-semibold text-text-primary leading-snug break-words min-w-0 pt-0.5">
                                                                {displayTitle}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-baseline gap-1 shrink-0 font-num tabular-nums pt-0.5 whitespace-nowrap">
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
                                                                {formatSharePercent(item.sharePercent)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-300 bg-brand-chart"
                                                            style={{ width: `${item.barPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
};

export default React.memo(RankingListCard);
