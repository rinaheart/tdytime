import { describe, it, expect } from 'vitest';
import { generateAutoAbbreviation } from './abbreviation.utils';

describe('generateAutoAbbreviation', () => {
    it('preserves existing uppercase acronyms (CS, SSCĐ) and normalizes & to -', () => {
        expect(generateAutoAbbreviation('Quản lý Hộ sinh & CS sức khỏe SSCĐ')).toBe(
            'QLHS-CSSKSSCĐ',
        );
    });

    it('handles ALL-CAPS source titles without collapsing consonant acronyms or bloating normal words', () => {
        expect(generateAutoAbbreviation('QUẢN LÝ HỘ SINH & CS SỨC KHỎE SSCĐ')).toBe(
            'QLHS-CSSKSSCĐ',
        );
        expect(generateAutoAbbreviation('HÓA SINH LÂM SÀNG NÂNG CAO')).toBe('HSLSNC');
    });

    it('preserves standard mixed-case behavior for regular Vietnamese course names', () => {
        expect(generateAutoAbbreviation('Hóa sinh lâm sàng nâng cao')).toBe('HSLSNC');
        expect(generateAutoAbbreviation('Chăm sóc sức khỏe cộng đồng')).toBe('CSSKCĐ');
        expect(generateAutoAbbreviation('Dược lý lâm sàng ứng dụng')).toBe('DLLSƯD');
        expect(generateAutoAbbreviation('Ảnh hưởng ở ống tiêu hóa')).toBe('AHƠÔTH');
    });

    it('preserves embedded uppercase acronyms, numbers, Roman numerals, and alphanumeric codes', () => {
        expect(generateAutoAbbreviation('Thực hành ĐD ngoại khoa')).toBe('THĐDNK');
        expect(generateAutoAbbreviation('Tiếng Anh CNTT')).toBe('TACNTT');
        expect(generateAutoAbbreviation('CS người bệnh cấp cứu - HSCC')).toBe('CSNBCC-HSCC');
        expect(generateAutoAbbreviation('Điều dưỡng cơ bản 1')).toBe('ĐDCB1');
        expect(generateAutoAbbreviation('Điều dưỡng Nội khoa II')).toBe('ĐDNKII');
        expect(generateAutoAbbreviation('Tiếng Anh chuyên ngành B1')).toBe('TACNB1');
        expect(generateAutoAbbreviation('Thực tập chuyên đề HP12')).toBe('TTCĐHP12');
    });

    it('normalizes clause separators (&, -, –, —) and strips brackets/punctuation cleanly', () => {
        expect(generateAutoAbbreviation('Giải phẫu - Sinh lý')).toBe('GP-SL');
        expect(generateAutoAbbreviation('Giải phẫu-Sinh lý')).toBe('GP-SL');
        expect(generateAutoAbbreviation('Giải phẫu – Sinh lý')).toBe('GP-SL');
        expect(generateAutoAbbreviation('Điều dưỡng cơ bản (TH)')).toBe('ĐDCBTH');
        expect(generateAutoAbbreviation('Chăm sóc sức khỏe phụ nữ, bà mẹ & gia đình')).toBe(
            'CSSKPNBM-GĐ',
        );
        expect(generateAutoAbbreviation(' - & Quản lý & - Y tế - ')).toBe('QL-YT');
    });

    it('handles NFD decomposed Vietnamese Unicode safely', () => {
        const nfd = 'Quản lý Hộ sinh & CS sức khỏe SSCĐ'.normalize('NFD');
        expect(generateAutoAbbreviation(nfd)).toBe('QLHS-CSSKSSCĐ');
    });

    it('returns empty string for blank or punctuation-only input', () => {
        expect(generateAutoAbbreviation('')).toBe('');
        expect(generateAutoAbbreviation('   ')).toBe('');
        expect(generateAutoAbbreviation('--- & ()')).toBe('');
    });
});
