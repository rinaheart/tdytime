/**
 * Course Auto-Abbreviation Utilities — TdyTime Settings
 *
 * Generates concise, Vietnamese-aware course abbreviations while preserving:
 * - Pre-existing uppercase acronyms in the source title (e.g., "CS", "SSCĐ", "ĐD", "HSCC", "CNTT")
 * - Numbers, Roman numerals, and alphanumeric codes (e.g., "1", "II", "B1", "HP2")
 * - Clause separators ("&", "-", "–", "—") normalized cleanly to "-"
 * - Graceful handling of ALL-CAPS UMS titles, NFD Vietnamese diacritics, and parentheses/punctuation
 */

const HAS_LETTER_RE = /\p{L}/u;
const HAS_LOWER_RE = /\p{Ll}/u;
const HAS_UPPER_RE = /\p{Lu}/u;
const PURE_DIGITS_RE = /^\d+$/;
const UPPER_ALPHANUMERIC_CODE_RE = /^(?=.*\p{Lu})(?=.*\d)[\p{Lu}\d]+$/u;
const ROMAN_NUMERAL_RE = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)$/;
const VIETNAMESE_VOWEL_RE =
    /[AEIOUYĂÂÊÔƠƯÁÀẢÃẠẮẰẲẴẶẤẦẨẪẬÉÈẺẼẸẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌỐỒỔỖỘỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ]/i;

const CLAUSE_SEPARATOR_RE = /[&\-–—]+/g;
const STRIP_PUNCTUATION_RE = /[^\p{L}\d\s-]/gu;

function isAllUppercaseLetters(token: string): boolean {
    return HAS_UPPER_RE.test(token) && !HAS_LOWER_RE.test(token);
}

function shouldPreserveWholeToken(token: string, isAllCapsTitle: boolean): boolean {
    if (PURE_DIGITS_RE.test(token)) return true;
    if (UPPER_ALPHANUMERIC_CODE_RE.test(token)) return true;

    if (!isAllUppercaseLetters(token)) {
        return false;
    }

    if (!isAllCapsTitle) {
        // Mixed-case title: any all-uppercase token (e.g. "CS", "SSCĐ", "ĐD", "II")
        // was intentionally written in uppercase as an acronym/code -> keep verbatim.
        return true;
    }

    // Entire course title is ALL CAPS (e.g. "HÓA SINH LÂM SÀNG"):
    // keep consonant-only acronyms ("CS", "SSCĐ", "GDQP", "ĐD") and Roman numerals,
    // while taking initials of normal uppercase words ("HÓA", "SINH", "QUẢN", "LÝ").
    return !VIETNAMESE_VOWEL_RE.test(token) || ROMAN_NUMERAL_RE.test(token);
}

const VIETNAMESE_TONE_MARKS_RE = /[\u0300\u0301\u0303\u0309\u0323]/g;

function toCleanInitial(char: string): string {
    return char
        .normalize('NFD')
        .replace(VIETNAMESE_TONE_MARKS_RE, '')
        .normalize('NFC')
        .toLocaleUpperCase('vi-VN');
}

/**
 * Suggest a clean uppercase abbreviation from a Vietnamese or English course title.
 *
 * Examples:
 * - "Quản lý Hộ sinh & CS sức khỏe SSCĐ" -> "QLHS-CSSKSSCĐ"
 * - "Hóa sinh lâm sàng nâng cao" -> "HSLSNC"
 * - "Dược lý lâm sàng ứng dụng" -> "DLLSƯD"
 * - "Giải phẫu - Sinh lý" -> "GP-SL"
 * - "Điều dưỡng cơ bản (TH)" -> "ĐDCBTH"
 */
export function generateAutoAbbreviation(courseName: string): string {
    const normalized = courseName.normalize('NFC').trim();
    if (!normalized) return '';

    const isAllCapsTitle = HAS_LETTER_RE.test(normalized) && !HAS_LOWER_RE.test(normalized);

    // Isolate clause separators (&, -, –, —) as standalone "-" tokens, and strip brackets/punctuation
    const tokenized = normalized
        .replace(CLAUSE_SEPARATOR_RE, ' - ')
        .replace(STRIP_PUNCTUATION_RE, ' ')
        .split(/\s+/)
        .filter(Boolean);

    const parts: string[] = [];

    for (const token of tokenized) {
        if (token === '-') {
            // Avoid leading hyphens or duplicate consecutive hyphens
            if (parts.length > 0 && parts[parts.length - 1] !== '-') {
                parts.push('-');
            }
            continue;
        }

        if (shouldPreserveWholeToken(token, isAllCapsTitle)) {
            parts.push(token);
            continue;
        }

        const firstChar = Array.from(token)[0];
        if (firstChar) {
            parts.push(toCleanInitial(firstChar));
        }
    }

    // Trim any trailing hyphen
    while (parts.length > 0 && parts[parts.length - 1] === '-') {
        parts.pop();
    }

    return parts.join('');
}
