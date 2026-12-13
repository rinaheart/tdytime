/**
 * Automated Design System Runtime Integrity & WCAG 2.2 Contrast Auditor — TdyTime vNext
 *
 * Enforces TdyTime Design System vNext — Minimal Academic Utility:
 * 1. Canonical 9-document Design System structure in `docs/design-system/`.
 * 2. Zero external project branding (`TdyTripZ`) in active code, CSS, docs, or i18n locales.
 * 3. Complete removal of legacy 7-accent-theme architecture (`ThemePicker`, `theme.registry.ts`,
 *    `[data-accent]`, `THEME_PALETTES`, `THEME_IDS`, `accentTheme` UI state).
 * 4. Single Source of Truth Brand (#0A3EC9 Royal Cobalt — Cobalt Contrast v2.0.0) & Light/Dark Neutral Parity:
 *    parses root `DESIGN.md` frontmatter plus `BRAND_PALETTE` and `NEUTRAL_PALETTE` from `src/core/config/constants.ts`
 *    and verifies 100% 1:1 parity with `:root` (Light) and `.dark` (Dark) in `src/styles/tokens.css`,
 *    plus brand alignment in `public/favicon.svg`, `public/manifest.webmanifest`, `WelcomeView.tsx`, and `index.html`.
 * 5. Fail-closed RGB validation & WCAG 2.2 (0.04045 relative luminance threshold) contrast verification:
 *    - Light & Dark primary actions (`--brand-action-bg`, `--brand-action-hover`) vs `--brand-on-action` >= 4.5:1.
 *    - Light & Dark `--brand` emphasis vs `--surface` and `--background` (and Dark `--brand-subtle`) >= 4.5:1.
 *    - Light & Dark `--text-primary`, `--text-secondary`, `--text-muted` vs `--surface` & `--background` >= 4.5:1.
 *    - Light & Dark `--focus` vs `--surface` & `--background` >= 3.0:1 (WCAG 2.2 SC 1.4.11).
 * 6. Zero CSS Variable Self-Reference (`--x: var(--x)`) and `@theme inline` wiring of vNext tokens.
 * 7. Compiled CSS Runtime Selector & Declaration Verification via PostCSS + `@tailwindcss/postcss` on `src/styles/global.css`.
 * 8. Tailwind CSS v4.3.5 Source-Verified 26-Family OKLCH-to-sRGB Palette & Multi-Line Contrast Scanner across `src/`.
 *
 * Usage:
 *   node scripts/check-design-system.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import tailwindcssPostcss from '@tailwindcss/postcss';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export const TAILWIND_VERSION = '4.3.5';
export const BRAND_HEX = '#0A3EC9';

export const TAILWIND_COLOR_FAMILIES = [
    'slate',
    'gray',
    'zinc',
    'neutral',
    'stone',
    'mauve',
    'olive',
    'mist',
    'taupe',
    'red',
    'orange',
    'amber',
    'yellow',
    'lime',
    'green',
    'emerald',
    'teal',
    'cyan',
    'sky',
    'blue',
    'indigo',
    'violet',
    'purple',
    'fuchsia',
    'pink',
    'rose',
];

export const CANONICAL_DOCS = [
    'README.md',
    'DESIGN_DNA.md',
    'DESIGN_TOKENS.md',
    'COMPONENT_GUIDELINES.md',
    'LAYOUT_AND_RESPONSIVE.md',
    'INTERACTION_AND_ACCESSIBILITY.md',
    'SCREEN_SPECIFICATIONS.md',
    'DESIGN_AUDIT_REPORT.md',
    'MIGRATION_GUIDE.md',
];

export const DEPRECATED_SPLIT_DOCS = [
    'DESIGN_PRINCIPLES.md',
    'COLOR_SYSTEM.md',
    'TYPOGRAPHY.md',
    'SPACING_AND_LAYOUT.md',
    'RESPONSIVE_GUIDELINES.md',
    'INTERACTION_AND_MOTION.md',
    'ACCESSIBILITY.md',
    'DO_AND_DONT.md',
];

export const BRAND_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

export const NEUTRAL_TOKEN_MAP = {
    '--background': 'background',
    '--surface': 'surface',
    '--surface-subtle': 'surfaceSubtle',
    '--surface-muted': 'surfaceMuted',
    '--border': 'border',
    '--border-strong': 'borderStrong',
    '--text-primary': 'textPrimary',
    '--text-secondary': 'textSecondary',
    '--text-muted': 'textMuted',
    '--text-disabled': 'textDisabled',
};

/**
 * Convert a Tailwind CSS v4.3.5 `oklch(L% C H)` color string to 8-bit sRGB `[R, G, B]`
 * following the W3C CSS Color 4 OKLCH -> OKLab -> LMS -> Linear sRGB -> sRGB specification.
 */
export function oklchToSrgb(oklchStr) {
    if (typeof oklchStr !== 'string') return null;
    const match = oklchStr.trim().match(/^oklch\(\s*([0-9.]+)%\s+([0-9.]+)\s+(none|[0-9.]+)\s*\)$/);
    if (!match) return null;

    const L = parseFloat(match[1]) / 100;
    const C = parseFloat(match[2]);
    const H = match[3] === 'none' ? 0 : (parseFloat(match[3]) * Math.PI) / 180;
    const a = C * Math.cos(H);
    const b = C * Math.sin(H);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    const toSrgbChannel = (c) => {
        const clamped = Math.max(0, Math.min(1, c));
        const gamma =
            clamped <= 0.0031308
                ? 12.92 * clamped
                : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
        return Math.round(gamma * 255);
    };

    return [toSrgbChannel(rLin), toSrgbChannel(gLin), toSrgbChannel(bLin)];
}

/**
 * Complete Official 26-Family Tailwind CSS v4.3.5 sRGB Palette (11 shades per family: 50..950, 286 tokens total)
 * Source: `node_modules/tailwindcss/theme.css` & `tailwindcss/colors` (locked at v4.3.5 in `package-lock.json`),
 * converted from canonical OKLCH tokens via W3C CSS Color 4 `oklchToSrgb`.
 */
