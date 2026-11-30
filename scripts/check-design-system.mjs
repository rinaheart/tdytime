/**
 * Automated Design System Runtime Integrity & WCAG 2.2 Contrast Auditor — TdyTime
 *
 * Enforces:
 * 1. Canonical 7-document Design System structure in `docs/design-system/`.
 * 2. Zero external project branding (`TdyTripZ`) in active code, CSS, docs, or i18n locales.
 * 3. Single Source of Palette Parity: parses `THEME_PALETTES` directly from `src/core/config/constants.ts`
 *    and verifies 100% 1:1 parity across:
 *    - `:root` fallback palette in `src/styles/tokens.css` (must match `THEME_PALETTES.themeBlue` across all 16 tokens).
 *    - All 7 `[data-accent="theme..."]` blocks × 16 tokens (11 `--accent-50..950` shades + 3 `--accent-action-*` + 2 `--accent-focus-*`).
 * 4. Fail-closed RGB validation & WCAG 2.2 (0.04045 relative luminance threshold) contrast verification:
 *    - `--accent-action-bg` & `--accent-action-hover` vs `--accent-on-action` >= 4.5:1 (WCAG 2.2 SC 1.4.3).
 *    - `--accent-focus-light` vs Light Mode surfaces (`#FFFFFF` & `slate-50`) >= 3.0:1 (WCAG 2.2 SC 1.4.11).
 *    - `--accent-focus-dark` vs Dark Mode surfaces (`slate-900` & `slate-950`) >= 3.0:1 (WCAG 2.2 SC 1.4.11).
 * 5. Zero CSS Variable Self-Reference (`--x: var(--x)`) and `@theme inline` wiring of `--tdy-radius-*` and `--tdy-shadow-*`.
 * 6. Compiled CSS Runtime Selector & Declaration Verification via PostCSS + `@tailwindcss/postcss` on `src/styles/global.css`.
 * 7. Tailwind CSS v4.3.5 Source-Verified 26-Family OKLCH-to-sRGB Palette & Multi-Line Contrast Scanner across `src/`:
 *    - Verifies locked `tailwindcss` version (`4.3.5`) in `package-lock.json` and `node_modules/tailwindcss/package.json`.
 *    - Verifies all 26 official Tailwind v4.3.5 color families × 11 shades (286 tokens, including `mauve`, `olive`, `mist`, `taupe`)
 *      against `node_modules/tailwindcss/theme.css` via W3C CSS Color 4 OKLCH-to-sRGB conversion (`oklchToSrgb`).
 *    - Multi-line `className="..."`, `className={...}` (template literal + branch interpolation), and order-independent `{ bg, text }` object scanning.
 *    - Alpha-blended opacity modifier evaluation (`/0..100`) over Light & Dark surfaces.
 *    - Independent Light (`focus-visible:ring-*`) and Dark (`dark:focus-visible:ring-*`) focus ring contrast evaluation.
 *    - Two-way manifest verification against `SEMANTIC_COLOR_EXCEPTIONS` (30 canonical entries: 24 text-contrast + 6 focus-contrast),
 *      matching by semantic identity (`file`, `kind`, `token`, `pairedWith`, `contextSnippet`) rather than line number while keeping
 *      line numbers for precise error location reporting.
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
    'DESIGN_AUDIT_REPORT.md',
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

export const ACCENT_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
export const ACTION_TOKENS = ['--accent-action-bg', '--accent-action-hover', '--accent-on-action'];
export const FOCUS_TOKENS = ['--accent-focus-light', '--accent-focus-dark'];
export const THEME_IDS = [
    'themeBlue',
    'themeGreen',
    'themePink',
    'themeViolet',
    'themeRed',
    'themeYellow',
    'themeGrey',
];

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
 * Includes all 26 families: slate, gray, zinc, neutral, stone, mauve, olive, mist, taupe,
 * red, orange, amber, yellow, lime, green, emerald, teal, cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose.
 */
