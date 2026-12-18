import { describe, it, expect } from 'vitest';
import {
    buildRankedSearchItems,
    computeBarPercent,
    computeSharePercent,
    formatSharePercent,
    normalizeSearchText,
    type RankingItem,
} from './ranking.utils';

describe('ranking.utils — pure math & Vietnamese diacritic-insensitive search', () => {
    const sampleItems: RankingItem[] = [
        { key: '1', label: 'GP', fullLabel: 'Giải phẫu học đại cương', value: 45 },
        { key: '2', label: 'SL', fullLabel: 'Sinh lý bệnh miễn dịch', value: 30 },
        { key: '3', label: 'ĐD', fullLabel: 'Điều dưỡng cơ bản', value: 15 },
        { key: '4', label: 'HS', fullLabel: 'Hóa sinh lâm sàng', value: 10 },
    ];

    it('normalizes Vietnamese diacritics including đ/Đ safely', () => {
        expect(normalizeSearchText('Điều Dưỡng Cơ Bản')).toBe('dieu duong co ban');
        expect(normalizeSearchText('Giải phẫu học')).toBe('giai phau hoc');
        expect(normalizeSearchText('')).toBe('');
    });

    it('computes safe share percentages and relative bar widths without NaN', () => {
        expect(computeSharePercent(45, 100)).toBe(45);
        expect(computeSharePercent(0, 100)).toBe(0);
        expect(computeSharePercent(10, 0)).toBe(0);
        expect(formatSharePercent(18.24)).toBe('18.2%');
        expect(formatSharePercent(0)).toBe('0%');
        expect(formatSharePercent(100)).toBe('100%');

        expect(computeBarPercent(45, 45)).toBe(100);
        expect(computeBarPercent(15, 45)).toBe(33);
        expect(computeBarPercent(10, 0)).toBe(0);
    });

    it('preserves original 1-based rank, share %, and matches both abbreviated label and fullLabel', () => {
        const all = buildRankedSearchItems(sampleItems, 100, '');
        expect(all.map((i) => ({ rank: i.rank, share: i.sharePercent, bar: i.barPercent }))).toEqual([
            { rank: 1, share: 45, bar: 100 },
            { rank: 2, share: 30, bar: 67 },
            { rank: 3, share: 15, bar: 33 },
            { rank: 4, share: 10, bar: 22 },
        ]);

        // Search without Vietnamese diacritics on fullLabel preserves original rank #3
        const filteredFull = buildRankedSearchItems(sampleItems, 100, 'dieu duong');
        expect(filteredFull).toHaveLength(1);
        expect(filteredFull[0].rank).toBe(3);
        expect(filteredFull[0].sharePercent).toBe(15);

        // Search on short abbreviated label also matches
        const filteredAbbr = buildRankedSearchItems(sampleItems, 100, 'hs');
        expect(filteredAbbr).toHaveLength(1);
        expect(filteredAbbr[0].rank).toBe(4);
    });

    it('falls back to sum of items when totalValue is 0', () => {
        const res = buildRankedSearchItems(sampleItems, 0, '');
        expect(res[0].sharePercent).toBe(45);
    });
});
