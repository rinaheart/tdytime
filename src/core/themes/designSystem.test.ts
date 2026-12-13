/**
 * Unit & Compiled CSS Runtime Tests for Design System vNext Integrity, WCAG 2.2 Contrast & Scanner Fixtures — TdyTime
 * Run via: npm test -- src/core/themes/designSystem.test.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { render } from '@testing-library/react';
import postcss from 'postcss';
import tailwindcssPostcss from '@tailwindcss/postcss';
import tailwindColors from 'tailwindcss/colors';
import { describe, it, expect } from 'vitest';
import {
    BRAND_HEX,
    BRAND_PALETTE,
    NEUTRAL_PALETTE,
    PERIOD_TIMES,
    PERIOD_TIMES_TH,
    getPeriodTimes,
} from '../config/constants';
import Badge from '../../ui/primitives/Badge';
import {
    BRAND_SHADES,
    CANONICAL_DOCS,
    LIGHT_SURFACE_WHITE,
    LIGHT_SURFACE_BG,
    DARK_SURFACE_CARD,
    DARK_SURFACE_BG,
    TAILWIND_VERSION,
    TAILWIND_COLOR_FAMILIES,
    TAILWIND_COLOR_RGB,
    SEMANTIC_COLOR_EXCEPTIONS,
    oklchToSrgb,
    getContrastRatio,
    scanFileContentForContrast,
    verifySemanticExceptionsManifest,
    verifyTailwindPaletteParity,
    runDesignSystemAudit,
} from '../../../scripts/check-design-system.mjs';

function parseRgb(rgbStr: string): [number, number, number] {
    const parts = rgbStr.trim().split(/\s+/).map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        throw new Error(`Invalid 3-channel RGB string: "${rgbStr}"`);
    }
    return [parts[0], parts[1], parts[2]];
}

describe('Design System vNext Brand Palette, WCAG 2.2 Contrast & Compiled CSS Runtime Integrity', () => {
    it('enforces single Cobalt Contrast (#0A3EC9) brand identity, 9 canonical docs, and complete removal of legacy 7-accent-theme files', () => {
        expect(BRAND_HEX).toBe('#0A3EC9');
        expect(BRAND_PALETTE['600']).toBe('10 62 201');
        expect(BRAND_PALETTE['500']).toBe('29 78 216');
        expect(BRAND_PALETTE['400']).toBe('96 165 250');
        expect(NEUTRAL_PALETTE.light.background).toBe('248 250 252');
        expect(NEUTRAL_PALETTE.light.surface).toBe('255 255 255');
        expect(NEUTRAL_PALETTE.light.border).toBe('203 213 225');
        expect(NEUTRAL_PALETTE.light.textSecondary).toBe('51 65 85');
        expect(NEUTRAL_PALETTE.dark.background).toBe('11 18 32');
        expect(NEUTRAL_PALETTE.dark.surface).toBe('17 28 46');

        expect(CANONICAL_DOCS).toHaveLength(9);
        expect(fs.existsSync(path.resolve(process.cwd(), 'src/core/themes/theme.registry.ts'))).toBe(false);
        expect(fs.existsSync(path.resolve(process.cwd(), 'src/ui/composites/ThemePicker.tsx'))).toBe(false);
    });

    it('enforces 1:1 parity between BRAND_PALETTE/NEUTRAL_PALETTE and tokens.css (:root Light + .dark), zero [data-accent] selectors, and WCAG 2.2 AA & SC 1.4.11 contrast', () => {
        const tokensPath = path.resolve(process.cwd(), 'src/styles/tokens.css');
        const tokensCss = fs.readFileSync(tokensPath, 'utf8');

        expect(tokensCss).not.toContain('[data-accent=');

        const rootMatch = tokensCss.match(/^:root\s*\{([^}]*)\}/m);
        const darkMatch = tokensCss.match(/^\.dark\s*\{([^}]*)\}/m);
        expect(rootMatch).not.toBeNull();
        expect(darkMatch).not.toBeNull();

        const rootBlock = rootMatch![1];
        const darkBlock = darkMatch![1];

        for (const shade of BRAND_SHADES as Array<keyof typeof BRAND_PALETTE>) {
            const match = rootBlock.match(new RegExp(`--brand-${shade}:\\s*([0-9\\s]+);`));
            expect(match, `:root missing --brand-${shade}`).not.toBeNull();
            expect(match![1].trim()).toBe(BRAND_PALETTE[shade]);
        }

        expect(rootBlock).toContain('--tdy-shadow-card: none;');
        expect(rootBlock).toContain('--brand: var(--brand-600);');
        expect(rootBlock).toContain('--brand-action-bg: var(--brand-600);');
        expect(rootBlock).toContain('--brand-action-hover: var(--brand-700);');
        expect(rootBlock).toContain('--focus: var(--brand-600);');

        expect(darkBlock).toContain('--brand: var(--brand-400);');
        expect(darkBlock).toContain('--brand-action-bg: var(--brand-500);');
        expect(darkBlock).toContain('--brand-action-hover: var(--brand-600);');
        expect(darkBlock).toContain('--focus: var(--brand-400);');

        // WCAG 2.2 AA (>= 4.5:1) Primary Actions & Brand Emphasis
        const onAction = parseRgb(BRAND_PALETTE.onAction);
        const lightActionBg = parseRgb(BRAND_PALETTE.lightActionBg);
        const lightActionHover = parseRgb(BRAND_PALETTE.lightActionHover);
        const darkActionBg = parseRgb(BRAND_PALETTE.darkActionBg);
        const darkActionHover = parseRgb(BRAND_PALETTE.darkActionHover);

        expect(getContrastRatio(lightActionBg, onAction)).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(lightActionHover, onAction)).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(darkActionBg, onAction)).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(darkActionHover, onAction)).toBeGreaterThanOrEqual(4.5);

        // WCAG 2.2 SC 1.4.11 (>= 3.0:1) Focus Rings in Light & Dark Modes
        const lightFocus = parseRgb(BRAND_PALETTE.focusLight);
        const darkFocus = parseRgb(BRAND_PALETTE.focusDark);

        expect(getContrastRatio(lightFocus, LIGHT_SURFACE_WHITE)).toBeGreaterThanOrEqual(3.0);
        expect(getContrastRatio(lightFocus, LIGHT_SURFACE_BG)).toBeGreaterThanOrEqual(3.0);
        expect(getContrastRatio(darkFocus, DARK_SURFACE_CARD)).toBeGreaterThanOrEqual(3.0);
        expect(getContrastRatio(darkFocus, DARK_SURFACE_BG)).toBeGreaterThanOrEqual(3.0);

        // Neutral Text Hierarchy (>= 4.5:1 on both surface and canvas in Light & Dark)
        for (const key of ['textPrimary', 'textSecondary', 'textMuted'] as const) {
            const lightText = parseRgb(NEUTRAL_PALETTE.light[key]);
            expect(getContrastRatio(lightText, LIGHT_SURFACE_WHITE)).toBeGreaterThanOrEqual(4.5);
            expect(getContrastRatio(lightText, LIGHT_SURFACE_BG)).toBeGreaterThanOrEqual(4.5);

            const darkText = parseRgb(NEUTRAL_PALETTE.dark[key]);
            expect(getContrastRatio(darkText, DARK_SURFACE_CARD)).toBeGreaterThanOrEqual(4.5);
            expect(getContrastRatio(darkText, DARK_SURFACE_BG)).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('synchronizes TAILWIND_COLOR_RGB with locked Tailwind CSS v4.3.5 across all 26 color families × 11 shades (286 OKLCH->sRGB tokens, including mauve, olive, mist, taupe)', () => {
        const lockJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package-lock.json'), 'utf8'));
        const twPkgJson = JSON.parse(
            fs.readFileSync(path.resolve(process.cwd(), 'node_modules/tailwindcss/package.json'), 'utf8')
        );
        const twThemeCss = fs.readFileSync(
            path.resolve(process.cwd(), 'node_modules/tailwindcss/theme.css'),
            'utf8'
        );

        expect(TAILWIND_VERSION).toBe('4.3.5');
        expect(lockJson.packages['node_modules/tailwindcss'].version).toBe('4.3.5');
        expect(twPkgJson.version).toBe('4.3.5');

        const expectedFamilies = [
            'slate', 'gray', 'zinc', 'neutral', 'stone',
            'mauve', 'olive', 'mist', 'taupe',
            'red', 'orange', 'amber', 'yellow', 'lime',
            'green', 'emerald', 'teal', 'cyan', 'sky',
            'blue', 'indigo', 'violet', 'purple', 'fuchsia',
            'pink', 'rose',
        ];
        expect(TAILWIND_COLOR_FAMILIES).toHaveLength(26);
        expect(Object.keys(TAILWIND_COLOR_RGB)).toEqual(expectedFamilies);

        const expectedShades = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
        const colorsRecord = tailwindColors as unknown as Record<string, Record<string, string>>;

        for (const family of expectedFamilies) {
            const shadesObj = TAILWIND_COLOR_RGB[family as keyof typeof TAILWIND_COLOR_RGB];
            const officialFamilyOklch = colorsRecord[family];
            expect(officialFamilyOklch, `tailwindcss/colors missing ${family}`).toBeDefined();
            expect(Object.keys(shadesObj)).toEqual(expectedShades);

            for (const shade of expectedShades) {
                const rgb = shadesObj[Number(shade) as keyof typeof shadesObj];
                const oklchFromColorsPkg = officialFamilyOklch[shade];
                expect(oklchFromColorsPkg).toMatch(/^oklch\(/);
                expect(twThemeCss).toContain(`--color-${family}-${shade}: ${oklchFromColorsPkg};`);

                const expectedSrgb = oklchToSrgb(oklchFromColorsPkg);
                expect(rgb, `Mismatch on ${family}-${shade} (${oklchFromColorsPkg})`).toEqual(expectedSrgb);
            }
        }

        expect(verifyTailwindPaletteParity([])).toEqual([]);

        expect(TAILWIND_COLOR_RGB.indigo[500]).toEqual([97, 95, 255]);
        expect(TAILWIND_COLOR_RGB.pink[700]).toEqual([198, 0, 92]);
        expect(TAILWIND_COLOR_RGB.slate[900]).toEqual([15, 23, 43]);
    });

    it('accepts valid Tailwind v4.3.5 contrast cases (bg-indigo-500 + text-white and dark:focus-visible:ring-pink-700) without false-positive contrast errors', () => {
        const positiveIndigoFixture = `
            export const ValidIndigoButton = () => (
                <button className="px-4 py-2 bg-indigo-500 text-white rounded-control">
                    Save Changes
                </button>
            );
        `;
        const indigoRes = scanFileContentForContrast(positiveIndigoFixture, 'src/fixtures/ValidIndigo.tsx');
        expect(indigoRes.errors).toEqual([]);
        expect(indigoRes.discoveredExceptions).toHaveLength(1);
        expect(indigoRes.discoveredExceptions[0].token).toBe('bg-indigo-500');
        expect(indigoRes.discoveredExceptions[0].ratio).toBeGreaterThanOrEqual(4.5);

        const positivePinkDarkFocusFixture = `
            export const ValidPinkDarkFocusButton = () => (
                <button className="focus-visible:ring-focus dark:focus-visible:ring-pink-700">
                    Focus Me
                </button>
            );
        `;
        const pinkRes = scanFileContentForContrast(positivePinkDarkFocusFixture, 'src/fixtures/ValidPinkFocus.tsx');
        expect(pinkRes.errors).toEqual([]);
        expect(pinkRes.discoveredExceptions).toHaveLength(1);
        expect(pinkRes.discoveredExceptions[0].token).toBe('dark:focus-visible:ring-pink-700');
        expect(pinkRes.discoveredExceptions[0].ratio).toBeGreaterThanOrEqual(3.0);
    });

    it('verifies two-way parity of all 27 canonical SEMANTIC_COLOR_EXCEPTIONS against the live codebase and line-number invariance', async () => {
        expect(SEMANTIC_COLOR_EXCEPTIONS).toHaveLength(27);
        const auditResult = await runDesignSystemAudit();
        expect(auditResult.ok).toBe(true);
        expect(auditResult.errors).toEqual([]);
        expect(auditResult.discoveredExceptions).toHaveLength(SEMANTIC_COLOR_EXCEPTIONS.length);

        const shiftedExceptions = auditResult.discoveredExceptions.map((item) => ({
            ...item,
            line: item.line + 250,
        }));
        expect(verifySemanticExceptionsManifest(shiftedExceptions, SEMANTIC_COLOR_EXCEPTIONS)).toEqual([]);

        const withExtraUnregistered = [
            ...shiftedExceptions,
            {
                file: 'src/ui/primitives/Toast.tsx',
                line: 888,
                kind: 'text-contrast',
                token: 'bg-slate-900',
                pairedWith: 'text-white',
                ratio: 17.83,
                context: 'bg-slate-900 text-white',
            },
        ];
        const extraErrors = verifySemanticExceptionsManifest(withExtraUnregistered, SEMANTIC_COLOR_EXCEPTIONS);
        expect(extraErrors).toHaveLength(1);
        expect(extraErrors[0]).toContain('[Unregistered Semantic Exception] src/ui/primitives/Toast.tsx:888');
    });

    it('catches intentional WCAG contrast & manifest violations across multi-line JSX, both bg/text object property orders, all 26 Tailwind families, low-contrast brand shades, dark focus rings, hover/dark bg states, opacity modifiers, and unknown color names', () => {
        const multiLineTextViolation = `
            export const BadMultiLineButton = () => (
                <button
                    className="
                        px-4 py-2
                        bg-amber-600
                        rounded-control
                        text-white
                    "
                >
                    Confirm
                </button>
            );
        `;
        const res1 = scanFileContentForContrast(multiLineTextViolation, 'src/fixtures/MultiLine.tsx');
        expect(res1.errors.some((e) => e.includes('[Text Contrast Failure]') && e.includes('bg-amber-600'))).toBe(true);

        const bothOrdersObjectViolation = `
            export const BAD_BADGE_CONFIGS = {
                bgFirst: {
                    label: 'Bg First',
                    bg: 'bg-amber-500',
                    text: 'text-white',
                },
                textFirst: {
                    text: 'text-white',
                    label: 'Text First',
                    bg: 'bg-lime-500',
                },
            };
        `;
        const resObj = scanFileContentForContrast(bothOrdersObjectViolation, 'src/fixtures/ObjectOrder.ts');
        expect(resObj.errors.some((e) => e.includes('[Text Contrast Failure]') && e.includes('bg-amber-500'))).toBe(true);
        expect(resObj.errors.some((e) => e.includes('[Text Contrast Failure]') && e.includes('bg-lime-500'))).toBe(true);

        const newFamiliesViolation = `
            export const BadNewFamilies = ({ mode }: { mode: string }) => (
                <div
                    className={\`p-2 text-white \${
                        mode === 'a'
                            ? 'bg-mauve-400'
                            : mode === 'b'
                            ? 'bg-olive-400'
                            : mode === 'c'
                            ? 'bg-mist-400'
                            : mode === 'd'
                            ? 'bg-taupe-400'
                            : mode === 'e'
                            ? 'bg-lime-500'
                            : mode === 'f'
                            ? 'bg-fuchsia-400'
                            : 'bg-zinc-400'
                    }\`}
                />
            );
        `;
        const res2 = scanFileContentForContrast(newFamiliesViolation, 'src/fixtures/NewFamilies.tsx');
        expect(res2.errors.some((e) => e.includes('bg-mauve-400'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-olive-400'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-mist-400'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-taupe-400'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-lime-500'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-fuchsia-400'))).toBe(true);
        expect(res2.errors.some((e) => e.includes('bg-zinc-400'))).toBe(true);

        // Fail-closed unknown color family & low-contrast brand shade paired with white text
        const unknownAndLowBrandFixture = `
            export const UnknownColor = () => (
                <>
                    <button className="bg-unicorn-500 text-white focus-visible:ring-custom-400">Test</button>
                    <button className="bg-brand-400 text-white focus-visible:ring-brand-600">Low Contrast Brand</button>
                </>
            );
        `;
        const res3 = scanFileContentForContrast(unknownAndLowBrandFixture, 'src/fixtures/UnknownColor.tsx');
        expect(res3.errors.some((e) => e.includes('[Fail-Closed Color Lookup]') && e.includes('bg-unicorn-500'))).toBe(true);
        expect(res3.errors.some((e) => e.includes('[Fail-Closed Color Lookup]') && e.includes('focus-visible:ring-custom-400'))).toBe(true);
        expect(res3.errors.some((e) => e.includes('[Text Contrast]') && e.includes('bg-brand-action'))).toBe(true);
        expect(res3.errors.some((e) => e.includes('[Non-Text Focus Contrast]') && e.includes('focus-visible:ring-focus'))).toBe(true);

        const darkFocusViolation = `
            export const BadDarkFocus = () => (
                <>
                    <button className="focus-visible:ring-focus dark:focus-visible:ring-amber-900" />
                    <button className="focus-visible:ring-slate-700" />
                </>
            );
        `;
        const res4 = scanFileContentForContrast(darkFocusViolation, 'src/fixtures/DarkFocus.tsx');
        expect(
            res4.errors.some(
                (e) => e.includes('[Non-Text Focus Contrast Failure]') && e.includes('dark:focus-visible:ring-amber-900')
            )
        ).toBe(true);
        expect(
            res4.errors.some(
                (e) => e.includes('[Non-Text Focus Contrast Failure]') && e.includes('focus-visible:ring-slate-700')
            )
        ).toBe(true);

        const hoverAndDarkBgViolation = `
            export const BadHoverDarkBg = () => (
                <button className="bg-amber-700 hover:bg-amber-500 dark:bg-stone-400 text-white">Action</button>
            );
        `;
        const res5 = scanFileContentForContrast(hoverAndDarkBgViolation, 'src/fixtures/HoverDarkBg.tsx');
        expect(res5.errors.some((e) => e.includes('hover:bg-amber-500'))).toBe(true);
        expect(res5.errors.some((e) => e.includes('dark:bg-stone-400'))).toBe(true);

        const opacityViolation = `
            export const BadOpacity = () => (
                <button className="bg-red-600/50 text-white focus-visible:ring-red-600/40">Translucent</button>
            );
        `;
        const res6 = scanFileContentForContrast(opacityViolation, 'src/fixtures/Opacity.tsx');
        expect(res6.errors.some((e) => e.includes('bg-red-600/50'))).toBe(true);
        expect(res6.errors.some((e) => e.includes('focus-visible:ring-red-600/40'))).toBe(true);

        const unregisteredValidException = `
            export const UnregisteredValid = () => (
                <button className="bg-emerald-800 text-white">Valid Contrast But Unregistered</button>
            );
        `;
        const res7 = scanFileContentForContrast(unregisteredValidException, 'src/fixtures/Unregistered.tsx');
        expect(res7.errors).toEqual([]);
        expect(res7.discoveredExceptions).toHaveLength(1);

        const manifestCheck = verifySemanticExceptionsManifest(res7.discoveredExceptions, SEMANTIC_COLOR_EXCEPTIONS);
        expect(manifestCheck.some((e) => e.includes('[Unregistered Semantic Exception]') && e.includes('src/fixtures/Unregistered.tsx:3') && e.includes('bg-emerald-800'))).toBe(true);
        expect(manifestCheck.some((e) => e.includes('[Stale Semantic Exception Manifest Entry]') && e.includes('src/app/PWAUpdateHandler.tsx:503'))).toBe(true);
    });

    it('compiles global.css via PostCSS + @tailwindcss/postcss with zero self-referencing variables and exact vNext semantic utility bindings', async () => {
        const globalCssPath = path.resolve(process.cwd(), 'src/styles/global.css');
        const rawCss = fs.readFileSync(globalCssPath, 'utf8');

        // Test-only @source inline verifies that Cobalt Contrast utility classes compile cleanly
        const testCss = `${rawCss}\n@source inline("bg-background bg-surface bg-brand-action hover:bg-brand-action-hover text-brand-on-action focus-visible:ring-focus rounded-container shadow-dropdown font-mono");\n`;
        const result = await postcss([tailwindcssPostcss()]).process(testCss, {
            from: globalCssPath,
        });
        const compiled = result.css;

        const selfRefRegex = /(--[a-zA-Z0-9-]+)\s*:\s*var\(\s*\1\s*\)/g;
        expect(compiled.match(selfRefRegex)).toBeNull();

        expect(compiled).toMatch(/\.rounded-badge(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-badge\)/);
        expect(compiled).toMatch(/\.rounded-control(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-control\)/);
        expect(compiled).toMatch(/\.rounded-container(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-container\)/);
        expect(compiled).toMatch(/\.rounded-dialog(?:\s*,[^{]*)?\s*\{[^}]*border-radius:\s*var\(--tdy-radius-dialog\)/);

        expect(compiled).toMatch(/\.shadow-dropdown(?:\s*,[^{]*)?\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-dropdown\)/);
        expect(compiled).toMatch(/\.shadow-modal(?:\s*,[^{]*)?\s*\{[^}]*--tw-shadow:\s*var\(--tdy-shadow-modal\)/);

        expect(compiled).toMatch(/\.bg-background(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--background\)\)/);
        expect(compiled).toMatch(/\.bg-surface(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--surface\)\)/);
        expect(compiled).toMatch(/\.bg-brand-action(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--brand-action-bg\)\)/);
        expect(compiled).toMatch(/\.hover\\:bg-brand-action-hover:hover(?:\s*,[^{]*)?\s*\{[^}]*background-color:\s*rgb\(var\(--brand-action-hover\)\)/);
        expect(compiled).toMatch(/\.text-brand-on-action(?:\s*,[^{]*)?\s*\{[^}]*color:\s*rgb\(var\(--brand-on-action\)\)/);
        expect(compiled).toMatch(/\.focus-visible\\:ring-focus:focus-visible(?:\s*,[^{]*)?\s*\{[^}]*--tw-ring-color:\s*rgb\(var\(--focus\)\)/);
        expect(compiled).toMatch(/\.font-mono(?:\s*,[^{]*)?\s*\{[^}]*font-family:\s*var\(--tdy-font-mono\)/);
    });

    it('supports explicit showDot={false} and dot={false} on Badge to suppress automatic semantic dots', () => {
        const { container: defaultLive } = render(
            React.createElement(Badge, { variant: 'live' }, 'Live')
        );
        expect(defaultLive.querySelector('span.rounded-full')).not.toBeNull();

        const { container: suppressedViaShowDot } = render(
            React.createElement(Badge, { variant: 'live', showDot: false }, 'Live')
        );
        expect(suppressedViaShowDot.querySelector('span.rounded-full')).toBeNull();

        const { container: suppressedViaDot } = render(
            React.createElement(Badge, { variant: 'live', dot: false }, 'Live')
        );
        expect(suppressedViaDot.querySelector('span.rounded-full')).toBeNull();
    });

    it('returns 45-min grid for LT and 60-min grid for TH in getPeriodTimes', () => {
        const lt = getPeriodTimes('LT');
        const th = getPeriodTimes('TH');

        expect(lt).toBe(PERIOD_TIMES);
        expect(th).toBe(PERIOD_TIMES_TH);

        expect(lt[1]).toEqual({ start: [7, 0], end: [7, 45] });
        expect(th[1]).toEqual({ start: [7, 0], end: [8, 0] });
    });
});