export const TAILWIND_COLOR_RGB = {
    slate: {
        50: [248, 250, 252], // oklch(98.4% 0.003 247.858)
        100: [241, 245, 249], // oklch(96.8% 0.007 247.896)
        200: [226, 232, 240], // oklch(92.9% 0.013 255.508)
        300: [202, 213, 226], // oklch(86.9% 0.022 252.894)
        400: [144, 161, 185], // oklch(70.4% 0.04 256.788)
        500: [98, 116, 142], // oklch(55.4% 0.046 257.417)
        600: [69, 85, 108], // oklch(44.6% 0.043 257.281)
        700: [49, 65, 88], // oklch(37.2% 0.044 257.287)
        800: [29, 41, 61], // oklch(27.9% 0.041 260.031)
        900: [15, 23, 43], // oklch(20.8% 0.042 265.755)
        950: [2, 6, 24], // oklch(12.9% 0.042 264.695)
    },
    gray: {
        50: [249, 250, 251], // oklch(98.5% 0.002 247.839)
        100: [243, 244, 246], // oklch(96.7% 0.003 264.542)
        200: [229, 231, 235], // oklch(92.8% 0.006 264.531)
        300: [209, 213, 220], // oklch(87.2% 0.01 258.338)
        400: [153, 161, 175], // oklch(70.7% 0.022 261.325)
        500: [106, 114, 130], // oklch(55.1% 0.027 264.364)
        600: [74, 85, 101], // oklch(44.6% 0.03 256.802)
        700: [54, 65, 83], // oklch(37.3% 0.034 259.733)
        800: [30, 41, 57], // oklch(27.8% 0.033 256.848)
        900: [16, 24, 40], // oklch(21% 0.034 264.665)
        950: [3, 7, 18], // oklch(13% 0.028 261.692)
    },
    zinc: {
        50: [250, 250, 250], // oklch(98.5% 0 none)
        100: [244, 244, 245], // oklch(96.7% 0.001 286.375)
        200: [228, 228, 231], // oklch(92% 0.004 286.32)
        300: [212, 212, 216], // oklch(87.1% 0.006 286.286)
        400: [159, 159, 169], // oklch(70.5% 0.015 286.067)
        500: [113, 113, 123], // oklch(55.2% 0.016 285.938)
        600: [82, 82, 92], // oklch(44.2% 0.017 285.786)
        700: [63, 63, 70], // oklch(37% 0.013 285.805)
        800: [39, 39, 42], // oklch(27.4% 0.006 286.033)
        900: [24, 24, 27], // oklch(21% 0.006 285.885)
        950: [9, 9, 11], // oklch(14.1% 0.005 285.823)
    },
    neutral: {
        50: [250, 250, 250], // oklch(98.5% 0 none)
        100: [245, 245, 245], // oklch(97% 0 none)
        200: [229, 229, 229], // oklch(92.2% 0 none)
        300: [212, 212, 212], // oklch(87% 0 none)
        400: [161, 161, 161], // oklch(70.8% 0 none)
        500: [115, 115, 115], // oklch(55.6% 0 none)
        600: [82, 82, 82], // oklch(43.9% 0 none)
        700: [64, 64, 64], // oklch(37.1% 0 none)
        800: [38, 38, 38], // oklch(26.9% 0 none)
        900: [23, 23, 23], // oklch(20.5% 0 none)
        950: [10, 10, 10], // oklch(14.5% 0 none)
    },
    stone: {
        50: [250, 250, 249], // oklch(98.5% 0.001 106.423)
        100: [245, 245, 244], // oklch(97% 0.001 106.424)
        200: [231, 229, 228], // oklch(92.3% 0.003 48.717)
        300: [214, 211, 209], // oklch(86.9% 0.005 56.366)
        400: [166, 160, 155], // oklch(70.9% 0.01 56.259)
        500: [121, 113, 107], // oklch(55.3% 0.013 58.071)
        600: [87, 83, 77], // oklch(44.4% 0.011 73.639)
        700: [68, 64, 59], // oklch(37.4% 0.01 67.558)
        800: [41, 37, 36], // oklch(26.8% 0.007 34.298)
        900: [28, 25, 23], // oklch(21.6% 0.006 56.043)
        950: [12, 10, 9], // oklch(14.7% 0.004 49.25)
    },
    mauve: {
        50: [250, 250, 250], // oklch(98.5% 0 none)
        100: [243, 241, 243], // oklch(96% 0.003 325.6)
        200: [231, 228, 231], // oklch(92.2% 0.005 325.62)
        300: [215, 208, 215], // oklch(86.5% 0.012 325.68)
        400: [168, 158, 169], // oklch(71.1% 0.019 323.02)
        500: [121, 105, 123], // oklch(54.2% 0.034 322.5)
        600: [89, 76, 91], // oklch(43.5% 0.029 321.78)
        700: [70, 57, 71], // oklch(36.4% 0.029 323.89)
        800: [42, 33, 44], // oklch(26.3% 0.024 320.12)
        900: [29, 22, 30], // oklch(21.2% 0.019 322.12)
        950: [12, 9, 12], // oklch(14.5% 0.008 326)
    },
    olive: {
        50: [251, 251, 249], // oklch(98.8% 0.003 106.5)
        100: [244, 244, 240], // oklch(96.6% 0.005 106.5)
        200: [232, 232, 227], // oklch(93% 0.007 106.5)
        300: [216, 216, 208], // oklch(88% 0.011 106.6)
        400: [171, 171, 156], // oklch(73.7% 0.021 106.9)
        500: [124, 124, 103], // oklch(58% 0.031 107.3)
        600: [91, 91, 75], // oklch(46.6% 0.025 107.3)
        700: [71, 71, 57], // oklch(39.4% 0.023 107.4)
        800: [43, 43, 34], // oklch(28.6% 0.016 107.4)
        900: [29, 29, 22], // oklch(22.8% 0.013 107.4)
        950: [12, 12, 9], // oklch(15.3% 0.006 107.1)
    },
    mist: {
        50: [249, 251, 251], // oklch(98.7% 0.002 197.1)
        100: [241, 243, 243], // oklch(96.3% 0.002 197.1)
        200: [227, 231, 232], // oklch(92.5% 0.005 214.3)
        300: [208, 214, 216], // oklch(87.2% 0.007 219.6)
        400: [156, 168, 171], // oklch(72.3% 0.014 214.4)
        500: [103, 120, 124], // oklch(56% 0.021 213.5)
        600: [75, 88, 91], // oklch(45% 0.017 213.2)
        700: [57, 68, 71], // oklch(37.8% 0.015 216)
        800: [34, 41, 43], // oklch(27.5% 0.011 216.9)
        900: [22, 27, 29], // oklch(21.8% 0.008 223.9)
        950: [9, 11, 12], // oklch(14.8% 0.004 228.8)
    },
    taupe: {
        50: [251, 250, 249], // oklch(98.6% 0.002 67.8)
        100: [243, 241, 241], // oklch(96% 0.002 17.2)
        200: [232, 228, 227], // oklch(92.2% 0.005 34.3)
        300: [216, 210, 208], // oklch(86.8% 0.007 39.5)
        400: [171, 160, 156], // oklch(71.4% 0.014 41.2)
        500: [124, 109, 103], // oklch(54.7% 0.021 43.1)
        600: [91, 79, 75], // oklch(43.8% 0.017 39.3)
        700: [71, 60, 57], // oklch(36.7% 0.016 35.7)
        800: [43, 36, 34], // oklch(26.8% 0.011 36.5)
        900: [29, 24, 22], // oklch(21.4% 0.009 43.1)
        950: [12, 10, 9], // oklch(14.7% 0.004 49.3)
    },
    red: {
        50: [254, 242, 242], // oklch(97.1% 0.013 17.38)
        100: [255, 226, 226], // oklch(93.6% 0.032 17.717)
        200: [255, 201, 201], // oklch(88.5% 0.062 18.334)
        300: [255, 162, 162], // oklch(80.8% 0.114 19.571)
        400: [255, 100, 103], // oklch(70.4% 0.191 22.216)
        500: [251, 44, 54], // oklch(63.7% 0.237 25.331)
        600: [231, 0, 11], // oklch(57.7% 0.245 27.325)
        700: [193, 0, 7], // oklch(50.5% 0.213 27.518)
        800: [159, 7, 18], // oklch(44.4% 0.177 26.899)
        900: [130, 24, 26], // oklch(39.6% 0.141 25.723)
        950: [70, 8, 9], // oklch(25.8% 0.092 26.042)
    },
    orange: {
        50: [255, 247, 237], // oklch(98% 0.016 73.684)
        100: [255, 237, 212], // oklch(95.4% 0.038 75.164)
        200: [255, 214, 167], // oklch(90.1% 0.076 70.697)
        300: [255, 184, 106], // oklch(83.7% 0.128 66.29)
        400: [255, 137, 4], // oklch(75% 0.183 55.934)
        500: [255, 105, 0], // oklch(70.5% 0.213 47.604)
        600: [245, 73, 0], // oklch(64.6% 0.222 41.116)
        700: [202, 53, 0], // oklch(55.3% 0.195 38.402)
        800: [159, 45, 0], // oklch(47% 0.157 37.304)
        900: [126, 42, 12], // oklch(40.8% 0.123 38.172)
        950: [68, 19, 6], // oklch(26.6% 0.079 36.259)
    },
    amber: {
        50: [255, 251, 235], // oklch(98.7% 0.022 95.277)
        100: [254, 243, 198], // oklch(96.2% 0.059 95.617)
        200: [254, 230, 133], // oklch(92.4% 0.12 95.746)
        300: [255, 210, 48], // oklch(87.9% 0.169 91.605)
        400: [255, 185, 0], // oklch(82.8% 0.189 84.429)
        500: [254, 154, 0], // oklch(76.9% 0.188 70.08)
        600: [225, 113, 0], // oklch(66.6% 0.179 58.318)
        700: [187, 77, 0], // oklch(55.5% 0.163 48.998)
        800: [151, 60, 0], // oklch(47.3% 0.137 46.201)
        900: [123, 51, 6], // oklch(41.4% 0.112 45.904)
        950: [70, 25, 1], // oklch(27.9% 0.077 45.635)
    },
    yellow: {
        50: [254, 252, 232], // oklch(98.7% 0.026 102.212)
        100: [254, 249, 194], // oklch(97.3% 0.071 103.193)
        200: [255, 240, 133], // oklch(94.5% 0.129 101.54)
        300: [255, 223, 32], // oklch(90.5% 0.182 98.111)
        400: [253, 199, 0], // oklch(85.2% 0.199 91.936)
        500: [240, 177, 0], // oklch(79.5% 0.184 86.047)
        600: [208, 135, 0], // oklch(68.1% 0.162 75.834)
        700: [166, 95, 0], // oklch(55.4% 0.135 66.442)
        800: [137, 75, 0], // oklch(47.6% 0.114 61.907)
        900: [115, 62, 10], // oklch(42.1% 0.095 57.708)
        950: [67, 32, 4], // oklch(28.6% 0.066 53.813)
    },
    lime: {
        50: [247, 254, 231], // oklch(98.6% 0.031 120.757)
        100: [236, 252, 202], // oklch(96.7% 0.067 122.328)
        200: [216, 249, 153], // oklch(93.8% 0.127 124.321)
        300: [187, 244, 81], // oklch(89.7% 0.196 126.665)
        400: [154, 230, 0], // oklch(84.1% 0.238 128.85)
        500: [124, 207, 0], // oklch(76.8% 0.233 130.85)
        600: [94, 165, 0], // oklch(64.8% 0.2 131.684)
        700: [73, 125, 0], // oklch(53.2% 0.157 131.589)
        800: [60, 99, 0], // oklch(45.3% 0.124 130.933)
        900: [53, 83, 14], // oklch(40.5% 0.101 131.063)
        950: [25, 46, 3], // oklch(27.4% 0.072 132.109)
    },
    green: {
        50: [240, 253, 244], // oklch(98.2% 0.018 155.826)
        100: [220, 252, 231], // oklch(96.2% 0.044 156.743)
        200: [185, 248, 207], // oklch(92.5% 0.084 155.995)
        300: [123, 241, 168], // oklch(87.1% 0.15 154.449)
        400: [5, 223, 114], // oklch(79.2% 0.209 151.711)
        500: [0, 201, 80], // oklch(72.3% 0.219 149.579)
        600: [0, 166, 62], // oklch(62.7% 0.194 149.214)
        700: [0, 130, 54], // oklch(52.7% 0.154 150.069)
        800: [1, 102, 48], // oklch(44.8% 0.119 151.328)
        900: [13, 84, 43], // oklch(39.3% 0.095 152.535)
        950: [3, 46, 21], // oklch(26.6% 0.065 152.934)
    },
    emerald: {
        50: [236, 253, 245], // oklch(97.9% 0.021 166.113)
        100: [208, 250, 229], // oklch(95% 0.052 163.051)
        200: [164, 244, 207], // oklch(90.5% 0.093 164.15)
        300: [94, 233, 181], // oklch(84.5% 0.143 164.978)
        400: [0, 212, 146], // oklch(76.5% 0.177 163.223)
        500: [0, 188, 125], // oklch(69.6% 0.17 162.48)
        600: [0, 153, 102], // oklch(59.6% 0.145 163.225)
        700: [0, 122, 85], // oklch(50.8% 0.118 165.612)
        800: [0, 96, 69], // oklch(43.2% 0.095 166.913)
        900: [0, 79, 59], // oklch(37.8% 0.077 168.94)
        950: [0, 44, 34], // oklch(26.2% 0.051 172.552)
    },
    teal: {
        50: [240, 253, 250], // oklch(98.4% 0.014 180.72)
        100: [203, 251, 241], // oklch(95.3% 0.051 180.801)
        200: [150, 247, 228], // oklch(91% 0.096 180.426)
        300: [70, 236, 213], // oklch(85.5% 0.138 181.071)
        400: [0, 213, 190], // oklch(77.7% 0.152 181.912)
        500: [0, 187, 167], // oklch(70.4% 0.14 182.503)
        600: [0, 150, 137], // oklch(60% 0.118 184.704)
        700: [0, 120, 111], // oklch(51.1% 0.096 186.391)
        800: [0, 95, 90], // oklch(43.7% 0.078 188.216)
        900: [11, 79, 74], // oklch(38.6% 0.063 188.416)
        950: [2, 47, 46], // oklch(27.7% 0.046 192.524)
    },
    cyan: {
        50: [236, 254, 255], // oklch(98.4% 0.019 200.873)
        100: [206, 250, 254], // oklch(95.6% 0.045 203.388)
        200: [162, 244, 253], // oklch(91.7% 0.08 205.041)
        300: [83, 234, 253], // oklch(86.5% 0.127 207.078)
        400: [0, 211, 242], // oklch(78.9% 0.154 211.53)
        500: [0, 184, 219], // oklch(71.5% 0.143 215.221)
        600: [0, 146, 184], // oklch(60.9% 0.126 221.723)
        700: [0, 117, 149], // oklch(52% 0.105 223.128)
        800: [0, 95, 120], // oklch(45% 0.085 224.283)
        900: [16, 78, 100], // oklch(39.8% 0.07 227.392)
        950: [5, 51, 69], // oklch(30.2% 0.056 229.695)
    },
    sky: {
        50: [240, 249, 255], // oklch(97.7% 0.013 236.62)
        100: [223, 242, 254], // oklch(95.1% 0.026 236.824)
        200: [184, 230, 254], // oklch(90.1% 0.058 230.902)
        300: [116, 212, 255], // oklch(82.8% 0.111 230.318)
        400: [0, 188, 255], // oklch(74.6% 0.16 232.661)
        500: [0, 166, 244], // oklch(68.5% 0.169 237.323)
        600: [0, 132, 209], // oklch(58.8% 0.158 241.966)
        700: [0, 105, 168], // oklch(50% 0.134 242.749)
        800: [0, 89, 138], // oklch(44.3% 0.11 240.79)
        900: [2, 74, 112], // oklch(39.1% 0.09 240.876)
        950: [5, 47, 74], // oklch(29.3% 0.066 243.157)
    },
    blue: {
        50: [239, 246, 255], // oklch(97% 0.014 254.604)
        100: [219, 234, 254], // oklch(93.2% 0.032 255.585)
        200: [190, 219, 255], // oklch(88.2% 0.059 254.128)
        300: [142, 197, 255], // oklch(80.9% 0.105 251.813)
        400: [81, 162, 255], // oklch(70.7% 0.165 254.624)
        500: [43, 127, 255], // oklch(62.3% 0.214 259.815)
        600: [21, 93, 252], // oklch(54.6% 0.245 262.881)
        700: [20, 71, 230], // oklch(48.8% 0.243 264.376)
        800: [25, 60, 184], // oklch(42.4% 0.199 265.638)
        900: [28, 57, 142], // oklch(37.9% 0.146 265.522)
        950: [22, 36, 86], // oklch(28.2% 0.091 267.935)
    },
    indigo: {
        50: [238, 242, 255], // oklch(96.2% 0.018 272.314)
        100: [224, 231, 255], // oklch(93% 0.034 272.788)
        200: [198, 210, 255], // oklch(87% 0.065 274.039)
        300: [163, 179, 255], // oklch(78.5% 0.115 274.713)
        400: [124, 134, 255], // oklch(67.3% 0.182 276.935)
        500: [97, 95, 255], // oklch(58.5% 0.233 277.117)
        600: [79, 57, 246], // oklch(51.1% 0.262 276.966)
        700: [67, 45, 215], // oklch(45.7% 0.24 277.023)
        800: [55, 42, 172], // oklch(39.8% 0.195 277.366)
        900: [49, 44, 133], // oklch(35.9% 0.144 278.697)
        950: [30, 26, 77], // oklch(25.7% 0.09 281.288)
    },
    violet: {
        50: [245, 243, 255], // oklch(96.9% 0.016 293.756)
        100: [237, 233, 254], // oklch(94.3% 0.029 294.588)
        200: [221, 214, 255], // oklch(89.4% 0.057 293.283)
        300: [196, 180, 255], // oklch(81.1% 0.111 293.571)
        400: [166, 132, 255], // oklch(70.2% 0.183 293.541)
        500: [142, 81, 255], // oklch(60.6% 0.25 292.717)
        600: [127, 34, 254], // oklch(54.1% 0.281 293.009)
        700: [112, 8, 231], // oklch(49.1% 0.27 292.581)
        800: [93, 14, 192], // oklch(43.2% 0.232 292.759)
        900: [77, 23, 154], // oklch(38% 0.189 293.745)
        950: [47, 13, 104], // oklch(28.3% 0.141 291.089)
    },
    purple: {
        50: [250, 245, 255], // oklch(97.7% 0.014 308.299)
        100: [243, 232, 255], // oklch(94.6% 0.033 307.174)
        200: [233, 212, 255], // oklch(90.2% 0.063 306.703)
        300: [218, 178, 255], // oklch(82.7% 0.119 306.383)
        400: [194, 122, 255], // oklch(71.4% 0.203 305.504)
        500: [173, 70, 255], // oklch(62.7% 0.265 303.9)
        600: [152, 16, 250], // oklch(55.8% 0.288 302.321)
        700: [130, 0, 219], // oklch(49.6% 0.265 301.924)
        800: [110, 17, 176], // oklch(43.8% 0.218 303.724)
        900: [89, 22, 139], // oklch(38.1% 0.176 304.987)
        950: [60, 3, 102], // oklch(29.1% 0.149 302.717)
    },
    fuchsia: {
        50: [253, 244, 255], // oklch(97.7% 0.017 320.058)
        100: [250, 232, 255], // oklch(95.2% 0.037 318.852)
        200: [246, 207, 255], // oklch(90.3% 0.076 319.62)
        300: [244, 168, 255], // oklch(83.3% 0.145 321.434)
        400: [237, 106, 255], // oklch(74% 0.238 322.16)
        500: [225, 42, 251], // oklch(66.7% 0.295 322.15)
        600: [200, 0, 222], // oklch(59.1% 0.293 322.896)
        700: [168, 0, 183], // oklch(51.8% 0.253 323.949)
        800: [138, 1, 148], // oklch(45.2% 0.211 324.591)
        900: [114, 19, 120], // oklch(40.1% 0.17 325.612)
        950: [75, 0, 79], // oklch(29.3% 0.136 325.661)
    },
    pink: {
        50: [253, 242, 248], // oklch(97.1% 0.014 343.198)
        100: [252, 231, 243], // oklch(94.8% 0.028 342.258)
        200: [252, 206, 232], // oklch(89.9% 0.061 343.231)
        300: [253, 165, 213], // oklch(82.3% 0.12 346.018)
        400: [251, 100, 182], // oklch(71.8% 0.202 349.761)
        500: [246, 51, 154], // oklch(65.6% 0.241 354.308)
        600: [230, 0, 118], // oklch(59.2% 0.249 0.584)
        700: [198, 0, 92], // oklch(52.5% 0.223 3.958)
        800: [163, 0, 76], // oklch(45.9% 0.187 3.815)
        900: [134, 16, 67], // oklch(40.8% 0.153 2.432)
        950: [81, 4, 36], // oklch(28.4% 0.109 3.907)
    },
    rose: {
        50: [255, 241, 242], // oklch(96.9% 0.015 12.422)
        100: [255, 228, 230], // oklch(94.1% 0.03 12.58)
        200: [255, 204, 211], // oklch(89.2% 0.058 10.001)
        300: [255, 161, 173], // oklch(81% 0.117 11.638)
        400: [255, 99, 126], // oklch(71.2% 0.194 13.428)
        500: [255, 32, 86], // oklch(64.5% 0.246 16.439)
        600: [236, 0, 63], // oklch(58.6% 0.253 17.585)
        700: [199, 0, 54], // oklch(51.4% 0.222 16.935)
        800: [165, 0, 54], // oklch(45.5% 0.188 13.697)
        900: [139, 8, 54], // oklch(41% 0.159 10.272)
        950: [77, 2, 24], // oklch(27.1% 0.105 12.094)
    },
};

