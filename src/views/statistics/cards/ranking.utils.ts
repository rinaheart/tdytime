/**
 * Ranking List Utilities — TdyTime Statistics
 * Pure, testable helpers for ranking bars, share percentages, and column-header sorting.
 */

export interface RankingItem {
    readonly key: string;
    /** Compact display label shown inside the summary card (may be abbreviated) */
    readonly label: string;
    /** Optional full label shown inside the expanded modal for clarity */
    readonly fullLabel?: string;
    readonly value: number;
}

export interface RankedItem extends RankingItem {
    /** 1-based statistical rank by highest value */
    readonly rank: number;
    /** Percentage share of total periods (0..100) */
    readonly sharePercent: number;
    /** Bar width percentage relative to the top-ranked item (0..100) */
    readonly barPercent: number;
}

export type RankingSortBy = 'label' | 'value';
export type RankingSortDir = 'asc' | 'desc';

/**
 * Default sort direction when switching to a column:
 * - label: ascending (A → Z, natural numeric order)
 * - value: descending (highest metric first)
 */
export const getDefaultRankingSortDir = (sortBy: RankingSortBy): RankingSortDir =>
    sortBy === 'label' ? 'asc' : 'desc';

/**
 * Compute percentage share of a value relative to total (safe against 0 / negative).
 */
export const computeSharePercent = (value: number, total: number): number => {
    if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0 || value <= 0) {
        return 0;
    }
    return Math.min(100, Math.max(0, (value / total) * 100));
};

/**
 * Format share percentage cleanly (e.g., "18.2%" or "0%").
 */
export const formatSharePercent = (sharePercent: number): string => {
    if (!Number.isFinite(sharePercent) || sharePercent <= 0) return '0%';
    if (sharePercent >= 99.95) return '100%';
    return `${sharePercent.toFixed(1)}%`;
};

/**
 * Compute relative bar width (0..100) against the highest value in the full list.
 */
export const computeBarPercent = (value: number, maxVal: number): number => {
    if (!Number.isFinite(value) || !Number.isFinite(maxVal) || maxVal <= 0 || value <= 0) {
        return 0;
    }
    return Math.min(100, Math.max(0, Math.round((value / maxVal) * 100)));
};

const getSortableLabel = (item: RankingItem): string => (item.fullLabel || item.label).trim();

const compareLabelsNaturalVi = (a: RankingItem, b: RankingItem): number =>
    getSortableLabel(a).localeCompare(getSortableLabel(b), 'vi', {
        numeric: true,
        sensitivity: 'base',
    });

/**
 * Enrich items with true 1-based statistical rank, share %, and relative bar %,
 * then sort by either the display label (Vietnamese natural collation) or the statistical value.
 */
export const buildSortedRankingItems = (
    items: readonly RankingItem[],
    totalValue: number,
    sortBy: RankingSortBy = 'value',
    sortDir: RankingSortDir = 'desc',
): RankedItem[] => {
    if (items.length === 0) return [];

    const effectiveTotal =
        totalValue > 0 ? totalValue : items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    const maxVal = items.reduce((max, item) => Math.max(max, item.value), 0) || 1;

    // Assign true 1-based rank by value descending (preserving input order on ties)
    const rankedByValue = items
        .map((item, idx) => ({ item, idx }))
        .sort((a, b) => b.item.value - a.item.value || a.idx - b.idx);

    const rankByOriginalIndex = new Map<number, number>();
    rankedByValue.forEach((entry, rankIdx) => {
        rankByOriginalIndex.set(entry.idx, rankIdx + 1);
    });

    const enriched: RankedItem[] = items.map((item, idx) => ({
        ...item,
        rank: rankByOriginalIndex.get(idx) ?? idx + 1,
        sharePercent: computeSharePercent(item.value, effectiveTotal),
        barPercent: computeBarPercent(item.value, maxVal),
    }));

    const dirMultiplier = sortDir === 'asc' ? 1 : -1;

    return [...enriched].sort((a, b) => {
        if (sortBy === 'label') {
            const cmp = compareLabelsNaturalVi(a, b);
            if (cmp !== 0) return cmp * dirMultiplier;
            return b.value - a.value;
        }

        const diff = a.value - b.value;
        if (diff !== 0) return diff * dirMultiplier;
        return compareLabelsNaturalVi(a, b);
    });
};