export const TAILWIND_COLOR_RGB = {
    slate: {
        50: [248, 250, 252],
        100: [241, 245, 249],
        200: [226, 232, 240],
        300: [202, 213, 226],
        400: [144, 161, 185],
        500: [98, 116, 142],
        600: [69, 85, 108],
        700: [49, 65, 88],
        800: [29, 41, 61],
        900: [15, 23, 43],
        950: [2, 6, 24],
    },
    gray: {
        50: [249, 250, 251],
        100: [243, 244, 246],
        200: [229, 231, 235],
        300: [209, 213, 220],
        400: [153, 161, 175],
        500: [106, 114, 130],
        600: [74, 85, 101],
        700: [54, 65, 83],
        800: [30, 41, 57],
        900: [16, 24, 40],
        950: [3, 7, 18],
    },
    zinc: {
        50: [250, 250, 250],
        100: [244, 244, 245],
        200: [228, 228, 231],
        300: [212, 212, 216],
        400: [159, 159, 169],
        500: [113, 113, 123],
        600: [82, 82, 92],
        700: [63, 63, 70],
        800: [39, 39, 42],
        900: [24, 24, 27],
        950: [9, 9, 11],
    },
    neutral: {
        50: [250, 250, 250],
        100: [245, 245, 245],
        200: [229, 229, 229],
        300: [212, 212, 212],
        400: [161, 161, 161],
        500: [115, 115, 115],
        600: [82, 82, 82],
        700: [64, 64, 64],
        800: [38, 38, 38],
        900: [23, 23, 23],
        950: [10, 10, 10],
    },
    stone: {
        50: [250, 250, 249],
        100: [245, 245, 244],
        200: [231, 229, 228],
        300: [214, 211, 209],
        400: [166, 160, 155],
        500: [121, 113, 107],
        600: [87, 83, 77],
        700: [68, 64, 59],
        800: [41, 37, 36],
        900: [28, 25, 23],
        950: [12, 10, 9],
    },
    mauve: {
        50: [250, 250, 250],
        100: [243, 241, 243],
        200: [231, 228, 231],
        300: [215, 208, 215],
        400: [168, 158, 169],
        500: [121, 105, 123],
        600: [89, 76, 91],
        700: [70, 57, 71],
        800: [42, 33, 44],
        900: [29, 22, 30],
        950: [12, 9, 12],
    },
    olive: {
        50: [251, 251, 249],
        100: [244, 244, 240],
        200: [232, 232, 227],
        300: [216, 216, 208],
        400: [171, 171, 156],
        500: [124, 124, 103],
        600: [91, 91, 75],
        700: [71, 71, 57],
        800: [43, 43, 34],
        900: [29, 29, 22],
        950: [12, 12, 9],
    },
    mist: {
        50: [249, 251, 251],
        100: [241, 243, 243],
        200: [227, 231, 232],
        300: [208, 214, 216],
        400: [156, 168, 171],
        500: [103, 120, 124],
        600: [75, 88, 91],
        700: [57, 68, 71],
        800: [34, 41, 43],
        900: [22, 27, 29],
        950: [9, 11, 12],
    },
    taupe: {
        50: [251, 250, 249],
        100: [243, 241, 241],
        200: [232, 228, 227],
        300: [216, 210, 208],
        400: [171, 160, 156],
        500: [124, 109, 103],
        600: [91, 79, 75],
        700: [71, 60, 57],
        800: [43, 36, 34],
        900: [29, 24, 22],
        950: [12, 10, 9],
    },
    red: {
        50: [254, 242, 242],
        100: [255, 226, 226],
        200: [255, 201, 201],
        300: [255, 162, 162],
        400: [255, 100, 103],
        500: [251, 44, 54],
        600: [231, 0, 11],
        700: [193, 0, 7],
        800: [159, 7, 18],
        900: [130, 24, 26],
        950: [70, 8, 9],
    },
    orange: {
        50: [255, 247, 237],
        100: [255, 237, 212],
        200: [255, 214, 167],
        300: [255, 184, 106],
        400: [255, 137, 4],
        500: [255, 105, 0],
        600: [245, 73, 0],
        700: [202, 53, 0],
        800: [159, 45, 0],
        900: [126, 42, 12],
        950: [68, 19, 6],
    },
    amber: {
        50: [255, 251, 235],
        100: [254, 243, 198],
        200: [254, 230, 133],
        300: [255, 210, 48],
        400: [255, 185, 0],
        500: [254, 154, 0],
        600: [225, 113, 0],
        700: [187, 77, 0],
        800: [151, 60, 0],
        900: [123, 51, 6],
        950: [70, 25, 1],
    },
    yellow: {
        50: [254, 252, 232],
        100: [254, 249, 194],
        200: [255, 240, 133],
        300: [255, 223, 32],
        400: [253, 199, 0],
        500: [240, 177, 0],
        600: [208, 135, 0],
        700: [166, 95, 0],
        800: [137, 75, 0],
        900: [115, 62, 10],
        950: [67, 32, 4],
    },
    lime: {
        50: [247, 254, 231],
        100: [236, 252, 202],
        200: [216, 249, 153],
        300: [187, 244, 81],
        400: [154, 230, 0],
        500: [124, 207, 0],
        600: [94, 165, 0],
        700: [73, 125, 0],
        800: [60, 99, 0],
        900: [53, 83, 14],
        950: [25, 46, 3],
    },
    green: {
        50: [240, 253, 244],
        100: [220, 252, 231],
        200: [185, 248, 207],
        300: [123, 241, 168],
        400: [5, 223, 114],
        500: [0, 201, 80],
        600: [0, 166, 62],
        700: [0, 130, 54],
        800: [1, 102, 48],
        900: [13, 84, 43],
        950: [3, 46, 21],
    },
    emerald: {
        50: [236, 253, 245],
        100: [208, 250, 229],
        200: [164, 244, 207],
        300: [94, 233, 181],
        400: [0, 212, 146],
        500: [0, 188, 125],
        600: [0, 153, 102],
        700: [0, 122, 85],
        800: [0, 96, 69],
        900: [0, 79, 59],
        950: [0, 44, 34],
    },
    teal: {
        50: [240, 253, 250],
        100: [203, 251, 241],
        200: [150, 247, 228],
        300: [70, 236, 213],
        400: [0, 213, 190],
        500: [0, 187, 167],
        600: [0, 150, 137],
        700: [0, 120, 111],
        800: [0, 95, 90],
        900: [11, 79, 74],
        950: [2, 47, 46],
    },
    cyan: {
        50: [236, 254, 255],
        100: [206, 250, 254],
        200: [162, 244, 253],
        300: [83, 234, 253],
        400: [0, 211, 242],
        500: [0, 184, 219],
        600: [0, 146, 184],
        700: [0, 117, 149],
        800: [0, 95, 120],
        900: [16, 78, 100],
        950: [5, 51, 69],
    },
    sky: {
        50: [240, 249, 255],
        100: [223, 242, 254],
        200: [184, 230, 254],
        300: [116, 212, 255],
        400: [0, 188, 255],
        500: [0, 166, 244],
        600: [0, 132, 209],
        700: [0, 105, 168],
        800: [0, 89, 138],
        900: [2, 74, 112],
        950: [5, 47, 74],
    },
    blue: {
        50: [239, 246, 255],
        100: [219, 234, 254],
        200: [190, 219, 255],
        300: [142, 197, 255],
        400: [81, 162, 255],
        500: [43, 127, 255],
        600: [21, 93, 252],
        700: [20, 71, 230],
        800: [25, 60, 184],
        900: [28, 57, 142],
        950: [22, 36, 86],
    },
    indigo: {
        50: [238, 242, 255],
        100: [224, 231, 255],
        200: [198, 210, 255],
        300: [163, 179, 255],
        400: [124, 134, 255],
        500: [97, 95, 255],
        600: [79, 57, 246],
        700: [67, 45, 215],
        800: [55, 42, 172],
        900: [49, 44, 133],
        950: [30, 26, 77],
    },
    violet: {
        50: [245, 243, 255],
        100: [237, 233, 254],
        200: [221, 214, 255],
        300: [196, 180, 255],
        400: [166, 132, 255],
        500: [142, 81, 255],
        600: [127, 34, 254],
        700: [112, 8, 231],
        800: [93, 14, 192],
        900: [77, 23, 154],
        950: [47, 13, 104],
    },
    purple: {
        50: [250, 245, 255],
        100: [243, 232, 255],
        200: [233, 212, 255],
        300: [218, 178, 255],
        400: [194, 122, 255],
        500: [173, 70, 255],
        600: [152, 16, 250],
        700: [130, 0, 219],
        800: [110, 17, 176],
        900: [89, 22, 139],
        950: [60, 3, 102],
    },
    fuchsia: {
        50: [253, 244, 255],
        100: [250, 232, 255],
        200: [246, 207, 255],
        300: [244, 168, 255],
        400: [237, 106, 255],
        500: [225, 42, 251],
        600: [200, 0, 222],
        700: [168, 0, 183],
        800: [138, 1, 148],
        900: [114, 19, 120],
        950: [75, 0, 79],
    },
    pink: {
        50: [253, 242, 248],
        100: [252, 231, 243],
        200: [252, 206, 232],
        300: [253, 165, 213],
        400: [251, 100, 182],
        500: [246, 51, 154],
        600: [230, 0, 118],
        700: [198, 0, 92],
        800: [163, 0, 76],
        900: [134, 16, 67],
        950: [81, 4, 36],
    },
    rose: {
        50: [255, 241, 242],
        100: [255, 228, 230],
        200: [255, 204, 211],
        300: [255, 161, 173],
        400: [255, 99, 126],
        500: [255, 32, 86],
        600: [236, 0, 63],
        700: [199, 0, 54],
        800: [165, 0, 54],
        900: [139, 8, 54],
        950: [77, 2, 24],
    },
};

/** Adjacent surface colors in sRGB for WCAG 2.2 Contrast Calculations */
export const LIGHT_SURFACE_WHITE = [255, 255, 255]; // #FFFFFF (vNext Light --surface)
export const LIGHT_SURFACE_BG = [248, 250, 252]; // #F8FAFC (vNext Light --background)
export const DARK_SURFACE_CARD = [17, 28, 46]; // #111C2E (vNext Dark --surface)
export const DARK_SURFACE_BG = [11, 18, 32]; // #0B1220 (vNext Dark --background)
export const LIGHT_SURFACE_SLATE_50 = TAILWIND_COLOR_RGB.slate[50];
export const DARK_SURFACE_SLATE_900 = TAILWIND_COLOR_RGB.slate[900];
export const DARK_SURFACE_SLATE_950 = TAILWIND_COLOR_RGB.slate[950];

/**
 * Verify that `TAILWIND_COLOR_RGB` matches the locked Tailwind CSS version (`4.3.5`) in
 * `package-lock.json`, `node_modules/tailwindcss/package.json`, and `node_modules/tailwindcss/theme.css`.
 */
export function verifyTailwindPaletteParity(errors = []) {
    const lockPath = path.join(rootDir, 'package-lock.json');
    const twPkgPath = path.join(rootDir, 'node_modules/tailwindcss/package.json');
    const twThemeCssPath = path.join(rootDir, 'node_modules/tailwindcss/theme.css');

    if (!fs.existsSync(lockPath) || !fs.existsSync(twPkgPath) || !fs.existsSync(twThemeCssPath)) {
        errors.push('Missing package-lock.json or node_modules/tailwindcss files required for Tailwind v4.3.5 palette verification.');
        return errors;
    }

    const lockJson = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    const lockedTwVersion = lockJson.packages?.['node_modules/tailwindcss']?.version;
    const installedTwVersion = JSON.parse(fs.readFileSync(twPkgPath, 'utf8')).version;

    if (lockedTwVersion !== TAILWIND_VERSION) {
        errors.push(
            `Tailwind CSS version mismatch in package-lock.json: expected "${TAILWIND_VERSION}", found "${lockedTwVersion}".`
        );
    }
    if (installedTwVersion !== TAILWIND_VERSION) {
        errors.push(
            `Tailwind CSS version mismatch in node_modules/tailwindcss/package.json: expected "${TAILWIND_VERSION}", found "${installedTwVersion}".`
        );
    }

    const themeCss = fs.readFileSync(twThemeCssPath, 'utf8');
    const colorVarRegex = /--color-([a-z]+)-(\d{2,3}):\s*(oklch\([^)]+\));/g;
    const discoveredThemeFamilies = new Set();
    const themeOklchMap = {};

    let m;
    while ((m = colorVarRegex.exec(themeCss)) !== null) {
        const [, family, shade, oklchStr] = m;
        discoveredThemeFamilies.add(family);
        if (!themeOklchMap[family]) themeOklchMap[family] = {};
        themeOklchMap[family][shade] = oklchStr;
    }

    const actualFamilies = Object.keys(TAILWIND_COLOR_RGB);
    if (
        actualFamilies.length !== TAILWIND_COLOR_FAMILIES.length ||
        discoveredThemeFamilies.size !== TAILWIND_COLOR_FAMILIES.length
    ) {
        errors.push(
            `Tailwind color family count mismatch: TAILWIND_COLOR_RGB has ${actualFamilies.length}, tailwindcss/theme.css has ${discoveredThemeFamilies.size}, expected ${TAILWIND_COLOR_FAMILIES.length}.`
        );
    }

    for (const family of TAILWIND_COLOR_FAMILIES) {
        const rgbShades = TAILWIND_COLOR_RGB[family];
        const oklchShades = themeOklchMap[family];
        if (!rgbShades || !oklchShades) {
            errors.push(`Missing Tailwind v4.3.5 color family "${family}" in TAILWIND_COLOR_RGB or theme.css.`);
            continue;
        }
        for (const shade of BRAND_SHADES) {
            const actualRgb = rgbShades[shade];
            const oklchStr = oklchShades[shade];
            if (!actualRgb || !oklchStr) {
                errors.push(`Missing shade "${family}-${shade}" in TAILWIND_COLOR_RGB or tailwindcss/theme.css.`);
                continue;
            }
            const expectedRgb = oklchToSrgb(oklchStr);
            if (
                !expectedRgb ||
                actualRgb[0] !== expectedRgb[0] ||
                actualRgb[1] !== expectedRgb[1] ||
                actualRgb[2] !== expectedRgb[2]
            ) {
                errors.push(
                    `Tailwind v4.3.5 OKLCH->sRGB mismatch for "${family}-${shade}" (${oklchStr}): TAILWIND_COLOR_RGB has [${actualRgb?.join(', ')}], expected [${expectedRgb?.join(', ')}].`
                );
            }
        }
    }

    return errors;
}

/**
 * Canonical Manifest of all approved Fixed-Color Semantic Exceptions across `src/`.
 * Enforce two-way parity via semantic identity (`file`, `kind`, `token`, `pairedWith`, optional `contextSnippet`).
 */
