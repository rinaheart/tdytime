/**
 * Ranking List Utilities — TdyTime Statistics
 * Pure, testable helpers for ranking bars, share percentages, and diacritic-insensitive search.
 */

export interface RankingItem {
    readonly key: string;
    /** Compact display label shown inside the summary card (may be abbreviated) */
    readonly label: string;
    /** Optional full label shown inside the expanded modal for clarity */
    readonly fullLabel?: string;
    readonly value: number;
}

export interface RankedSearchItem extends RankingItem {
    /** 1-based rank in the original unfiltered list */
    readonly rank: number;
    /** Percentage share of total periods (0..100) */
    readonly sharePercent: number;
    /** Bar width percentage relative to the top-ranked item (0..100) */
    readonly barPercent: number;
}

/**
 * Normalize Vietnamese/Latin text for forgiving diacritic-insensitive search.
 */
export const normalizeSearchText = (text: string): string => {
    if (!text) return '';
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .trim();
};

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

/**
 * Enrich items with true 1-based rank, share %, and relative bar %,
 * then filter by query (matching both compact label and fullLabel, diacritic-insensitive).
 */
export const buildRankedSearchItems = (
    items: readonly RankingItem[],
    totalValue: number,
    query: string,
): RankedSearchItem[] => {
    if (items.length === 0) return [];

    const effectiveTotal =
        totalValue > 0 ? totalValue : items.reduce((sum, item) => sum + Math.max(0, item.value), 0);
    const maxVal = items.reduce((max, item) => Math.max(max, item.value), 0) || 1;
    const normalizedQuery = normalizeSearchText(query);

    const enriched: RankedSearchItem[] = items.map((item, idx) => ({
        ...item,
        rank: idx + 1,
        sharePercent: computeSharePercent(item.value, effectiveTotal),
        barPercent: computeBarPercent(item.value, maxVal),
    }));

    if (!normalizedQuery) return enriched;

    return enriched.filter((item) => {
        const haystack = normalizeSearchText(
            item.fullLabel && item.fullLabel !== item.label
                ? `${item.label} ${item.fullLabel}`
                : item.label,
        );
        return haystack.includes(normalizedQuery);
    });
};
