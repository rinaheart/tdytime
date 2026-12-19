import { describe, it, expect } from 'vitest';
import {
    BOOKMARKLET_DEFAULT_NAME_VI,
    buildNetscapeBookmarkHtml,
    buildScheduleExportFilename,
    extractYearAndSemesterTags,
    formatTeacherFilenameSlug,
    toPureAsciiJs,
} from './bookmarklet.utils';

describe('bookmarklet.utils', () => {
    it('formats Vietnamese teacher names into ASCII PascalCase without academic titles', () => {
        expect(formatTeacherFilenameSlug('Nguyễn Văn An')).toBe('NguyenVanAn');
        expect(formatTeacherFilenameSlug('TS. Nguyễn Văn An')).toBe('NguyenVanAn');
        expect(formatTeacherFilenameSlug('PGS.TS. Đặng Thị Hồng Ánh')).toBe('DangThiHongAnh');
        expect(formatTeacherFilenameSlug('NGUYỄN VĂN AN')).toBe('NguyenVanAn');
        expect(formatTeacherFilenameSlug('BS.CKII. Võ Minh Tuấn')).toBe('VoMinhTuan');
        expect(formatTeacherFilenameSlug('')).toBe('GiangVien');
    });

    it('builds exact standardized schedule export filename (Teacher-Year-HK-YYYYMMDD.html)', () => {
        const exportDate = new Date(2026, 11, 18); // 2026-12-18
        expect(
            buildScheduleExportFilename(
                'TS. Nguyễn Văn An',
                'Học kỳ: 1, năm học: 2026-2027',
                exportDate,
            ),
        ).toBe('NguyenVanAn-20262027-HK1-20261218.html');

        expect(
            buildScheduleExportFilename(
                'Đỗ Thị Mai',
                'Học kỳ: 2, năm học: 2026 - 2027',
                new Date(2027, 0, 5),
            ),
        ).toBe('DoThiMai-20262027-HK2-20270105.html');

        expect(
            buildScheduleExportFilename('Trần Bình', 'Học kỳ: Hè, năm học: 2026-2027', exportDate),
        ).toBe('TranBinh-20262027-HKHe-20261218.html');
    });

    it('extracts fallback year and semester tags cleanly when metadata is absent', () => {
        const res = extractYearAndSemesterTags('', new Date(2026, 8, 1));
        expect(res).toEqual({ yearTag: '20262027', semesterTag: 'HK0' });
    });

    it('escapes all non-ASCII Vietnamese characters into pure ASCII \\uXXXX sequences', () => {
        const ascii = toPureAsciiJs('var m="Mở TdyTime Đã lưu";');
        expect(/^[\x20-\x7E]+$/.test(ascii)).toBe(true);
        // Evaluates back to the exact original Vietnamese text
        const evaluated = new Function(`${ascii} return m;`)();
        expect(evaluated).toBe('Mở TdyTime Đã lưu');
    });

    it('generates a valid Netscape Bookmark HTML file with calendar icon name and escaped URL', () => {
        const html = buildNetscapeBookmarkHtml(
            'javascript:(function()%7B%7D)()',
            BOOKMARKLET_DEFAULT_NAME_VI,
            1700000000,
        );
        expect(html).toContain('<!DOCTYPE NETSCAPE-Bookmark-file-1>');
        expect(html).toContain('HREF="javascript:(function()%7B%7D)()"');
        expect(html).toContain(BOOKMARKLET_DEFAULT_NAME_VI);
        expect(html).toContain('ADD_DATE="1700000000"');
    });
});