export const SEMANTIC_COLOR_EXCEPTIONS = [
    // 1. PWAUpdateHandler.tsx (5 entries)
    {
        id: 'pwa-install-banner-bg',
        file: 'src/app/PWAUpdateHandler.tsx',
        line: 503,
        kind: 'text-contrast',
        token: 'bg-slate-800',
        pairedWith: 'text-white',
        contextSnippet: 'min-w-[280px]',
        minContrast: 4.5,
        purpose: 'High-contrast dark surface for PWA install prompt toast in Light Mode',
    },
    {
        id: 'pwa-status-toast-bg',
        file: 'src/app/PWAUpdateHandler.tsx',
        line: 534,
        kind: 'text-contrast',
        token: 'bg-slate-800',
        pairedWith: 'text-white',
        contextSnippet: 'px-4 py-3',
        minContrast: 4.5,
        purpose: 'High-contrast dark surface for PWA update check status toast in Light Mode',
    },
    {
        id: 'pwa-status-offline-pill',
        file: 'src/app/PWAUpdateHandler.tsx',
        line: 535,
        kind: 'text-contrast',
        token: 'bg-amber-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Offline warning icon pill inside PWA update toast',
    },
    {
        id: 'pwa-status-error-pill',
        file: 'src/app/PWAUpdateHandler.tsx',
        line: 535,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Error status icon pill inside PWA update toast',
    },
    {
        id: 'pwa-status-success-pill',
        file: 'src/app/PWAUpdateHandler.tsx',
        line: 535,
        kind: 'text-contrast',
        token: 'bg-green-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Up-to-date success icon pill inside PWA update toast',
    },
    // 2. FilterBar.tsx (1 entry)
    {
        id: 'filterbar-clear-focus',
        file: 'src/ui/composites/FilterBar.tsx',
        line: 79,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Destructive clear-filters button keyboard focus ring',
    },
    // 4. ConfirmModal.tsx (3 entries)
    {
        id: 'confirm-modal-danger-bg',
        file: 'src/ui/primitives/ConfirmModal.tsx',
        line: 139,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Destructive confirmation dialog primary action button',
    },
    {
        id: 'confirm-modal-danger-hover',
        file: 'src/ui/primitives/ConfirmModal.tsx',
        line: 139,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Destructive confirmation dialog primary action button hover state',
    },
    {
        id: 'confirm-modal-danger-focus',
        file: 'src/ui/primitives/ConfirmModal.tsx',
        line: 139,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Destructive confirmation dialog primary action button focus ring',
    },
    // 5. Toast.tsx (2 entries)
    {
        id: 'toast-light-bg',
        file: 'src/ui/primitives/Toast.tsx',
        line: 34,
        kind: 'text-contrast',
        token: 'bg-slate-900',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Floating notification toast surface in Light Mode',
    },
    {
        id: 'toast-dark-bg',
        file: 'src/ui/primitives/Toast.tsx',
        line: 34,
        kind: 'text-contrast',
        token: 'dark:bg-slate-800',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Floating notification toast surface in Dark Mode',
    },
    // 6. ExamView.tsx (3 entries)
    {
        id: 'exam-delete-confirm-bg',
        file: 'src/views/exam/ExamView.tsx',
        line: 525,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Exam row 2-step delete confirmation active button background',
    },
    {
        id: 'exam-delete-confirm-hover',
        file: 'src/views/exam/ExamView.tsx',
        line: 525,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Exam row 2-step delete confirmation active button hover background',
    },
    {
        id: 'exam-delete-focus',
        file: 'src/views/exam/ExamView.tsx',
        line: 525,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Exam row delete button focus ring',
    },
    // 7. SemesterView.tsx (1 entry)
    {
        id: 'semester-toast-bg',
        file: 'src/views/semester/SemesterView.tsx',
        line: 291,
        kind: 'text-contrast',
        token: 'bg-slate-800',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Semester feedback floating toast surface in Light Mode',
    },
    // 8. BackupRestoreCard.tsx (3 entries)
    {
        id: 'backup-restore-confirm-bg',
        file: 'src/views/settings/BackupRestoreCard.tsx',
        line: 274,
        kind: 'text-contrast',
        token: 'bg-amber-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Warning confirmation button for atomic data restore overwrite',
    },
    {
        id: 'backup-restore-confirm-hover',
        file: 'src/views/settings/BackupRestoreCard.tsx',
        line: 274,
        kind: 'text-contrast',
        token: 'hover:bg-amber-800',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Warning confirmation button hover state for atomic data restore overwrite',
    },
    {
        id: 'backup-restore-confirm-focus',
        file: 'src/views/settings/BackupRestoreCard.tsx',
        line: 274,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-amber-700',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Warning confirmation button focus ring for atomic data restore overwrite',
    },
    // 9. CourseTypeCard.tsx (1 entry)
    {
        id: 'course-type-th-selected-bg',
        file: 'src/views/settings/CourseTypeCard.tsx',
        line: 159,
        kind: 'text-contrast',
        token: 'bg-slate-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Practice (TH) radio button selected state indicator',
    },
    // 10. DangerZoneCard.tsx (3 entries)
    {
        id: 'danger-zone-reset-bg',
        file: 'src/views/settings/DangerZoneCard.tsx',
        line: 46,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Danger Zone 2-step full app reset confirmation button background',
    },
    {
        id: 'danger-zone-reset-hover',
        file: 'src/views/settings/DangerZoneCard.tsx',
        line: 46,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Danger Zone 2-step full app reset confirmation button hover state',
    },
    {
        id: 'danger-zone-reset-focus',
        file: 'src/views/settings/DangerZoneCard.tsx',
        line: 46,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Danger Zone 2-step full app reset confirmation button focus ring',
    },
    // 11. SettingsView.tsx (2 entries)
    {
        id: 'settings-clear-cache-confirm-bg',
        file: 'src/views/settings/SettingsView.tsx',
        line: 327,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: '2-step PWA Clear Cache confirmation active state background',
    },
    {
        id: 'settings-clear-cache-confirm-hover',
        file: 'src/views/settings/SettingsView.tsx',
        line: 327,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: '2-step PWA Clear Cache confirmation active state hover background',
    },
    // 12. WelcomeView.tsx (3 entries)
    {
        id: 'welcome-history-delete-bg',
        file: 'src/views/welcome/WelcomeView.tsx',
        line: 101,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Recent timetable history 2-step delete confirmation button background',
    },
    {
        id: 'welcome-history-delete-hover',
        file: 'src/views/welcome/WelcomeView.tsx',
        line: 101,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Recent timetable history 2-step delete confirmation button hover state',
    },
    {
        id: 'welcome-history-delete-focus',
        file: 'src/views/welcome/WelcomeView.tsx',
        line: 101,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Recent timetable history 2-step delete confirmation button focus ring',
    },
];

/**
 * Parse a 3-channel "R G B" string (e.g. "10 62 201"). Returns null if malformed or out of [0, 255].
 */
export function parseRgbChannels(rgbStr) {
    if (typeof rgbStr !== 'string') return null;
    const trimmed = rgbStr.trim();
    if (!/^\d+\s+\d+\s+\d+$/.test(trimmed)) return null;
    const parts = trimmed.split(/\s+/).map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        return null;
    }
    return parts;
}

/**
 * Alpha-blend a foreground RGB color over an opaque surface RGB color with alpha in [0, 1].
 */
export function blendRgbOverSurface(fgRgb, surfaceRgb, alpha = 1) {
    const a = Math.max(0, Math.min(1, alpha));
    return [
        Math.round(a * fgRgb[0] + (1 - a) * surfaceRgb[0]),
        Math.round(a * fgRgb[1] + (1 - a) * surfaceRgb[1]),
        Math.round(a * fgRgb[2] + (1 - a) * surfaceRgb[2]),
    ];
}

/**
 * Compute W3C WCAG 2.2 relative luminance using the canonical 0.04045 sRGB threshold.
 */
