import { describe, it, expect } from 'vitest';
import {
    buildSortedRankingItems,
    computeBarPercent,
    computeSharePercent,
    formatSharePercent,
    getDefaultRankingSortDir,
    type RankingItem,
} from './ranking.utils';

describe('ranking.utils', () => {
    it('returns intuitive default sort directions per column', () => {
        expect(getDefaultRankingSortDir('label')).toBe('asc');
        expect(getDefaultRankingSortDir('value')).toBe('desc');
    });

    it('computes and formats share percentages and bar widths safely', () => {
        expect(computeSharePercent(15, 60)).toBeCloseTo(25);
        expect(computeSharePercent(0, 60)).toBe(0);
        expect(computeSharePercent(10, 0)).toBe(0);

        expect(formatSharePercent(0)).toBe('0%');
        expect(formatSharePercent(18.24)).toBe('18.2%');
        expect(formatSharePercent(100)).toBe('100%');

        expect(computeBarPercent(30, 60)).toBe(50);
        expect(computeBarPercent(10, 0)).toBe(0);
    });

    it('sorts by metric (desc/asc) and by label (natural Vietnamese collation) while preserving true statistical rank', () => {
        const items: RankingItem[] = [
            { key: '1', label: 'P.A10', fullLabel: 'P.A10', value: 40 },
            { key: '2', label: 'P.A2', fullLabel: 'P.A2', value: 30 },
            { key: '3', label: 'ĐD', fullLabel: 'Điều dưỡng cơ bản', value: 20 },
            { key: '4', label: 'GP', fullLabel: 'Giải phẫu học', value: 10 },
        ];

        // Default: value descending
        const byValueDesc = buildSortedRankingItems(items, 100, 'value', 'desc');
        expect(byValueDesc.map((i) => i.key)).toEqual(['1', '2', '3', '4']);
        expect(byValueDesc.map((i) => i.rank)).toEqual([1, 2, 3, 4]);
        expect(byValueDesc[0].sharePercent).toBeCloseTo(40);
        expect(byValueDesc[0].barPercent).toBe(100);

        // Value ascending preserves original rank numbers
        const byValueAsc = buildSortedRankingItems(items, 100, 'value', 'asc');
        expect(byValueAsc.map((i) => i.key)).toEqual(['4', '3', '2', '1']);
        expect(byValueAsc.map((i) => i.rank)).toEqual([4, 3, 2, 1]);

        // Label ascending uses natural numeric & Vietnamese collation (Điều dưỡng < Giải phẫu < P.A2 < P.A10)
        const byLabelAsc = buildSortedRankingItems(items, 100, 'label', 'asc');
        expect(byLabelAsc.map((i) => i.fullLabel)).toEqual([
            'Điều dưỡng cơ bản',
            'Giải phẫu học',
            'P.A2',
            'P.A10',
        ]);
        expect(byLabelAsc.map((i) => i.rank)).toEqual([3, 4, 2, 1]);

        // Label descending reverses natural order
        const byLabelDesc = buildSortedRankingItems(items, 100, 'label', 'desc');
        expect(byLabelDesc.map((i) => i.fullLabel)).toEqual([
            'P.A10',
            'P.A2',
            'Giải phẫu học',
            'Điều dưỡng cơ bản',
        ]);
    });

    it('falls back to sum of items when totalValue is 0 and handles empty arrays', () => {
        expect(buildSortedRankingItems([], 100)).toEqual([]);

        const res = buildSortedRankingItems(
            [
                { key: 'a', label: 'Lớp A', value: 10 },
                { key: 'b', label: 'Lớp B', value: 30 },
            ],
            0,
            'value',
            'desc',
        );
        expect(res.map((r) => r.key)).toEqual(['b', 'a']);
        expect(res[0].rank).toBe(1);
        expect(res[0].sharePercent).toBeCloseTo(75);
        expect(res[1].sharePercent).toBeCloseTo(25);
    });

    it('assigns Standard Competition Ranking (1, 2, 2, 4) for tied periods and pins unknown buckets at the bottom without rank', () => {
        const items: RankingItem[] = [
            { key: 'u', label: 'Chưa rõ', value: 99, sessions: 10 },
            { key: 'b', label: 'P.B', value: 30, sessions: 6 },
            { key: 'a', label: 'P.A', value: 30, sessions: 5 },
            { key: 'top', label: 'P.1', value: 50, sessions: 8 },
            { key: 'low', label: 'P.C', value: 10, sessions: 2 },
        ];

        const byValue = buildSortedRankingItems(items, 219, 'value', 'desc');
        expect(byValue.map((i) => i.label)).toEqual(['P.1', 'P.A', 'P.B', 'P.C', 'Chưa rõ']);
        expect(byValue.map((i) => i.rank)).toEqual([1, 2, 2, 4, null]);
        expect(byValue[0].barPercent).toBe(100);
        expect(byValue[4].isUnknown).toBe(true);

        // Even when sorting A -> Z or value asc, unknown stays anchored at the bottom
        const byLabelAsc = buildSortedRankingItems(items, 219, 'label', 'asc');
        expect(byLabelAsc[byLabelAsc.length - 1].label).toBe('Chưa rõ');
        expect(byLabelAsc.map((i) => i.rank)).toEqual([1, 2, 2, 4, null]);

        const byValueAsc = buildSortedRankingItems(items, 219, 'value', 'asc');
        expect(byValueAsc[byValueAsc.length - 1].label).toBe('Chưa rõ');
    });
});