/** Adjacent surface colors in sRGB (derived from Tailwind CSS v4.3.5) for WCAG 2.2 Contrast Calculations */
export const LIGHT_SURFACE_WHITE = [255, 255, 255]; // #FFFFFF
export const LIGHT_SURFACE_SLATE_50 = TAILWIND_COLOR_RGB.slate[50]; // [248, 250, 252] oklch(98.4% 0.003 247.858)
export const DARK_SURFACE_SLATE_900 = TAILWIND_COLOR_RGB.slate[900]; // [15, 23, 43] oklch(20.8% 0.042 265.755)
export const DARK_SURFACE_SLATE_950 = TAILWIND_COLOR_RGB.slate[950]; // [2, 6, 24] oklch(12.9% 0.042 264.695)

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
        for (const shade of ACCENT_SHADES) {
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
 * Enforce two-way parity:
 * 1. Primary identity is semantic (`id` matched via `file`, `kind`, `token`, `pairedWith`, and optional `contextSnippet`),
 *    NOT `line`, so non-semantic line shifts never cause brittle false failures.
 * 2. `line` is retained on every manifest entry and every discovered occurrence for accurate error location reporting.
 * 3. Every entry in this manifest MUST exist in `src/` and pass its WCAG 2.2 threshold.
 * 4. Every fixed-color `bg-*` + `text-white` or `focus(-visible):ring-*` found in `src/`
 *    MUST consume a unique entry in this manifest (zero unapproved exceptions).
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
    // 2. constants.ts SESSION_ACCENT_COLORS (3 entries)
    {
        id: 'session-accent-morning',
        file: 'src/core/config/constants.ts',
        line: 347,
        kind: 'text-contrast',
        token: 'bg-blue-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Morning shift S legend badge background',
    },
    {
        id: 'session-accent-afternoon',
        file: 'src/core/config/constants.ts',
        line: 348,
        kind: 'text-contrast',
        token: 'bg-orange-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Afternoon shift C legend badge background',
    },
    {
        id: 'session-accent-evening',
        file: 'src/core/config/constants.ts',
        line: 349,
        kind: 'text-contrast',
        token: 'bg-purple-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Evening shift T legend badge background',
    },
    // 3. FilterBar.tsx (1 entry)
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
        line: 103,
        kind: 'text-contrast',
        token: 'bg-red-600',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Recent timetable history 2-step delete confirmation button background',
    },
    {
        id: 'welcome-history-delete-hover',
        file: 'src/views/welcome/WelcomeView.tsx',
        line: 103,
        kind: 'text-contrast',
        token: 'hover:bg-red-700',
        pairedWith: 'text-white',
        minContrast: 4.5,
        purpose: 'Recent timetable history 2-step delete confirmation button hover state',
    },
    {
        id: 'welcome-history-delete-focus',
        file: 'src/views/welcome/WelcomeView.tsx',
        line: 103,
        kind: 'focus-contrast',
        token: 'focus-visible:ring-red-500',
        pairedWith: 'light+dark-surfaces',
        minContrast: 3.0,
        purpose: 'Recent timetable history 2-step delete confirmation button focus ring',
    },
];