export function getRelativeLuminance([r, g, b]) {
    const toLinear = (c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const [R, G, B] = [toLinear(r), toLinear(g), toLinear(b)];
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function getContrastRatio(rgbA, rgbB) {
    const lumA = getRelativeLuminance(rgbA);
    const lumB = getRelativeLuminance(rgbB);
    const brightest = Math.max(lumA, lumB);
    const darkest = Math.min(lumA, lumB);
    return (brightest + 0.05) / (darkest + 0.05);
}

/**
 * Extract multi-line className="..." / className={...} contexts and order-independent { bg, text } object literals
 * from a TypeScript / TSX source string so multi-line background/text/focus pairs are never missed.
 */
export function extractClassContexts(source) {
    const contexts = [];

    // 1. JSX className="..." or className={...} (handles multi-line expressions and nested braces)
    const classAttrRegex = /className\s*=\s*/g;
    let m;
    while ((m = classAttrRegex.exec(source)) !== null) {
        const startIdx = m.index;
        const lineNum = source.slice(0, startIdx).split('\n').length;
        let i = classAttrRegex.lastIndex;
        while (i < source.length && /\s/.test(source[i])) i++;
        const ch = source[i];
        if (ch === '"' || ch === "'") {
            let j = i + 1;
            while (j < source.length && source[j] !== ch) {
                if (source[j] === '\\') j++;
                j++;
            }
            const rawStr = source.slice(i + 1, j);
            contexts.push({ line: lineNum, branches: [rawStr], raw: rawStr });
        } else if (ch === '{') {
            let depth = 1;
            let j = i + 1;
            while (j < source.length && depth > 0) {
                if (source[j] === '{') depth++;
                else if (source[j] === '}') depth--;
                j++;
            }
            const expr = source.slice(i + 1, j - 1);
            const branches = extractExpressionBranches(expr);
            contexts.push({ line: lineNum, branches, raw: expr });
        }
    }

    // 2. Multi-line or single-line object literals containing both bg: '...' and text: '...' in ANY property order
    const objBlockRegex = /\{[^{}]+\}/g;
    const hasBgPropRegex = /\bbg\s*:\s*['"][^'"]+['"]/;
    const hasTextPropRegex = /\btext\s*:\s*['"][^'"]+['"]/;
    while ((m = objBlockRegex.exec(source)) !== null) {
        const block = m[0];
        if (hasBgPropRegex.test(block) && hasTextPropRegex.test(block)) {
            const lineNum = source.slice(0, m.index).split('\n').length;
            contexts.push({ line: lineNum, branches: [block], raw: block });
        }
    }

    return contexts;
}

function extractExpressionBranches(expr) {
    const literals = [];
    const strRegex = /(['"])((?:\\.|(?!\1)[\s\S])*)\1/g;
    let m;
    while ((m = strRegex.exec(expr)) !== null) {
        literals.push(m[2]);
    }

    let baseStatic = '';
    if (expr.includes('`')) {
        let inTick = false;
        let interpDepth = 0;
        for (let k = 0; k < expr.length; k++) {
            if (expr[k] === '`' && interpDepth === 0) {
                inTick = !inTick;
            } else if (inTick && expr[k] === '$' && expr[k + 1] === '{') {
                interpDepth = 1;
                k++;
            } else if (interpDepth > 0) {
                if (expr[k] === '{') interpDepth++;
                else if (expr[k] === '}') interpDepth--;
            } else if (inTick) {
                baseStatic += expr[k];
            }
        }
    }

    if (literals.length === 0) {
        return [baseStatic || expr];
    }
    return [baseStatic, ...literals.map((lit) => `${baseStatic} ${lit}`)];
}

/**
 * Semantic token prefixes that are audited by dedicated token/brand rules rather than the Tailwind 26-family table.
 */
const IGNORED_COLOR_FAMILIES = new Set(['accent', 'brand', 'opacity']);

/**
 * Scan a single file's source text for WCAG 2.2 Text Contrast (>= 4.5:1),
 * Non-Text Focus Contrast (>= 3.0:1), and Semantic Exception Manifest compliance.
 *
 * Returns `{ errors: string[], discoveredExceptions: Array<{ file, line, kind, token, pairedWith, ratio, context }> }`
 */
export function scanFileContentForContrast(sourceText, relFilePath = 'fixture.tsx') {
    const fileErrors = [];
    const discoveredExceptions = [];
    const contexts = extractClassContexts(sourceText);

    // Fail-closed regexes matching ANY alphabetic color family name + numeric shade + optional /opacity
    const bgTokenRegex = /(?:(hover|dark):)?\bbg-([a-z]+)-(\d{2,3})(?:\/(\d{1,3}))?\b/g;
    const focusRingTokenRegex = /(?:(dark):)?\b(focus|focus-visible):ring-([a-z]+)-(\d{2,3})(?:\/(\d{1,3}))?\b/g;

    for (const ctx of contexts) {
        const checkedBgTokensInCtx = new Set();
        const checkedRingTokensInCtx = new Set();

        for (const branch of ctx.branches) {
            const hasLightTextWhite = /(?<!dark:)\btext-white\b/.test(branch);
            const hasDarkTextWhite = /\bdark:text-white\b/.test(branch);
            const hasDarkNonWhiteTextOverride = /\bdark:text-(?!white\b)[a-z]+-\d{2,3}\b/.test(branch);

            // 1. Guard against low-contrast brand shades or legacy raw accent backgrounds paired with text-white
            if (/bg-(?:accent-(?:400|500|600)|brand-(?:50|100|200|300|400))(?:\/\d{1,3})?\b/.test(branch) && (hasLightTextWhite || hasDarkTextWhite)) {
                fileErrors.push(
                    `[Text Contrast] ${relFilePath}:${ctx.line} pairs low-contrast brand/accent shade directly with text-white. Use bg-brand-action and text-brand-on-action.`
                );
            }

            // 2. Check fixed Tailwind background utilities paired with white text
            if (hasLightTextWhite || hasDarkTextWhite) {
                let bgMatch;
                bgTokenRegex.lastIndex = 0;
                while ((bgMatch = bgTokenRegex.exec(branch)) !== null) {
                    const [fullBgToken, statePrefix, colorFamily, shadeStr, alphaStr] = bgMatch;
                    if (IGNORED_COLOR_FAMILIES.has(colorFamily)) continue;

                    if (statePrefix === 'dark') {
                        const darkTextIsWhite = hasDarkTextWhite || (hasLightTextWhite && !hasDarkNonWhiteTextOverride);
                        if (!darkTextIsWhite) continue;
                    } else {
                        if (!hasLightTextWhite) continue;
                    }

                    if (checkedBgTokensInCtx.has(fullBgToken)) continue;
                    checkedBgTokensInCtx.add(fullBgToken);

                    const familyTable = TAILWIND_COLOR_RGB[colorFamily];
                    const baseRgb = familyTable?.[shadeStr];
                    if (!familyTable || !baseRgb) {
                        fileErrors.push(
                            `[Fail-Closed Color Lookup] ${relFilePath}:${ctx.line} uses unknown or unverified Tailwind background color "${fullBgToken}".`
                        );
                        continue;
                    }

                    const alpha = alphaStr !== undefined ? Number(alphaStr) / 100 : 1;
                    if (Number.isNaN(alpha) || alpha < 0 || alpha > 1) {
                        fileErrors.push(
                            `[Fail-Closed Opacity] ${relFilePath}:${ctx.line} has invalid opacity modifier in "${fullBgToken}".`
                        );
                        continue;
                    }

                    const targetSurfaces =
                        statePrefix === 'dark'
                            ? [DARK_SURFACE_SLATE_900, DARK_SURFACE_SLATE_950]
                            : [LIGHT_SURFACE_WHITE, LIGHT_SURFACE_SLATE_50];

                    const worstRatio = Math.min(
                        ...targetSurfaces.map((surf) =>
                            getContrastRatio(blendRgbOverSurface(baseRgb, surf, alpha), LIGHT_SURFACE_WHITE)
                        )
                    );

                    if (worstRatio < 4.5) {
                        fileErrors.push(
                            `[Text Contrast Failure] ${relFilePath}:${ctx.line} pairs "${fullBgToken}" with text-white (${worstRatio.toFixed(2)}:1 < 4.5:1 WCAG 2.2 SC 1.4.3).`
                        );
                    } else {
                        discoveredExceptions.push({
                            file: relFilePath,
                            line: ctx.line,
                            kind: 'text-contrast',
                            token: fullBgToken,
                            pairedWith: 'text-white',
                            ratio: worstRatio,
                            context: ctx.raw,
                        });
                    }
                }
            }

            // 3. Guard against raw accent/brand focus rings (must use semantic focus-visible:ring-focus)
            if (/(?:dark:)?(?:focus|focus-visible):ring-(?:accent|brand)-\d{2,3}(?:\/\d{1,3})?\b/.test(branch)) {
                fileErrors.push(
                    `[Non-Text Focus Contrast] ${relFilePath}:${ctx.line} uses raw focus ring brand/accent shade. Use semantic focus-visible:ring-focus.`
                );
            }

            // 4. Collect all fixed focus rings in this branch (both light/unprefixed and dark: prefixed)
            const branchRings = [];
            let ringMatch;
            focusRingTokenRegex.lastIndex = 0;
            while ((ringMatch = focusRingTokenRegex.exec(branch)) !== null) {
                const [fullRingToken, darkPrefix, focusType, colorFamily, shadeStr, alphaStr] = ringMatch;
                if (IGNORED_COLOR_FAMILIES.has(colorFamily)) continue;
                branchRings.push({
                    fullRingToken,
                    isDark: darkPrefix === 'dark',
                    focusType,
                    colorFamily,
                    shadeStr,
                    alphaStr,
                });
            }

            const hasExplicitDarkFocusOverride =
                branchRings.some((r) => r.isDark) ||
                /\bdark:(?:focus|focus-visible):ring-(?:focus|accent-focus)\b/.test(branch);

            for (const ring of branchRings) {
                if (checkedRingTokensInCtx.has(ring.fullRingToken)) continue;
                checkedRingTokensInCtx.add(ring.fullRingToken);

                const familyTable = TAILWIND_COLOR_RGB[ring.colorFamily];
                const baseRgb = familyTable?.[ring.shadeStr];
                if (!familyTable || !baseRgb) {
                    fileErrors.push(
                        `[Fail-Closed Color Lookup] ${relFilePath}:${ctx.line} uses unknown or unverified Tailwind focus ring color "${ring.fullRingToken}".`
                    );
                    continue;
                }

                const alpha = ring.alphaStr !== undefined ? Number(ring.alphaStr) / 100 : 1;
                if (Number.isNaN(alpha) || alpha < 0 || alpha > 1) {
                    fileErrors.push(
                        `[Fail-Closed Opacity] ${relFilePath}:${ctx.line} has invalid opacity modifier in "${ring.fullRingToken}".`
                    );
                    continue;
                }

                let failed = false;
                let minMeasuredRatio = Infinity;

                if (!ring.isDark) {
                    const ratioWhite = getContrastRatio(
                        blendRgbOverSurface(baseRgb, LIGHT_SURFACE_WHITE, alpha),
                        LIGHT_SURFACE_WHITE
                    );
                    const ratioSlate50 = getContrastRatio(
                        blendRgbOverSurface(baseRgb, LIGHT_SURFACE_SLATE_50, alpha),
                        LIGHT_SURFACE_SLATE_50
                    );
                    minMeasuredRatio = Math.min(minMeasuredRatio, ratioWhite, ratioSlate50);
                    if (ratioWhite < 3.0 || ratioSlate50 < 3.0) {
                        failed = true;
                        fileErrors.push(
                            `[Non-Text Focus Contrast Failure] ${relFilePath}:${ctx.line} "${ring.fullRingToken}" fails Light Mode 3.0:1 threshold (vs white=${ratioWhite.toFixed(2)}:1, vs slate-50=${ratioSlate50.toFixed(2)}:1).`
                        );
                    }

                    if (!hasExplicitDarkFocusOverride) {
                        const ratioSlate900 = getContrastRatio(
                            blendRgbOverSurface(baseRgb, DARK_SURFACE_SLATE_900, alpha),
                            DARK_SURFACE_SLATE_900
                        );
                        const ratioSlate950 = getContrastRatio(
                            blendRgbOverSurface(baseRgb, DARK_SURFACE_SLATE_950, alpha),
                            DARK_SURFACE_SLATE_950
                        );
                        minMeasuredRatio = Math.min(minMeasuredRatio, ratioSlate900, ratioSlate950);
                        if (ratioSlate900 < 3.0 || ratioSlate950 < 3.0) {
                            failed = true;
                            fileErrors.push(
                                `[Non-Text Focus Contrast Failure] ${relFilePath}:${ctx.line} "${ring.fullRingToken}" (active in Dark Mode without dark: override) fails Dark Mode 3.0:1 threshold (vs slate-900=${ratioSlate900.toFixed(2)}:1, vs slate-950=${ratioSlate950.toFixed(2)}:1).`
                            );
                        }
                    }
                } else {
                    const ratioSlate900 = getContrastRatio(
                        blendRgbOverSurface(baseRgb, DARK_SURFACE_SLATE_900, alpha),
                        DARK_SURFACE_SLATE_900
                    );
                    const ratioSlate950 = getContrastRatio(
                        blendRgbOverSurface(baseRgb, DARK_SURFACE_SLATE_950, alpha),
                        DARK_SURFACE_SLATE_950
                    );
                    minMeasuredRatio = Math.min(minMeasuredRatio, ratioSlate900, ratioSlate950);
                    if (ratioSlate900 < 3.0 || ratioSlate950 < 3.0) {
                        failed = true;
                        fileErrors.push(
                            `[Non-Text Focus Contrast Failure] ${relFilePath}:${ctx.line} "${ring.fullRingToken}" fails Dark Mode 3.0:1 threshold (vs slate-900=${ratioSlate900.toFixed(2)}:1, vs slate-950=${ratioSlate950.toFixed(2)}:1).`
                        );
                    }
                }

                if (!failed) {
                    discoveredExceptions.push({
                        file: relFilePath,
                        line: ctx.line,
                        kind: 'focus-contrast',
                        token: ring.fullRingToken,
                        pairedWith: ring.isDark ? 'dark-surfaces' : 'light+dark-surfaces',
                        ratio: minMeasuredRatio,
                        context: ctx.raw,
                    });
                }
            }
        }
    }

    return { errors: fileErrors, discoveredExceptions };
}

/**
 * Reconcile discovered semantic fixed-color exceptions against the canonical manifest (two-way parity).
 */
export function verifySemanticExceptionsManifest(
    discoveredExceptions,
    manifest = SEMANTIC_COLOR_EXCEPTIONS
) {
    const manifestErrors = [];
    const matchedManifestIds = new Set();

    for (const item of discoveredExceptions) {
        const match = manifest.find(
            (m) =>
                !matchedManifestIds.has(m.id) &&
                m.file === item.file &&
                m.kind === item.kind &&
                m.token === item.token &&
                (!m.pairedWith || !item.pairedWith || m.pairedWith === item.pairedWith) &&
                (!m.contextSnippet || !item.context || item.context.includes(m.contextSnippet))
        );
        if (!match) {
            manifestErrors.push(
                `[Unregistered Semantic Exception] ${item.file}:${item.line} uses fixed color "${item.token}" (${item.kind}, ${item.ratio.toFixed(2)}:1) which is not registered in SEMANTIC_COLOR_EXCEPTIONS.`
            );
        } else {
            matchedManifestIds.add(match.id);
            if (item.ratio < match.minContrast) {
                manifestErrors.push(
                    `[Semantic Exception Threshold Failure] ${match.id} (${item.file}:${item.line} "${item.token}") achieved ${item.ratio.toFixed(2)}:1 < required ${match.minContrast}:1.`
                );
            }
        }
    }

    for (const entry of manifest) {
        if (!matchedManifestIds.has(entry.id)) {
            manifestErrors.push(
                `[Stale Semantic Exception Manifest Entry] "${entry.id}" (${entry.file}:${entry.line} "${entry.token}") was not found in source scan.`
            );
        }
    }

    return manifestErrors;
}

function parseObjectStringEntries(blockText) {
    const entries = {};
    const propRegex = /['"]?([a-zA-Z0-9]+)['"]?\s*:\s*['"]([^'"]+)['"]/g;
    let propMatch;
    while ((propMatch = propRegex.exec(blockText)) !== null) {
        entries[propMatch[1]] = propMatch[2].trim();
    }
    return entries;
}

function parseBrandPaletteFromConstants(constantsSource, errors) {
    const match = constantsSource.match(/export\s+const\s+BRAND_PALETTE[^=]*=\s*\{([^}]*)\}/m);
    if (!match) {
        errors.push('src/core/config/constants.ts is missing BRAND_PALETTE definition.');
        return {};
    }
    return parseObjectStringEntries(match[1]);
}

function parseNeutralPaletteFromConstants(constantsSource, errors) {
    const neutralMatch = constantsSource.match(/export\s+const\s+NEUTRAL_PALETTE[^=]*=\s*\{([\s\S]*?)\n\};/m);
    if (!neutralMatch) {
        errors.push('src/core/config/constants.ts is missing NEUTRAL_PALETTE definition.');
        return { light: {}, dark: {} };
    }
    const body = neutralMatch[1];
    const lightMatch = body.match(/light\s*:\s*\{([^}]*)\}/m);
    const darkMatch = body.match(/dark\s*:\s*\{([^}]*)\}/m);
    if (!lightMatch) errors.push('src/core/config/constants.ts NEUTRAL_PALETTE is missing light block.');
    if (!darkMatch) errors.push('src/core/config/constants.ts NEUTRAL_PALETTE is missing dark block.');
    return {
        light: lightMatch ? parseObjectStringEntries(lightMatch[1]) : {},
        dark: darkMatch ? parseObjectStringEntries(darkMatch[1]) : {},
    };
}

function extractCssBlock(css, selector) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped}\\s*\\{([^}]*)\\}`, 'm');
    const match = css.match(regex);
    return match ? match[1] : null;
}

function parseCssVars(blockText) {
    const vars = {};
    const regex = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
    let match;
    while ((match = regex.exec(blockText)) !== null) {
        vars[match[1].trim()] = match[2].trim();
    }
    return vars;
}

function hexToRgbChannels(hexStr) {
    if (typeof hexStr !== 'string') return null;
    const match = hexStr.trim().match(/^#([0-9a-fA-F]{6})$/);
    if (!match) return null;
    const n = parseInt(match[1], 16);
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

function parseDesignMdColors(designMdContent, errors) {
    const fmMatch = designMdContent.match(/^---\s*\n([\s\S]*?)\n---/);
    if (!fmMatch) {
        errors.push('Root DESIGN.md is missing YAML frontmatter required for Single Source of Truth token parity.');
        return {};
    }
    const colorsMatch = fmMatch[1].match(/^colors:[ \t]*\r?\n((?:[ \t]+[a-zA-Z0-9-]+:[ \t]*['"]?#[0-9a-fA-F]{6}['"]?[ \t]*(?:\r?\n|$))+)/m);
    if (!colorsMatch) {
        errors.push('Root DESIGN.md frontmatter is missing a valid colors: map.');
        return {};
    }
    const colors = {};
    const lineRegex = /^[ \t]+([a-zA-Z0-9-]+):[ \t]*['"]?(#[0-9a-fA-F]{6})['"]?/gm;
    let m;
    while ((m = lineRegex.exec(colorsMatch[1])) !== null) {
        colors[m[1]] = m[2].toUpperCase();
    }
    return colors;
}

function resolveCssRgb(tokenName, varMap, depth = 0) {
    if (depth > 5) return null;
    const raw = varMap[tokenName];
    if (!raw) return null;
    const direct = parseRgbChannels(raw);
    if (direct) return direct;
    const varRef = raw.match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/);
    if (varRef) {
        return resolveCssRgb(varRef[1], varMap, depth + 1);
    }
    return null;
}

function detectSelfReferencingCssVars(cssText, fileName, errors) {
    const regex = /(--[a-zA-Z0-9-]+)\s*:\s*var\(\s*(--[a-zA-Z0-9-]+)\s*\)/g;
    let match;
    while ((match = regex.exec(cssText)) !== null) {
        if (match[1] === match[2]) {
            errors.push(
                `Self-referencing CSS variable detected in ${fileName}: "${match[1]}: var(${match[2]})" creates a dependency cycle.`
            );
        }
    }
}

export async function runDesignSystemAudit() {
    const errors = [];
    const allDiscoveredExceptions = [];

    // 0. Verify Tailwind CSS v4.3.5 version lock and 26-family OKLCH->sRGB palette parity
    verifyTailwindPaletteParity(errors);

    function readFileSafe(relPath) {
        const full = path.join(rootDir, relPath);
        if (!fs.existsSync(full)) {
            errors.push(`Missing required file: ${relPath}`);
            return null;
        }
        return fs.readFileSync(full, 'utf8');
    }

    // 1. Verify Canonical 9-Document Design System Suite & absence of deprecated split docs
    for (const docName of CANONICAL_DOCS) {
        readFileSafe(path.join('docs/design-system', docName));
    }
    for (const oldDoc of DEPRECATED_SPLIT_DOCS) {
        const fullOld = path.join(rootDir, 'docs/design-system', oldDoc);
        if (fs.existsSync(fullOld)) {
            errors.push(`Deprecated split document still exists and should be merged: docs/design-system/${oldDoc}`);
        }
    }

    // 2. Verify zero external "TdyTripZ" branding in active standards, CSS, and user-facing locales
    const brandingCheckFiles = [
        'DESIGN.md',
        'src/styles/tokens.css',
        'src/styles/global.css',
        'src/app/PWAUpdateHandler.tsx',
        'src/i18n/locales/vi.json',
        'src/i18n/locales/en.json',
        ...CANONICAL_DOCS.filter((d) => d !== 'DESIGN_AUDIT_REPORT.md').map((d) => path.join('docs/design-system', d)),
    ];
    for (const relPath of brandingCheckFiles) {
        const content = readFileSafe(relPath);
        if (content && content.includes('TdyTripZ')) {
            errors.push(`Active file "${relPath}" still contains external "TdyTripZ" branding.`);
        }
    }

    // 3. Verify complete removal of legacy 7-accent-theme architecture
    const removedLegacyFiles = [
        'src/core/themes/theme.registry.ts',
        'src/ui/composites/ThemePicker.tsx',
    ];
    for (const relPath of removedLegacyFiles) {
        if (fs.existsSync(path.join(rootDir, relPath))) {
            errors.push(`Legacy 7-accent-theme file must be removed in Design System vNext: ${relPath}`);
        }
    }

    // 4. Verify brand identity assets (#0A3EC9 Royal Cobalt — Cobalt Contrast v2.0.0) & root DESIGN.md SSOT
    const designMd = readFileSafe('DESIGN.md');
    const designMdColors = designMd ? parseDesignMdColors(designMd, errors) : {};
    if (designMd && designMdColors.primary && designMdColors.primary !== BRAND_HEX) {
        errors.push(`Root DESIGN.md colors.primary must be "${BRAND_HEX}", found "${designMdColors.primary}".`);
    }

    const faviconSvg = readFileSafe('public/favicon.svg');
    if (faviconSvg) {
        if (!faviconSvg.toLowerCase().includes(BRAND_HEX.toLowerCase())) {
            errors.push(`public/favicon.svg must use TdyTime Royal Cobalt (${BRAND_HEX}).`);
        }
        if (faviconSvg.toLowerCase().includes('#0358d5') || faviconSvg.toLowerCase().includes('#113377')) {
            errors.push('public/favicon.svg still references retired brand hex (#0358d5 / #113377).');
        }
    }

    const welcomeViewTsx = readFileSafe('src/views/welcome/WelcomeView.tsx');
    if (welcomeViewTsx) {
        if (!welcomeViewTsx.includes(BRAND_HEX)) {
            errors.push(`src/views/welcome/WelcomeView.tsx inline SVG logo must use ${BRAND_HEX}.`);
        }
        if (welcomeViewTsx.includes('#113377')) {
            errors.push('src/views/welcome/WelcomeView.tsx still references retired #113377 stroke.');
        }
    }

    const manifestRaw = readFileSafe('public/manifest.webmanifest');
    if (manifestRaw) {
        try {
            const manifest = JSON.parse(manifestRaw);
            if (manifest.theme_color !== BRAND_HEX) {
                errors.push(`public/manifest.webmanifest theme_color must be "${BRAND_HEX}", found "${manifest.theme_color}".`);
            }
            if (manifest.background_color !== '#F8FAFC') {
                errors.push(`public/manifest.webmanifest background_color must be "#F8FAFC", found "${manifest.background_color}".`);
            }
        } catch {
            errors.push('public/manifest.webmanifest is not valid JSON.');
        }
    }

    const indexHtml = readFileSafe('index.html');
    if (indexHtml) {
        if (!indexHtml.includes(BRAND_HEX)) {
            errors.push(`index.html initial loader must use Royal Cobalt (${BRAND_HEX}).`);
        }
        if (indexHtml.includes('#113377')) {
            errors.push('index.html still references retired #113377 color.');
        }
        if (!indexHtml.includes('JetBrains+Mono')) {
            errors.push('index.html must load JetBrains Mono non-render-blocking alongside Be Vietnam Pro and Montserrat.');
        }
        if (indexHtml.includes('Plus+Jakarta+Sans') || indexHtml.includes('Public+Sans')) {
            errors.push('index.html must not substitute Plus Jakarta Sans or Public Sans for Be Vietnam Pro.');
        }
        if (
            !indexHtml.includes('meta name="theme-color"') ||
            !indexHtml.includes('#FFFFFF') ||
            !indexHtml.includes('#111C2E')
        ) {
            errors.push('index.html must configure Light (#FFFFFF) and Dark (#111C2E) meta[name="theme-color"].');
        }
    }

    // 5. Parse tokens.css, global.css, constants.ts, and ui.store.ts for vNext parity & WCAG 2.2 contrast
    const tokensCss = readFileSafe('src/styles/tokens.css');
    const globalCss = readFileSafe('src/styles/global.css');
    const constantsTs = readFileSafe('src/core/config/constants.ts');
    const uiStoreTs = readFileSafe('src/core/stores/ui.store.ts');

    if (uiStoreTs) {
        if (/\baccentTheme\b|\bsetAccentTheme\b|\bThemePicker\b/.test(uiStoreTs)) {
            errors.push('src/core/stores/ui.store.ts still contains legacy 7-accent-theme state/actions.');
        }
    }

    if (tokensCss && globalCss && constantsTs) {
        detectSelfReferencingCssVars(tokensCss, 'src/styles/tokens.css', errors);
        detectSelfReferencingCssVars(globalCss, 'src/styles/global.css', errors);

        if (tokensCss.includes('[data-accent=')) {
            errors.push('src/styles/tokens.css must not contain legacy [data-accent="..."] theme selectors.');
        }
        if (/\bTHEME_PALETTES\b|\bTHEME_IDS\b|\bexport const THEMES\b/.test(constantsTs)) {
            errors.push('src/core/config/constants.ts still exports legacy 7-accent-theme constants.');
        }
        if (!constantsTs.includes(`BRAND_HEX = '${BRAND_HEX}'`)) {
            errors.push(`src/core/config/constants.ts must export BRAND_HEX = '${BRAND_HEX}'.`);
        }

        const brandPalette = parseBrandPaletteFromConstants(constantsTs, errors);
        const neutralPalette = parseNeutralPaletteFromConstants(constantsTs, errors);

        const rootBlock = extractCssBlock(tokensCss, ':root');
        const darkBlock = extractCssBlock(tokensCss, '.dark');

        if (!rootBlock) {
            errors.push('src/styles/tokens.css is missing :root block.');
        }
        if (!darkBlock) {
            errors.push('src/styles/tokens.css is missing .dark block.');
        }

        if (rootBlock && darkBlock) {
            const rootVars = parseCssVars(rootBlock);
            const darkVars = parseCssVars(darkBlock);
            const mergedDarkVars = { ...rootVars, ...darkVars };

            const requiredRootTokens = [
                '--font-heading',
                '--font-body',
                '--font-num',
                '--tdy-font-mono',
                '--brand',
                '--brand-hover',
                '--brand-subtle',
                '--brand-action-bg',
                '--brand-action-hover',
                '--brand-on-action',
                '--brand-chart',
                '--focus',
                '--status-success',
                '--status-success-bg',
                '--status-success-border',
                '--status-warning',
                '--status-warning-bg',
                '--status-warning-border',
                '--status-danger',
                '--status-danger-bg',
                '--status-danger-border',
                '--status-info',
                '--status-info-bg',
                '--status-info-border',
                '--tdy-radius-badge',
                '--tdy-radius-control',
                '--tdy-radius-container',
                '--tdy-radius-card',
                '--tdy-radius-dialog',
                '--tdy-shadow-card',
                '--tdy-shadow-card-hover',
                '--tdy-shadow-dropdown',
                '--tdy-shadow-modal',
            ];
            for (const token of requiredRootTokens) {
                if (!rootVars[token]) {
                    errors.push(`src/styles/tokens.css :root is missing required vNext token ${token}.`);
                }
            }

            if (rootVars['--tdy-shadow-card'] !== 'none') {
                errors.push(`src/styles/tokens.css :root must enforce flat cards (--tdy-shadow-card: none), found "${rootVars['--tdy-shadow-card']}".`);
            }

            // 5a. Brand Scale 1:1 Parity (:root --brand-50..950 === BRAND_PALETTE)
            for (const shade of BRAND_SHADES) {
                const varName = `--brand-${shade}`;
                const rawVal = rootVars[varName];
                if (!rawVal) {
                    errors.push(`src/styles/tokens.css :root is missing ${varName}.`);
                } else if (!parseRgbChannels(rawVal)) {
                    errors.push(`src/styles/tokens.css :root ${varName}="${rawVal}" is not a valid 3-channel RGB string.`);
                } else if (rawVal !== brandPalette[shade]) {
                    errors.push(
                        `Brand scale parity mismatch for ${varName}: tokens.css has "${rawVal}" vs constants.ts BRAND_PALETTE "${brandPalette[shade]}".`
                    );
                }
            }

            // 5b. Light & Dark Neutral Token 1:1 Parity (:root & .dark === NEUTRAL_PALETTE)
            for (const [cssVar, key] of Object.entries(NEUTRAL_TOKEN_MAP)) {
                if (rootVars[cssVar] !== neutralPalette.light[key]) {
                    errors.push(
                        `Light neutral parity mismatch for ${cssVar}: tokens.css has "${rootVars[cssVar]}" vs NEUTRAL_PALETTE.light.${key} "${neutralPalette.light[key]}".`
                    );
                }
                if (darkVars[cssVar] !== neutralPalette.dark[key]) {
                    errors.push(
                        `Dark neutral parity mismatch for ${cssVar}: tokens.css has "${darkVars[cssVar]}" vs NEUTRAL_PALETTE.dark.${key} "${neutralPalette.dark[key]}".`
                    );
                }
            }

            // 5b-2. Root DESIGN.md YAML Frontmatter 1:1 Parity with tokens.css Light Mode
            const designMdTokenPairs = [
                ['primary', '--brand-600'],
                ['on-primary', '--brand-on-action'],
                ['primary-hover', '--brand-700'],
                ['primary-subtle', '--brand-50'],
                ['primary-border', '--brand-200'],
                ['accent', '--brand-500'],
                ['background', '--background'],
                ['surface', '--surface'],
                ['surface-subtle', '--surface-subtle'],
                ['text-primary', '--text-primary'],
                ['text-secondary', '--text-secondary'],
                ['text-muted', '--text-muted'],
                ['border', '--border'],
                ['warning', '--status-warning'],
                ['error', '--status-danger'],
                ['success', '--status-success'],
            ];
            for (const [designKey, cssVar] of designMdTokenPairs) {
                const hex = designMdColors[designKey];
                if (!hex) {
                    errors.push(`Root DESIGN.md colors.${designKey} is missing.`);
                    continue;
                }
                const expectedRgbStr = hexToRgbChannels(hex);
                const actualRgb = resolveCssRgb(cssVar, rootVars);
                const actualRgbStr = actualRgb ? actualRgb.join(' ') : null;
                if (actualRgbStr !== expectedRgbStr) {
                    errors.push(
                        `Root DESIGN.md parity mismatch for colors.${designKey} (${hex} -> "${expectedRgbStr}") vs tokens.css ${cssVar} ("${actualRgbStr}").`
                    );
                }
            }

            // 5c. Resolve & verify Light/Dark Brand Actions, Emphasis, Neutral Text, and Focus Rings against WCAG 2.2
            const lightSurface = resolveCssRgb('--surface', rootVars);
            const lightBg = resolveCssRgb('--background', rootVars);
            const darkSurface = resolveCssRgb('--surface', mergedDarkVars);
            const darkBg = resolveCssRgb('--background', mergedDarkVars);

            const checkPair = (label, fgRgb, bgRgb, minRatio) => {
                if (!fgRgb || !bgRgb) {
                    errors.push(`Cannot verify WCAG 2.2 contrast for ${label}: missing valid RGB channels.`);
                    return;
                }
                const ratio = getContrastRatio(fgRgb, bgRgb);
                if (ratio < minRatio) {
                    errors.push(
                        `WCAG 2.2 Contrast Failure (${label}): ${ratio.toFixed(2)}:1 < required ${minRatio.toFixed(1)}:1.`
                    );
                }
            };

            // Light Mode checks
            const lightActionBg = resolveCssRgb('--brand-action-bg', rootVars);
            const lightActionHover = resolveCssRgb('--brand-action-hover', rootVars);
            const lightOnAction = resolveCssRgb('--brand-on-action', rootVars);
            const lightBrand = resolveCssRgb('--brand', rootVars);
            const lightFocus = resolveCssRgb('--focus', rootVars);

            checkPair('Light --brand-action-bg vs --brand-on-action', lightActionBg, lightOnAction, 4.5);
            checkPair('Light --brand-action-hover vs --brand-on-action', lightActionHover, lightOnAction, 4.5);
            checkPair('Light --brand vs --surface', lightBrand, lightSurface, 4.5);
            checkPair('Light --brand vs --background', lightBrand, lightBg, 4.5);
            checkPair('Light --focus vs --surface (SC 1.4.11)', lightFocus, lightSurface, 3.0);
            checkPair('Light --focus vs --background (SC 1.4.11)', lightFocus, lightBg, 3.0);

            for (const textToken of ['--text-primary', '--text-secondary', '--text-muted']) {
                const rgb = resolveCssRgb(textToken, rootVars);
                checkPair(`Light ${textToken} vs --surface`, rgb, lightSurface, 4.5);
                checkPair(`Light ${textToken} vs --background`, rgb, lightBg, 4.5);
            }

            // Dark Mode checks
            const darkActionBg = resolveCssRgb('--brand-action-bg', mergedDarkVars);
            const darkActionHover = resolveCssRgb('--brand-action-hover', mergedDarkVars);
            const darkOnAction = resolveCssRgb('--brand-on-action', mergedDarkVars);
            const darkBrand = resolveCssRgb('--brand', mergedDarkVars);
            const darkBrandSubtle = resolveCssRgb('--brand-subtle', mergedDarkVars);
            const darkFocus = resolveCssRgb('--focus', mergedDarkVars);

            checkPair('Dark --brand-action-bg vs --brand-on-action', darkActionBg, darkOnAction, 4.5);
            checkPair('Dark --brand-action-hover vs --brand-on-action', darkActionHover, darkOnAction, 4.5);
            checkPair('Dark --brand vs --surface', darkBrand, darkSurface, 4.5);
            checkPair('Dark --brand vs --background', darkBrand, darkBg, 4.5);
            checkPair('Dark --brand vs --brand-subtle', darkBrand, darkBrandSubtle, 4.5);
            checkPair('Dark --focus vs --surface (SC 1.4.11)', darkFocus, darkSurface, 3.0);
            checkPair('Dark --focus vs --background (SC 1.4.11)', darkFocus, darkBg, 3.0);

            for (const textToken of ['--text-primary', '--text-secondary', '--text-muted']) {
                const rgb = resolveCssRgb(textToken, mergedDarkVars);
                checkPair(`Dark ${textToken} vs --surface`, rgb, darkSurface, 4.5);
                checkPair(`Dark ${textToken} vs --background`, rgb, darkBg, 4.5);
            }
        }

        // 6. Verify global.css @theme inline wiring for Design System vNext
        if (!globalCss.includes('@custom-variant dark (&:where(.dark, .dark *));')) {
            errors.push('src/styles/global.css is missing mandatory Tailwind v4 @custom-variant dark directive.');
        }
        if (!globalCss.includes('@theme inline')) {
            errors.push('src/styles/global.css must use "@theme inline" when bridging CSS variables into Tailwind v4.');
        }

        for (const shade of BRAND_SHADES) {
            if (!globalCss.includes(`--color-brand-${shade}: rgb(var(--brand-${shade}));`)) {
                errors.push(`src/styles/global.css @theme inline block is missing --color-brand-${shade} registration.`);
            }
        }

        const requiredGlobalWiring = [
            '--color-background: rgb(var(--background));',
            '--color-surface: rgb(var(--surface));',
            '--color-surface-subtle: rgb(var(--surface-subtle));',
            '--color-surface-muted: rgb(var(--surface-muted));',
            '--color-text-primary: rgb(var(--text-primary));',
            '--color-text-secondary: rgb(var(--text-secondary));',
            '--color-text-muted: rgb(var(--text-muted));',
            '--color-text-disabled: rgb(var(--text-disabled));',
            '--color-border: rgb(var(--border));',
            '--color-border-strong: rgb(var(--border-strong));',
            '--color-brand: rgb(var(--brand));',
            '--color-brand-hover: rgb(var(--brand-hover));',
            '--color-brand-subtle: rgb(var(--brand-subtle));',
            '--color-brand-action: rgb(var(--brand-action-bg));',
            '--color-brand-action-hover: rgb(var(--brand-action-hover));',
            '--color-brand-on-action: rgb(var(--brand-on-action));',
            '--color-brand-chart: rgb(var(--brand-chart));',
            '--color-focus: rgb(var(--focus));',
            '--color-success: rgb(var(--status-success));',
            '--color-warning: rgb(var(--status-warning));',
            '--color-danger: rgb(var(--status-danger));',
            '--color-info: rgb(var(--status-info));',
            '--font-mono: var(--tdy-font-mono);',
            '--radius-badge: var(--tdy-radius-badge);',
            '--radius-control: var(--tdy-radius-control);',
            '--radius-container: var(--tdy-radius-container);',
            '--radius-card: var(--tdy-radius-card);',
            '--radius-dialog: var(--tdy-radius-dialog);',
            '--shadow-card: var(--tdy-shadow-card);',
            '--shadow-dropdown: var(--tdy-shadow-dropdown);',
            '--shadow-modal: var(--tdy-shadow-modal);',
            'font-family: var(--font-body);',
            'font-family: var(--font-heading);',
            'font-family: var(--font-num);',
            'font-family: var(--tdy-font-mono);',
        ];
        for (const snippet of requiredGlobalWiring) {
            if (!globalCss.includes(snippet)) {
                errors.push(`src/styles/global.css is missing wired vNext token rule: "${snippet}"`);
            }
        }
    }

    // 7. Compiled CSS Runtime Selector & Declaration Check via PostCSS + @tailwindcss/postcss
    try {
        const globalCssPath = path.join(rootDir, 'src/styles/global.css');
        const rawGlobalCss = fs.readFileSync(globalCssPath, 'utf8');
        const result = await postcss([tailwindcssPostcss()]).process(rawGlobalCss, {
            from: globalCssPath,
        });
        const compiledCss = result.css;

        detectSelfReferencingCssVars(compiledCss, 'compiled global.css output', errors);

        const expectedCompiledSnippets = [
            {
                label: '.rounded-badge utility',
                pattern: /\.rounded-badge(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-badge\)/,
            },
            {
                label: '.rounded-control utility',
                pattern: /\.rounded-control(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-control\)/,
            },
            {
                label: '.rounded-container utility',
                pattern: /\.rounded-container(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-container\)/,
            },
            {
                label: '.rounded-dialog utility',
                pattern: /\.rounded-dialog(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-dialog\)/,
            },
            {
                label: '.shadow-dropdown utility',
                pattern: /\.shadow-dropdown(?:\s*,[^{]*)?\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-dropdown\)/,
            },
            {
                label: '.shadow-modal utility',
                pattern: /\.shadow-modal(?:\s*,[^{]*)?\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-modal\)/,
            },
            {
                label: '.bg-background utility -> rgb(var(--background))',
                pattern: /\.bg-background(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--background\)\)/,
            },
            {
                label: '.bg-surface utility -> rgb(var(--surface))',
                pattern: /\.bg-surface(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--surface\)\)/,
            },
            {
                label: '.bg-brand-action utility -> rgb(var(--brand-action-bg))',
                pattern: /\.bg-brand-action(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--brand-action-bg\)\)/,
            },
            {
                label: '.hover:bg-brand-action-hover utility -> rgb(var(--brand-action-hover))',
                pattern: /\.hover\\:bg-brand-action-hover:hover(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--brand-action-hover\)\)/,
            },
            {
                label: '.text-brand-on-action utility -> rgb(var(--brand-on-action))',
                pattern: /\.text-brand-on-action(?:\s*,[^{]*)?\s*\{[^}]*color:\s*rgb\(var\(--brand-on-action\)\)/,
            },
            {
                label: '.focus-visible:ring-focus selector -> rgb(var(--focus))',
                pattern: /\.focus-visible\\:ring-focus:focus-visible(?:\s*,[^{]*)?\s*\{[^}]*--tw-ring-color:\s*rgb\(var\(--focus\)\)/,
            },
        ];
        for (const { label, pattern } of expectedCompiledSnippets) {
            if (!pattern.test(compiledCss)) {
                errors.push(`Compiled CSS verification failed: ${label} did not compile to expected selector & token binding.`);
            }
        }
    } catch (compileErr) {
        errors.push(`Failed to compile src/styles/global.css via PostCSS: ${compileErr instanceof Error ? compileErr.message : String(compileErr)}`);
    }

    // 8. Verify Core Primitives & App Shell Alignment (Phase 2 vNext contract)
    const buttonTsx = readFileSafe('src/ui/primitives/Button.tsx');
    if (buttonTsx) {
        if (!buttonTsx.includes('bg-brand-action')) {
            errors.push('src/ui/primitives/Button.tsx primary variant must use bg-brand-action.');
        }
        if (!buttonTsx.includes('focus-visible:ring-focus')) {
            errors.push('src/ui/primitives/Button.tsx must use focus-visible:ring-focus.');
        }
    }

    const cardTsx = readFileSafe('src/ui/primitives/Card.tsx');
    if (cardTsx) {
        if (!cardTsx.includes('bg-surface') || !cardTsx.includes('border-border') || !cardTsx.includes('rounded-container')) {
            errors.push('src/ui/primitives/Card.tsx must use flat bg-surface, border-border, and rounded-container utilities.');
        }
        if (cardTsx.includes('shadow-card')) {
            errors.push('src/ui/primitives/Card.tsx must stay flat without shadow-card.');
        }
    }

    const badgeTsx = readFileSafe('src/ui/primitives/Badge.tsx');
    if (badgeTsx) {
        if (!badgeTsx.includes('showDot ?? dot ??')) {
            errors.push('src/ui/primitives/Badge.tsx must allow explicit dot={false} / showDot={false} override.');
        }
        if (badgeTsx.includes('linear-gradient')) {
            errors.push('src/ui/primitives/Badge.tsx must use flat currentColor dots instead of linear-gradient.');
        }
        if (badgeTsx.includes('text-[10px]')) {
            errors.push('src/ui/primitives/Badge.tsx must enforce >= 11px typography floor (no text-[10px]).');
        }
    }

    const typeBadgeTsx = readFileSafe('src/ui/composites/TypeBadge.tsx');
    if (typeBadgeTsx && typeBadgeTsx.includes('text-[10px]')) {
        errors.push('src/ui/composites/TypeBadge.tsx must enforce >= 11px typography floor (no text-[10px]).');
    }

    const confirmModalTsx = readFileSafe('src/ui/primitives/ConfirmModal.tsx');
    if (confirmModalTsx && (!confirmModalTsx.includes('rounded-dialog') || !confirmModalTsx.includes('rounded-control') || !confirmModalTsx.includes('bg-surface'))) {
        errors.push('src/ui/primitives/ConfirmModal.tsx must use bg-surface, rounded-dialog on container, and rounded-control on buttons.');
    }

    const appLayoutTsx = readFileSafe('src/app/layout/AppLayout.tsx');
    if (appLayoutTsx) {
        if (!appLayoutTsx.includes('bg-background') || !appLayoutTsx.includes('bg-surface') || !appLayoutTsx.includes('border-border') || !appLayoutTsx.includes('text-brand')) {
            errors.push('src/app/layout/AppLayout.tsx must use flat tokens (bg-background, bg-surface, border-border, text-brand).');
        }
        if (appLayoutTsx.includes('shadow-sm') || appLayoutTsx.includes('shadow-[0_-4px_12px')) {
            errors.push('src/app/layout/AppLayout.tsx header/bottom nav must not use decorative drop shadows.');
        }
        if (appLayoutTsx.includes('text-[10px]')) {
            errors.push('src/app/layout/AppLayout.tsx must enforce >= 11px typography floor (no text-[10px]).');
        }
        if (!appLayoutTsx.includes('<BrandMark') || !appLayoutTsx.includes("navigate('/today')")) {
            errors.push("src/app/layout/AppLayout.tsx mobile header must render BrandMark before TdyTime and navigate to '/today'.");
        }
        if (!appLayoutTsx.includes('toggleDarkMode') || !appLayoutTsx.includes('toggleLanguage')) {
            errors.push('src/app/layout/AppLayout.tsx header must provide global Language and Light/Dark mode toggles.');
        }
    }

    // 8b. Verify Phase 3 Core Schedule Experience Guardrails
    const sessionCardTsx = readFileSafe('src/views/shared/SessionCard.tsx');
    if (sessionCardTsx) {
        if (!sessionCardTsx.includes('bg-surface') || !sessionCardTsx.includes('border-border') || !sessionCardTsx.includes('line-clamp-2') || !sessionCardTsx.includes('title={session.courseName}')) {
            errors.push('src/views/shared/SessionCard.tsx must use bg-surface, border-border, line-clamp-2, and title={session.courseName}.');
        }
    }

    const nextTeachingTsx = readFileSafe('src/views/today/NextTeachingSection.tsx');
    if (nextTeachingTsx) {
        if (nextTeachingTsx.includes('border-2')) {
            errors.push('src/views/today/NextTeachingSection.tsx must use flat 1px border-border + 3px left brand accent instead of border-2.');
        }
        if (!nextTeachingTsx.includes('border-l-[3px]')) {
            errors.push('src/views/today/NextTeachingSection.tsx must include 3px left brand accent indicator (border-l-[3px]).');
        }
    }

    const weekTableTsx = readFileSafe('src/views/shared/WeekTableLayout.tsx');
    if (weekTableTsx) {
        if (weekTableTsx.includes('linear-gradient') || weekTableTsx.includes('--semantic-morning-from')) {
            errors.push('src/views/shared/WeekTableLayout.tsx must not use gradient shift circles or legacy --semantic-morning-from tokens.');
        }
        if (weekTableTsx.includes('text-[8px]')) {
            errors.push('src/views/shared/WeekTableLayout.tsx must keep micro-labels >= 11px (no text-[8px]).');
        }
    }

    if (constantsTs && (constantsTs.includes('SESSION_COLORS') || constantsTs.includes('SESSION_ACCENT_COLORS'))) {
        errors.push('src/core/config/constants.ts must not retain retired SESSION_COLORS or SESSION_ACCENT_COLORS constants.');
    }

    // 8c. Verify Phase 4 Analytics & Examination Guardrails
    if (constantsTs && constantsTs.includes('COURSE_TYPE_COLORS')) {
        errors.push('src/core/config/constants.ts must not retain retired COURSE_TYPE_COLORS constant.');
    }

    const statsHeaderTsx = readFileSafe('src/views/statistics/cards/StatsHeader.tsx');
    if (statsHeaderTsx) {
        if (!statsHeaderTsx.includes('text-text-primary') || statsHeaderTsx.includes('text-accent-700')) {
            errors.push('src/views/statistics/cards/StatsHeader.tsx must render static KPIs in primary ink (text-text-primary) without legacy text-accent-700.');
        }
    }

    const progressCardTsx = readFileSafe('src/views/statistics/cards/ProgressCard.tsx');
    if (progressCardTsx) {
        if (progressCardTsx.includes('border-2') || progressCardTsx.includes('shadow-lg')) {
            errors.push('src/views/statistics/cards/ProgressCard.tsx must use flat 1px border-border without border-2 or shadow-lg.');
        }
        if (!progressCardTsx.includes('bg-brand-chart')) {
            errors.push('src/views/statistics/cards/ProgressCard.tsx must use monochrome bg-brand-chart progress bars.');
        }
    }

    const statisticsViewTsx = readFileSafe('src/views/statistics/StatisticsView.tsx');
    if (statisticsViewTsx) {
        if (statisticsViewTsx.includes('bg-gradient-to-r')) {
            errors.push('src/views/statistics/StatisticsView.tsx must use a flat bg-surface Exam banner without bg-gradient-to-r.');
        }
        if (!statisticsViewTsx.includes('--brand-chart')) {
            errors.push('src/views/statistics/StatisticsView.tsx must wire charts to monochrome --brand-chart.');
        }
    }

    const heatmapChartTsx = readFileSafe('src/views/statistics/charts/HeatmapChart.tsx');
    if (heatmapChartTsx && heatmapChartTsx.includes('accent-')) {
        errors.push('src/views/statistics/charts/HeatmapChart.tsx must use monochrome brand/surface-subtle tokens without legacy accent-* classes.');
    }

    const teachingStructureTsx = readFileSafe('src/views/statistics/cards/TeachingStructureCard.tsx');
    if (teachingStructureTsx && teachingStructureTsx.includes('accent-')) {
        errors.push('src/views/statistics/cards/TeachingStructureCard.tsx must use monochrome brand-chart + neutral tokens without legacy accent-* classes.');
    }

    // 8d. Verify Phase 5 Settings, Import, Diff & Zero-Legacy Accent Bridge Guardrails
    if (globalCss && globalCss.includes('--color-accent-')) {
        errors.push('src/styles/global.css must not retain the temporary --color-accent-* migration bridge.');
    }

    const settingsViewTsx = readFileSafe('src/views/settings/SettingsView.tsx');
    if (settingsViewTsx) {
        if (settingsViewTsx.includes('setDarkMode(')) {
            errors.push('src/views/settings/SettingsView.tsx must not duplicate the Header Dark Mode toggle.');
        }
        if (settingsViewTsx.includes('UploadCloud')) {
            errors.push('src/views/settings/SettingsView.tsx must not duplicate the Header Upload Schedule action.');
        }
        if (settingsViewTsx.includes('settings.subtitle')) {
            errors.push('src/views/settings/SettingsView.tsx must omit the redundant header subtitle.');
        }
        if (settingsViewTsx.includes('ThemePicker')) {
            errors.push('src/views/settings/SettingsView.tsx must not reference retired ThemePicker.');
        }
    }

    const periodStandardsTsx = readFileSafe('src/views/settings/PeriodStandardsCard.tsx');
    if (periodStandardsTsx && /text-(?:blue|sky|indigo)-700/.test(periodStandardsTsx)) {
        errors.push('src/views/settings/PeriodStandardsCard.tsx must not use legacy morning/afternoon/evening shift colors.');
    }

    // 9. Walk `src/` for 3-Tier Semantic & Fixed-Color Contrast + Two-Way Manifest Verification + Zero-Legacy `accent-*` Class Guardrail
    const legacyAccentClassRegex = /\b(?:bg|text|border|ring|from|to|via|shadow|outline|divide|decoration|fill|stroke)-accent-(?:\d{2,3}|action|action-hover|on-action|focus)\b/;

    function walkDirForContrast(dirPath) {
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
            const fullPath = path.join(dirPath, entry.name);
            if (entry.isDirectory()) {
                walkDirForContrast(fullPath);
            } else if (
                (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) &&
                !entry.name.endsWith('.test.tsx') &&
                !entry.name.endsWith('.test.ts')
            ) {
                const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
                const sourceText = fs.readFileSync(fullPath, 'utf8');
                if (legacyAccentClassRegex.test(sourceText)) {
                    errors.push(`[Zero-Legacy Accent Guardrail] ${rel} still uses retired accent-* utility classes. Use vNext brand/surface/border tokens.`);
                }
                const { errors: fileErrors, discoveredExceptions } = scanFileContentForContrast(sourceText, rel);
                errors.push(...fileErrors);
                allDiscoveredExceptions.push(...discoveredExceptions);
            }
        }
    }
    walkDirForContrast(path.join(rootDir, 'src'));

    const manifestErrors = verifySemanticExceptionsManifest(allDiscoveredExceptions, SEMANTIC_COLOR_EXCEPTIONS);
    errors.push(...manifestErrors);

    // 10. Verify Critical Path No-Barrel Guardrail on main.tsx, App.tsx, router.tsx, AppLayout.tsx
    const criticalStartupFiles = [
        'src/main.tsx',
        'src/app/App.tsx',
        'src/app/router.tsx',
        'src/app/layout/AppLayout.tsx',
    ];
    for (const relPath of criticalStartupFiles) {
        const content = readFileSafe(relPath);
        if (content) {
            if (/from\s+['"]@\/ui['"]/.test(content) || /from\s+['"]\.\.\/ui['"]/.test(content)) {
                errors.push(`${relPath} imports from UI barrel file instead of direct module path.`);
            }
            if (/from\s+['"]@\/core\/stores['"]/.test(content) || /from\s+['"]\.\.\/core\/stores['"]/.test(content)) {
                errors.push(`${relPath} imports from stores barrel file instead of direct store module.`);
            }
        }
    }

    return {
        ok: errors.length === 0,
        errors,
        discoveredExceptions: allDiscoveredExceptions,
    };
}

// Run when invoked directly from CLI
const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCliEntry) {
    if (process.env.SKIP_DESIGN_SYSTEM_CHECK === '1') {
        console.log('⏭️  Skipping duplicate Design System check (SKIP_DESIGN_SYSTEM_CHECK=1 already verified in CI step).');
        process.exit(0);
    }

    const { ok, errors, discoveredExceptions } = await runDesignSystemAudit();
    if (!ok) {
        console.error(`❌ Design System vNext & Runtime Integrity Check Failed (${errors.length} issue(s)):`);
        for (const err of errors) {
            console.error(`   - ${err}`);
        }
        process.exit(1);
    } else {
        console.log(
            `✅ Design System Cobalt Contrast (v2.0.0) Check Passed: root DESIGN.md + ${CANONICAL_DOCS.length} canonical docs, 1 brand palette (${BRAND_HEX} Royal Cobalt) + Light/Dark neutral & semantic tokens, JetBrains Mono wired, WCAG 2.2 AA & SC 1.4.11 verified, ${TAILWIND_COLOR_FAMILIES.length} Tailwind v${TAILWIND_VERSION} families (286 OKLCH->sRGB shades), ${discoveredExceptions.length}/${SEMANTIC_COLOR_EXCEPTIONS.length} manifest-verified semantic overrides, compiled PostCSS rules, and zero 7-theme remnants.`
        );
    }
}
