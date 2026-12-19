/**
 * Ranking List Utilities — TdyTime Statistics
 * Pure, testable helpers for Standard Competition Ranking (1, 2, 2, 4),
 * unknown-bucket demotion, share percentages, relative bars, and column-header sorting.
 */

export interface RankingItem {
    readonly key: string;
    /** Compact display label shown inside the summary card (may be abbreviated) */
    readonly label: string;
    /** Optional full label shown inside the expanded modal for clarity */
    readonly fullLabel?: string;
    readonly value: number;
    /** Optional teaching session count shown in the expanded modal */
    readonly sessions?: number;
    /** Marks unassigned / unknown buckets (e.g., "Chưa rõ") so they always anchor at the bottom */
    readonly isUnknown?: boolean;
}

export interface RankedItem extends RankingItem {
    /**
     * 1-based Standard Competition Rank by highest value (ties share the same rank: 1, 2, 2, 4).
     * `null` for unassigned/unknown buckets so they never claim a statistical rank.
     */
    readonly rank: number | null;
    /** Percentage share of total periods (0..100) */
    readonly sharePercent: number;
    /** Bar width percentage relative to the top-ranked known item (0..100) */
    readonly barPercent: number;
    /** Normalized unknown flag */
    readonly isUnknown: boolean;
}

export type RankingSortBy = 'label' | 'value';
export type RankingSortDir = 'asc' | 'desc';

const UNKNOWN_LABEL_SET = new Set(['', 'chưa rõ', 'chua ro', 'unknown', '—', '-']);

/**
 * Detect whether a ranking entry represents an unassigned / unknown bucket (e.g. room missing).
 */
export const isUnknownRankingItem = (item: RankingItem): boolean => {
    if (item.isUnknown === true) return true;
    const raw = (item.fullLabel || item.label || '').trim().toLowerCase();
    return UNKNOWN_LABEL_SET.has(raw);
};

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
 * Compute relative bar width (0..100) against the highest value in the list.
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
 * Enrich items with Standard Competition Rank (1, 2, 2, 4), share %, and relative bar %,
 * demote unknown buckets ("Chưa rõ") to the bottom without assigning them a rank,
 * and sort by either the display label (Vietnamese natural collation) or the statistical value.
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

    const normalized = items.map((item, idx) => ({
        item,
        idx,
        unknown: isUnknownRankingItem(item),
    }));

    const knownEntries = normalized.filter((e) => !e.unknown);
    const maxValSource = knownEntries.length > 0 ? knownEntries : normalized;
    const maxVal = maxValSource.reduce((max, e) => Math.max(max, e.item.value), 0) || 1;

    // Assign Standard Competition Rank (1, 2, 2, 4) across known items by value descending
    const rankedKnown = [...knownEntries].sort(
        (a, b) => b.item.value - a.item.value || compareLabelsNaturalVi(a.item, b.item),
    );

    const rankByOriginalIndex = new Map<number, number | null>();
    let prevValue: number | null = null;
    let prevRank = 0;
    rankedKnown.forEach((entry, rankIdx) => {
        const rank = prevValue !== null && entry.item.value === prevValue ? prevRank : rankIdx + 1;
        prevValue = entry.item.value;
        prevRank = rank;
        rankByOriginalIndex.set(entry.idx, rank);
    });
    normalized.forEach((entry) => {
        if (entry.unknown) {
            rankByOriginalIndex.set(entry.idx, null);
        }
    });

    const enriched: RankedItem[] = normalized.map(({ item, idx, unknown }) => ({
        ...item,
        isUnknown: unknown,
        rank: rankByOriginalIndex.get(idx) ?? null,
        sharePercent: computeSharePercent(item.value, effectiveTotal),
        barPercent: computeBarPercent(item.value, maxVal),
    }));

    const dirMultiplier = sortDir === 'asc' ? 1 : -1;

    return [...enriched].sort((a, b) => {
        // Unknown / unassigned buckets always anchor at the bottom regardless of sort mode
        if (a.isUnknown !== b.isUnknown) {
            return a.isUnknown ? 1 : -1;
        }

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