/**
 * Parse a 3-channel "R G B" string (e.g. "37 99 235"). Returns null if malformed or out of [0, 255].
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
 * Non-color Tailwind `bg-*` keywords that could precede a number vs `accent` token prefix.
 */
const IGNORED_COLOR_FAMILIES = new Set(['accent', 'opacity']);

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

            // 1. Check raw accent backgrounds paired with text-white
            if (/bg-accent-(400|500|600)(?:\/\d{1,3})?\b/.test(branch) && (hasLightTextWhite || hasDarkTextWhite)) {
                fileErrors.push(
                    `[Text Contrast] ${relFilePath}:${ctx.line} pairs bg-accent-400/500/600 directly with text-white (fails 4.5:1 in themeYellow/themeGreen). Use bg-accent-action and text-accent-on-action.`
                );
            }

            // 2. Check fixed background utilities paired with white text
            if (hasLightTextWhite || hasDarkTextWhite) {
                let bgMatch;
                bgTokenRegex.lastIndex = 0;
                while ((bgMatch = bgTokenRegex.exec(branch)) !== null) {
                    const [fullBgToken, statePrefix, colorFamily, shadeStr, alphaStr] = bgMatch;
                    if (IGNORED_COLOR_FAMILIES.has(colorFamily)) continue;

                    // If this is a dark:bg-* token, it pairs with white text ONLY if dark mode text is white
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

                    // Composite over the worst-case surface for that mode (White/Slate-50 for light, Slate-900/950 for dark)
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

            // 3. Check raw accent focus rings
            if (/(?:dark:)?(?:focus|focus-visible):ring-accent-(400|500|600)(?:\/\d{1,3})?\b/.test(branch)) {
                fileErrors.push(
                    `[Non-Text Focus Contrast] ${relFilePath}:${ctx.line} uses raw focus ring accent shade (fails 3.0:1 in themeYellow/themeGreen). Use focus-visible:ring-accent-focus.`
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
                /\bdark:(?:focus|focus-visible):ring-accent-focus\b/.test(branch);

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
                    // Must pass Light Mode surfaces (#FFFFFF and slate-50) >= 3.0:1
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

                    // If there is no dark:focus(-visible):ring-* override, this same ring also applies in Dark Mode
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
                    // Standalone or paired dark:focus(-visible):ring-* MUST always be checked against Dark Mode surfaces >= 3.0:1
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
 * Primary matching uses semantic identity (`file`, `kind`, `token`, `pairedWith`, and optional `contextSnippet`)
 * rather than `line`, while preserving `line` to report accurate error locations.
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

function parseThemePalettesFromConstants(constantsSource, errors) {
    const palettes = {};
    for (const themeId of THEME_IDS) {
        const blockRegex = new RegExp(`${themeId}\\s*:\\s*\\{([^}]*)\\}`, 'm');
        const match = constantsSource.match(blockRegex);
        if (!match) {
            errors.push(`src/core/config/constants.ts THEME_PALETTES is missing ${themeId} definition.`);
            continue;
        }
        const entries = {};
        const propRegex = /['"]?([a-zA-Z0-9]+)['"]?\s*:\s*['"]([^'"]+)['"]/g;
        let propMatch;
        while ((propMatch = propRegex.exec(match[1])) !== null) {
            entries[propMatch[1]] = propMatch[2].trim();
        }
        palettes[themeId] = entries;
    }
    return palettes;
}

function extractCssBlock(css, selector) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'm');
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

    // 1. Verify Canonical 7-Document Design System Suite & absence of deprecated split docs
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

    // 3. Parse tokens.css, global.css, and constants.ts for parity, WCAG 2.2 contrast, and zero self-reference
    const tokensCss = readFileSafe('src/styles/tokens.css');
    const globalCss = readFileSafe('src/styles/global.css');
    const constantsTs = readFileSafe('src/core/config/constants.ts');

    if (tokensCss && globalCss && constantsTs) {
        detectSelfReferencingCssVars(tokensCss, 'src/styles/tokens.css', errors);
        detectSelfReferencingCssVars(globalCss, 'src/styles/global.css', errors);

        const canonicalPalettes = parseThemePalettesFromConstants(constantsTs, errors);

        const rootBlock = extractCssBlock(tokensCss, ':root');
        if (!rootBlock) {
            errors.push('src/styles/tokens.css is missing :root block.');
        } else {
            const rootVars = parseCssVars(rootBlock);
            const requiredRootTokens = [
                '--font-heading',
                '--font-body',
                '--font-num',
                '--tdy-radius-badge',
                '--tdy-radius-control',
                '--tdy-radius-card',
                '--tdy-radius-dialog',
                '--tdy-shadow-card',
                '--tdy-shadow-card-hover',
                '--tdy-shadow-modal',
                '--accent-focus-light',
                '--accent-focus-dark',
                '--accent-focus',
                '--semantic-success-from',
                '--semantic-success-to',
                '--semantic-warning-from',
                '--semantic-warning-to',
                '--semantic-danger-from',
                '--semantic-danger-to',
                '--semantic-info-from',
                '--semantic-info-to',
                '--semantic-morning-from',
                '--semantic-morning-to',
                '--semantic-afternoon-from',
                '--semantic-afternoon-to',
                '--semantic-evening-from',
                '--semantic-evening-to',
            ];
            for (const token of requiredRootTokens) {
                if (!rootVars[token]) {
                    errors.push(`src/styles/tokens.css :root is missing required token ${token}.`);
                }
            }

            // Verify :root fallback palette matches THEME_PALETTES.themeBlue 1:1 across all 16 tokens
            const bluePalette = canonicalPalettes.themeBlue || {};
            for (const shade of ACCENT_SHADES) {
                const varName = `--accent-${shade}`;
                if (!rootVars[varName]) {
                    errors.push(`src/styles/tokens.css :root is missing fallback ${varName}.`);
                } else if (rootVars[varName] !== bluePalette[shade]) {
                    errors.push(
                        `Root fallback palette mismatch for ${varName}: :root has "${rootVars[varName]}" vs THEME_PALETTES.themeBlue "${bluePalette[shade]}".`
                    );
                }
            }
            const rootTokenParityMap = {
                '--accent-action-bg': 'actionBg',
                '--accent-action-hover': 'actionHover',
                '--accent-on-action': 'onAction',
                '--accent-focus-light': 'focusLight',
                '--accent-focus-dark': 'focusDark',
            };
            for (const [cssVar, paletteKey] of Object.entries(rootTokenParityMap)) {
                if (!rootVars[cssVar]) {
                    errors.push(`src/styles/tokens.css :root is missing fallback ${cssVar}.`);
                } else if (rootVars[cssVar] !== bluePalette[paletteKey]) {
                    errors.push(
                        `Root fallback palette mismatch for ${cssVar}: :root has "${rootVars[cssVar]}" vs THEME_PALETTES.themeBlue "${bluePalette[paletteKey]}".`
                    );
                }
            }
            if (rootVars['--accent-focus'] !== 'var(--accent-focus-light)') {
                errors.push('src/styles/tokens.css :root must set --accent-focus: var(--accent-focus-light);');
            }
        }

        // Verify Dark Mode focus ring switch rule in tokens.css
        if (!tokensCss.includes('--accent-focus: var(--accent-focus-dark);')) {
            errors.push('src/styles/tokens.css is missing dark-mode focus token switch (--accent-focus: var(--accent-focus-dark);).');
        }

        // Verify each of the 7 themes individually against THEME_PALETTES and WCAG 2.2 thresholds
        for (const themeId of THEME_IDS) {
            if (!constantsTs.includes(`id: '${themeId}'`)) {
                errors.push(`src/core/config/constants.ts THEMES array is missing ${themeId}.`);
            }

            const block = extractCssBlock(tokensCss, `[data-accent="${themeId}"]`);
            if (!block) {
                errors.push(`src/styles/tokens.css is missing [data-accent="${themeId}"] block.`);
                continue;
            }
            const themeVars = parseCssVars(block);
            const expectedPalette = canonicalPalettes[themeId] || {};

            for (const shade of ACCENT_SHADES) {
                const varName = `--accent-${shade}`;
                const rawVal = themeVars[varName];
                if (!rawVal) {
                    errors.push(`[data-accent="${themeId}"] is missing ${varName}.`);
                } else if (!parseRgbChannels(rawVal)) {
                    errors.push(`[data-accent="${themeId}"] ${varName}="${rawVal}" is not a valid 3-channel RGB string (0-255).`);
                } else if (expectedPalette[shade] !== rawVal) {
                    errors.push(
                        `Palette parity mismatch in ${themeId} ${varName}: tokens.css has "${rawVal}" vs constants.ts THEME_PALETTES "${expectedPalette[shade]}".`
                    );
                }
            }

            const parsedAction = {};
            for (const actionToken of ACTION_TOKENS) {
                const rawVal = themeVars[actionToken];
                if (!rawVal) {
                    errors.push(`[data-accent="${themeId}"] is missing ${actionToken}.`);
                    continue;
                }
                const rgb = parseRgbChannels(rawVal);
                if (!rgb) {
                    errors.push(
                        `[data-accent="${themeId}"] ${actionToken}="${rawVal}" is not a valid 3-channel RGB string (0-255). Contrast check cannot be skipped.`
                    );
                    continue;
                }
                parsedAction[actionToken] = rgb;
            }

            const actionParityMap = {
                '--accent-action-bg': 'actionBg',
                '--accent-action-hover': 'actionHover',
                '--accent-on-action': 'onAction',
            };
            for (const [cssVar, paletteKey] of Object.entries(actionParityMap)) {
                if (themeVars[cssVar] && expectedPalette[paletteKey] !== themeVars[cssVar]) {
                    errors.push(
                        `Palette parity mismatch in ${themeId} ${cssVar}: tokens.css has "${themeVars[cssVar]}" vs constants.ts "${expectedPalette[paletteKey]}".`
                    );
                }
            }

            const bgRgb = parsedAction['--accent-action-bg'];
            const hoverRgb = parsedAction['--accent-action-hover'];
            const onRgb = parsedAction['--accent-on-action'];

            if (bgRgb && onRgb) {
                const ratio = getContrastRatio(bgRgb, onRgb);
                if (ratio < 4.5) {
                    errors.push(
                        `WCAG 2.2 AA Contrast Failure in ${themeId}: --accent-action-bg vs --accent-on-action is ${ratio.toFixed(2)}:1 (< 4.5:1).`
                    );
                }
            }
            if (hoverRgb && onRgb) {
                const hoverRatio = getContrastRatio(hoverRgb, onRgb);
                if (hoverRatio < 4.5) {
                    errors.push(
                        `WCAG 2.2 AA Contrast Failure in ${themeId}: --accent-action-hover vs --accent-on-action is ${hoverRatio.toFixed(2)}:1 (< 4.5:1).`
                    );
                }
            }

            const parsedFocus = {};
            for (const focusToken of FOCUS_TOKENS) {
                const rawVal = themeVars[focusToken];
                if (!rawVal) {
                    errors.push(`[data-accent="${themeId}"] is missing ${focusToken}.`);
                    continue;
                }
                const rgb = parseRgbChannels(rawVal);
                if (!rgb) {
                    errors.push(
                        `[data-accent="${themeId}"] ${focusToken}="${rawVal}" is not a valid 3-channel RGB string (0-255).`
                    );
                    continue;
                }
                parsedFocus[focusToken] = rgb;
            }

            if (themeVars['--accent-focus'] !== 'var(--accent-focus-light)') {
                errors.push(`[data-accent="${themeId}"] must set --accent-focus: var(--accent-focus-light);`);
            }

            const focusParityMap = {
                '--accent-focus-light': 'focusLight',
                '--accent-focus-dark': 'focusDark',
            };
            for (const [cssVar, paletteKey] of Object.entries(focusParityMap)) {
                if (themeVars[cssVar] && expectedPalette[paletteKey] !== themeVars[cssVar]) {
                    errors.push(
                        `Palette parity mismatch in ${themeId} ${cssVar}: tokens.css has "${themeVars[cssVar]}" vs constants.ts "${expectedPalette[paletteKey]}".`
                    );
                }
            }

            if (parsedFocus['--accent-focus-light']) {
                const ratioWhite = getContrastRatio(parsedFocus['--accent-focus-light'], LIGHT_SURFACE_WHITE);
                const ratioSlate50 = getContrastRatio(parsedFocus['--accent-focus-light'], LIGHT_SURFACE_SLATE_50);
                if (ratioWhite < 3.0 || ratioSlate50 < 3.0) {
                    errors.push(
                        `WCAG 2.2 SC 1.4.11 Focus Contrast Failure in ${themeId} (Light Mode): --accent-focus-light vs white=${ratioWhite.toFixed(2)}:1, slate-50=${ratioSlate50.toFixed(2)}:1 (< 3.0:1).`
                    );
                }
            }

            if (parsedFocus['--accent-focus-dark']) {
                const ratioSlate900 = getContrastRatio(parsedFocus['--accent-focus-dark'], DARK_SURFACE_SLATE_900);
                const ratioSlate950 = getContrastRatio(parsedFocus['--accent-focus-dark'], DARK_SURFACE_SLATE_950);
                if (ratioSlate900 < 3.0 || ratioSlate950 < 3.0) {
                    errors.push(
                        `WCAG 2.2 SC 1.4.11 Focus Contrast Failure in ${themeId} (Dark Mode): --accent-focus-dark vs slate-900=${ratioSlate900.toFixed(2)}:1, slate-950=${ratioSlate950.toFixed(2)}:1 (< 3.0:1).`
                    );
                }
            }

            for (const varName of Object.keys(themeVars)) {
                if (varName.startsWith('--semantic-')) {
                    errors.push(
                        `[data-accent="${themeId}"] mutates fixed semantic/domain token ${varName}. Status and Domain colors must remain stable across themes.`
                    );
                }
            }
        }

        // 4. Verify global.css @theme inline wiring
        if (!globalCss.includes('@custom-variant dark (&:where(.dark, .dark *));')) {
            errors.push('src/styles/global.css is missing mandatory Tailwind v4 @custom-variant dark directive.');
        }
        if (!globalCss.includes('@theme inline')) {
            errors.push('src/styles/global.css must use "@theme inline" when bridging CSS variables into Tailwind v4.');
        }

        for (const shade of ACCENT_SHADES) {
            if (!globalCss.includes(`--color-accent-${shade}: rgb(var(--accent-${shade}));`)) {
                errors.push(`src/styles/global.css @theme inline block is missing --color-accent-${shade} registration.`);
            }
        }

        const requiredGlobalWiring = [
            '--color-accent-action: rgb(var(--accent-action-bg));',
            '--color-accent-action-hover: rgb(var(--accent-action-hover));',
            '--color-accent-on-action: rgb(var(--accent-on-action));',
            '--color-accent-focus: rgb(var(--accent-focus));',
            '--radius-badge: var(--tdy-radius-badge);',
            '--radius-control: var(--tdy-radius-control);',
            '--radius-card: var(--tdy-radius-card);',
            '--radius-dialog: var(--tdy-radius-dialog);',
            '--radius-sm: var(--tdy-radius-badge);',
            '--radius-md: var(--tdy-radius-control);',
            '--radius-lg: var(--tdy-radius-control);',
            '--radius-xl: var(--tdy-radius-control);',
            '--radius-2xl: var(--tdy-radius-card);',
            '--radius-3xl: var(--tdy-radius-dialog);',
            '--shadow-card: var(--tdy-shadow-card);',
            '--shadow-card-hover: var(--tdy-shadow-card-hover);',
            '--shadow-modal: var(--tdy-shadow-modal);',
            'font-family: var(--font-body);',
            'font-family: var(--font-heading);',
            'font-family: var(--font-num);',
        ];
        for (const snippet of requiredGlobalWiring) {
            if (!globalCss.includes(snippet)) {
                errors.push(`src/styles/global.css is missing wired token rule: "${snippet}"`);
            }
        }
    }

    // 5. Compiled CSS Runtime Selector & Declaration Check via PostCSS + @tailwindcss/postcss
    try {
        const globalCssPath = path.join(rootDir, 'src/styles/global.css');
        const rawGlobalCss = fs.readFileSync(globalCssPath, 'utf8');
        const result = await postcss([tailwindcssPostcss()]).process(rawGlobalCss, {
            from: globalCssPath,
        });
        const compiledCss = result.css;

        detectSelfReferencingCssVars(compiledCss, 'compiled global.css output', errors);

        const expectedCompiledSnippets = [
            { label: '.rounded-badge utility', pattern: /\.rounded-badge\s*\{[^}]*border-radius:\s*var\(--tdy-radius-badge\)/ },
            { label: '.rounded-control utility', pattern: /\.rounded-control\s*\{[^}]*border-radius:\s*var\(--tdy-radius-control\)/ },
            { label: '.rounded-card utility', pattern: /\.rounded-card\s*\{[^}]*border-radius:\s*var\(--tdy-radius-card\)/ },
            { label: '.rounded-dialog utility', pattern: /\.rounded-dialog\s*\{[^}]*border-radius:\s*var\(--tdy-radius-dialog\)/ },
            { label: '.shadow-card utility', pattern: /\.shadow-card\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-card\)/ },
            { label: '.hover:shadow-card-hover utility', pattern: /\.hover\\:shadow-card-hover:hover\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-card-hover\)/ },
            { label: '.shadow-modal utility', pattern: /\.shadow-modal\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-modal\)/ },
            { label: '.bg-accent-action utility', pattern: /\.bg-accent-action\s*\{[^}]*background-color:\s*rgb\(var\(--accent-action-bg\)\)/ },
            { label: '.hover:bg-accent-action-hover utility', pattern: /\.hover\\:bg-accent-action-hover:hover\s*\{[^}]*background-color:\s*rgb\(var\(--accent-action-hover\)\)/ },
            { label: '.text-accent-on-action utility', pattern: /\.text-accent-on-action\s*\{[^}]*color:\s*rgb\(var\(--accent-on-action\)\)/ },
            { label: '.focus-visible:ring-accent-focus selector', pattern: /\.focus-visible\\:ring-accent-focus:focus-visible\s*\{[^}]*--tw-ring-color:\s*rgb\(var\(--accent-focus\)\)/ },
            { label: '.focus:ring-accent-focus selector', pattern: /\.focus\\:ring-accent-focus:focus\s*\{[^}]*--tw-ring-color:\s*rgb\(var\(--accent-focus\)\)/ },
        ];
        for (const { label, pattern } of expectedCompiledSnippets) {
            if (!pattern.test(compiledCss)) {
                errors.push(`Compiled CSS verification failed: ${label} did not compile to expected selector & token binding.`);
            }
        }
    } catch (compileErr) {
        errors.push(`Failed to compile src/styles/global.css via PostCSS: ${compileErr instanceof Error ? compileErr.message : String(compileErr)}`);
    }

    // 6. Verify Component Alignment (Button, Card, Badge, ConfirmModal)
    const buttonTsx = readFileSafe('src/ui/primitives/Button.tsx');
    if (buttonTsx) {
        if (!buttonTsx.includes('bg-accent-action')) {
            errors.push('src/ui/primitives/Button.tsx primary variant must use bg-accent-action for WCAG compliance.');
        }
        if (!buttonTsx.includes('focus-visible:ring-accent-focus')) {
            errors.push('src/ui/primitives/Button.tsx must use focus-visible:ring-accent-focus for WCAG 2.2 SC 1.4.11 focus ring contrast.');
        }
    }

    const cardTsx = readFileSafe('src/ui/primitives/Card.tsx');
    if (cardTsx && (!cardTsx.includes('shadow-card') || !cardTsx.includes('rounded-card'))) {
        errors.push('src/ui/primitives/Card.tsx must use wired shadow-card and rounded-card utilities.');
    }

    const badgeTsx = readFileSafe('src/ui/primitives/Badge.tsx');
    if (badgeTsx && !badgeTsx.includes('showDot ?? dot ?? Boolean(dotColors)')) {
        errors.push('src/ui/primitives/Badge.tsx must allow explicit dot={false} / showDot={false} override.');
    }

    const confirmModalTsx = readFileSafe('src/ui/primitives/ConfirmModal.tsx');
    if (confirmModalTsx && (!confirmModalTsx.includes('rounded-dialog') || !confirmModalTsx.includes('rounded-control'))) {
        errors.push('src/ui/primitives/ConfirmModal.tsx must use rounded-dialog on container and rounded-control on buttons.');
    }

    // 7. Walk `src/` for 3-Tier Semantic & Fixed-Color Contrast + Two-Way Manifest Verification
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
                const { errors: fileErrors, discoveredExceptions } = scanFileContentForContrast(sourceText, rel);
                errors.push(...fileErrors);
                allDiscoveredExceptions.push(...discoveredExceptions);
            }
        }
    }
    walkDirForContrast(path.join(rootDir, 'src'));

    // Enforce two-way parity with SEMANTIC_COLOR_EXCEPTIONS manifest
    const manifestErrors = verifySemanticExceptionsManifest(allDiscoveredExceptions, SEMANTIC_COLOR_EXCEPTIONS);
    errors.push(...manifestErrors);

    // 8. Verify Critical Path No-Barrel Guardrail on main.tsx, App.tsx, router.tsx, AppLayout.tsx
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
        console.error(`❌ Design System & Runtime Integrity Check Failed (${errors.length} issue(s)):`);
        for (const err of errors) {
            console.error(`   - ${err}`);
        }
        process.exit(1);
    } else {
        console.log(
            `✅ Design System & Runtime Integrity Check Passed: ${CANONICAL_DOCS.length} canonical docs, :root + ${THEME_IDS.length} themes × 16 palette/action/focus tokens, ${TAILWIND_COLOR_FAMILIES.length} Tailwind v${TAILWIND_VERSION} color families (286 OKLCH->sRGB shades), ${discoveredExceptions.length}/${SEMANTIC_COLOR_EXCEPTIONS.length} manifest-verified semantic fixed-color exceptions, compiled PostCSS selector rules, zero self-references, and component guardrails verified.`
        );
    }
}
