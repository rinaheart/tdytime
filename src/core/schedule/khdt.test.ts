import { describe, it, expect } from 'vitest';
import {
    KHDT_2026_2027_WEEKS,
    resolveKhdtWeekNumber,
    getDisplayWeekNumber,
} from './khdt';

describe('KHDT 2026–2027 week mapping', () => {
    it('defines all 52 contiguous Monday-to-Sunday weeks from 2026-08-31 to 2027-08-29', () => {
        expect(KHDT_2026_2027_WEEKS).toHaveLength(52);
        expect(KHDT_2026_2027_WEEKS[0].week).toBe(1);
        expect(KHDT_2026_2027_WEEKS[0].startIso).toBe('2026-08-31');
        expect(KHDT_2026_2027_WEEKS[51].week).toBe(52);
        expect(KHDT_2026_2027_WEEKS[51].startIso).toBe('2027-08-23');

        for (let i = 1; i < KHDT_2026_2027_WEEKS.length; i++) {
            const prev = KHDT_2026_2027_WEEKS[i - 1];
            const curr = KHDT_2026_2027_WEEKS[i];
            expect(curr.week).toBe(i + 1);
            expect(curr.startUtcMs - prev.startUtcMs).toBe(7 * 24 * 60 * 60 * 1000);
        }
    });

    it('maps key UMS dateRanges across HK1, year boundary, Tet, and HK2 to official KHDT weeks', () => {
        expect(resolveKhdtWeekNumber('31/08/2026 - 06/09/2026')).toBe(1);
        expect(resolveKhdtWeekNumber('07/09/2026 - 13/09/2026')).toBe(2);
        expect(resolveKhdtWeekNumber('14/12/2026 - 20/12/2026')).toBe(16);
        expect(resolveKhdtWeekNumber('28/12/2026 - 03/01/2027')).toBe(18);
        expect(resolveKhdtWeekNumber('01/02/2027 - 07/02/2027')).toBe(23);
        expect(resolveKhdtWeekNumber('15/02/2027 - 21/02/2027')).toBe(25);
        expect(resolveKhdtWeekNumber('22/02/2027 - 28/02/2027')).toBe(26);
        expect(resolveKhdtWeekNumber('23/08/2027 - 29/08/2027')).toBe(52);
    });

    it('resolves mid-week single dates (including Sunday end and ISO YYYY-MM-DD)', () => {
        expect(resolveKhdtWeekNumber('06/09/2026')).toBe(1);
        expect(resolveKhdtWeekNumber('2026-12-16')).toBe(16);
        expect(resolveKhdtWeekNumber('29/08/2027')).toBe(52);
    });

    it('returns null for invalid calendar dates and out-of-range years', () => {
        expect(resolveKhdtWeekNumber('')).toBeNull();
        expect(resolveKhdtWeekNumber(null)).toBeNull();
        expect(resolveKhdtWeekNumber('31/02/2027 - 06/03/2027')).toBeNull();
        expect(resolveKhdtWeekNumber('24/08/2026 - 30/08/2026')).toBeNull();
        expect(resolveKhdtWeekNumber('30/08/2027 - 05/09/2027')).toBeNull();
    });

    it('getDisplayWeekNumber uses KHDT week when matched and falls back otherwise', () => {
        expect(getDisplayWeekNumber('07/09/2026 - 13/09/2026', 1)).toBe(2);
        expect(getDisplayWeekNumber('22/02/2027 - 28/02/2027', 1)).toBe(26);
        expect(getDisplayWeekNumber('04/09/2028 - 10/09/2028', 3)).toBe(3);
        expect(getDisplayWeekNumber(undefined, 7)).toBe(7);
    });
});
