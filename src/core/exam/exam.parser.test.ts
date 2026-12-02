import { describe, it, expect } from 'vitest';
import { getExamStatus, parseExamText, toTimestamp } from './exam.parser';

describe('exam.parser.ts — Timestamp Validation, NaN Safety & Unique IDs', () => {
    it('rejects malformed dates, TBD strings, and calendar overflows in toTimestamp', () => {
        expect(Number.isNaN(toTimestamp('TBD', '08:00'))).toBe(true);
        expect(Number.isNaN(toTimestamp('31/02/2026', '08:00'))).toBe(true);
        expect(Number.isNaN(toTimestamp('15/05/2026', '25:00'))).toBe(true);
        expect(Number.isFinite(toTimestamp('15/05/2026', '07g30'))).toBe(true);
    });

    it('never returns "ongoing" when timestamps are NaN', () => {
        expect(getExamStatus(Number.NaN, Number.NaN, Date.now())).toBe('upcoming');
        expect(getExamStatus(1000, Number.NaN, 1500)).toBe('upcoming');
    });

    it('skips malformed exam rows and assigns unique IDs to same-day multi-shift/room sessions', () => {
        const tsv = [
            'STT\tMã học phần\tTên học phần\tPhòng\tHình thức thi\tNgày thi\tGiờ thi\tThời lượng\tVai trò',
            '1\tINT101\tLập trình Web\t.K.201\tTự luận\t15/05/2026\t07g30\t90\tCBCT1',
            '2\tINT101\tLập trình Web\t.K.202\tTự luận\t15/05/2026\t07g30\t90\tCBCT2',
            '3\tINT101\tLập trình Web\t.K.201\tTự luận\t15/05/2026\t13g30\t90\tCBCT1',
            '4\tINT102\tMạng máy tính\t.K.203\tVấn đáp\tTBD\t07g30\t60\tCBCT1',
        ].join('\n');

        const sessions = parseExamText(tsv);
        expect(sessions).toHaveLength(3);
        const uniqueIds = new Set(sessions.map((s) => s.id));
        expect(uniqueIds.size).toBe(3);
        expect(sessions.every((s) => Number.isFinite(s.startTime) && Number.isFinite(s.endTime))).toBe(true);
    });
});
