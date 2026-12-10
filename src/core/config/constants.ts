/**
 * Centralized Application & Build Configuration — TdyTime
 * Single source of truth for endpoints, storage keys, PWA cache strategies,
 * theme constants, schedule grids, and feature limits.
 *
 * Invariant: Must remain 100% pure TypeScript (no DOM, React, `import.meta.env`,
 * or `@/*` path aliases) so both Node.js (`vite.config.ts`) and browser bundles
 * can import it safely with full tree-shaking via named exports.
 */

declare const __APP_VERSION__: string;

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0';

/** Public static & service-worker endpoints */
export const API_ENDPOINTS = {
    version: '/version.json',
    serviceWorker: '/sw.js',
    devServiceWorker: '/dev-sw.js',
    manifest: '/manifest.webmanifest',
} as const;

/** Official contact & external links displayed in About/Info */
export const APP_LINKS = {
    email: 'tdyphan@gmail.com',
    mailto: 'mailto:tdyphan@gmail.com',
    github: 'https://github.com/rinaheart/tdytime',
    web: 'https://time.tdy.io.vn/',
} as const;

/** Persistent localStorage, sessionStorage & IndexedDB keys */
export const STORAGE_KEYS = {
    activeSchedule: 'last_schedule_data',
    lastScheduleDiff: 'tdytime_last_schedule_diff_v1',
    abbreviations: 'global_abbreviations',
    history: 'timetable_history_v1',
    examStorage: 'tdytime_exam_v1',
    legacyExamStorage: 'exam-storage',
    analytics: 'tdytime_analytics_v1',
    lastBackupDate: 'tdytime_last_backup_date',
    legacySessionNotes: 'tdy_session_notes',
    language: 'language',
    colorTheme: 'color-theme',
    legacyAccentTheme: 'accent-theme',
    legacyTheme: 'tdytime_theme',
    legacyThemeAlt: 'theme',
    legacyFontSize: 'tdytime_font_size',
    installPromptDismissed: 'tdytime_install_prompt_dismissed',
    pwaDismissDate: 'tdytime_pwa_dismiss_date',
    preloadReloadTs: '__tdytime_preload_reload_ts__',
    debugLogs: 'tdytime_debug_logs',
    endingSoonThreshold: 'tdytime_ending_soon_threshold',
} as const;

/** Runtime PWA update, cache-control messages & safety timeouts */
export const PWA_CONFIG = {
    cachePrefix: 'tdytime-pwa-v',
    messages: {
        skipWaiting: 'SKIP_WAITING',
        clearCache: 'CLEAR_CACHE',
    },
    timeouts: {
        updateReloadFallbackMs: 1500,
        clearCacheAckMs: 1200,
        preloadRecoveryCooldownMs: 15000,
        installDismissDurationMs: 24 * 60 * 60 * 1000,
        updateCheckDelayMs: 1200,
        updateCheckFallbackDelayMs: 800,
        statusResetMs: 3000,
        offlineNoticeMs: 3500,
    },
} as const;

/**
 * Build-time PWA & Vite chunk configuration (consumed by `vite.config.ts`).
 * Exported separately so bundlers tree-shake it out of browser bundles.
 */
export const PWA_BUILD_CONFIG = {
    serverPort: 3000,
    chunkSizeWarningLimit: 500,
    /** Tier A: Core entry & bootstrap bundles precached atomically during SW install */
    tierACoreEntryPrefixes: [
        'index-',
        'rolldown-runtime-',
        'vendor-react-',
        'vendor-router-',
        'vendor-i18n-',
        'vendor-utils-',
        'App-',
        'Monitoring-',
        'config-',
        'constants-',
        'logger-',
        'vi-',
        'en-',
        'useAnalytics-',
        'analytics.store-',
        'createAtomicStore-',
        'exam.store-',
        'exam.parser-',
        'exam.utils-',
        'ui-',
    ] as readonly string[],
    /** Tier C: Heavy optional chunks cached on-demand via Cache-First */
    tierCOnDemandPrefixes: [
        'vendor-pdf-',
        'react-pdf.browser-',
        'ScheduleReport-',
        'Roboto-',
        'DevToolsView-',
        'exceljs-',
        'vendor-monitoring-',
        'FileSaver.min-',
        'export-csv-',
    ] as readonly string[],
} as const;

/** Offline-first analytics buffer settings */
export const ANALYTICS_CONFIG = {
    appId: 'tdytime',
    maxEvents: 100,
} as const;

/** Upload history retention settings */
export const HISTORY_CONFIG = {
    maxItems: 10,
} as const;

/** Full JSON backup format settings */
export const BACKUP_CONFIG = {
    format: 'tdytime-backup',
    formatVersion: 1,
    filenamePrefix: 'tdytime-backup',
} as const;

export interface BrandPalette {
    readonly '50': string;
    readonly '100': string;
    readonly '200': string;
    readonly '300': string;
    readonly '400': string;
    readonly '500': string;
    readonly '600': string;
    readonly '700': string;
    readonly '800': string;
    readonly '900': string;
    readonly '950': string;
    readonly lightActionBg: string;
    readonly lightActionHover: string;
    readonly darkActionBg: string;
    readonly darkActionHover: string;
    readonly onAction: string;
    readonly focusLight: string;
    readonly focusDark: string;
}

/**
 * Single Source of Truth for TdyTime Sapphire Ink (#113377) Brand Palette & WCAG 2.2 tokens.
 * Synchronized 1:1 with `src/styles/tokens.css` and verified automatically by `scripts/check-design-system.mjs`.
 */
export const BRAND_HEX = '#113377' as const;

export const BRAND_PALETTE: BrandPalette = {
    '50': '240 244 250',
    '100': '220 229 245',
    '200': '188 206 235',
    '300': '153 182 229',
    '400': '122 156 224',
    '500': '43 82 158',
    '600': '17 51 119',
    '700': '11 36 87',
    '800': '8 27 66',
    '900': '5 18 46',
    '950': '3 10 28',
    lightActionBg: '17 51 119',
    lightActionHover: '11 36 87',
    darkActionBg: '43 82 158',
    darkActionHover: '17 51 119',
    onAction: '255 255 255',
    focusLight: '17 51 119',
    focusDark: '122 156 224',
};

export interface NeutralModePalette {
    readonly background: string;
    readonly surface: string;
    readonly surfaceSubtle: string;
    readonly surfaceMuted: string;
    readonly border: string;
    readonly borderStrong: string;
    readonly textPrimary: string;
    readonly textSecondary: string;
    readonly textMuted: string;
    readonly textDisabled: string;
}

/**
 * Single Source of Truth for Light & Dark Neutral Surface/Text/Border RGB channels.
 * Synchronized 1:1 with `:root` and `.dark` in `src/styles/tokens.css`.
 */
export const NEUTRAL_PALETTE: Record<'light' | 'dark', NeutralModePalette> = {
    light: {
        background: '248 250 252',
        surface: '255 255 255',
        surfaceSubtle: '241 245 249',
        surfaceMuted: '226 232 240',
        border: '226 232 240',
        borderStrong: '203 213 225',
        textPrimary: '15 23 42',
        textSecondary: '71 85 105',
        textMuted: '100 116 139',
        textDisabled: '148 163 184',
    },
    dark: {
        background: '11 18 32',
        surface: '17 28 46',
        surfaceSubtle: '22 34 53',
        surfaceMuted: '30 41 59',
        border: '41 54 74',
        borderStrong: '71 85 105',
        textPrimary: '248 250 252',
        textSecondary: '203 213 225',
        textMuted: '148 163 184',
        textDisabled: '100 116 139',
    },
};

export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const VI_DAYS_OF_WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const UNKNOWN_TEACHER = 'Unknown Teacher';
export const CHUA_RO = 'Chưa rõ';

/** @deprecated Legacy v1 session card style — v2 uses stateless SessionCard + semantic tokens */
export const SESSION_COLORS = {
    morning: 'bg-blue-50/50 border-l-4 border-l-blue-500 border-blue-100 text-slate-700',
    afternoon: 'bg-blue-50/50 border-l-4 border-l-orange-500 border-orange-100 text-slate-700',
    evening: 'bg-blue-50/50 border-l-4 border-l-purple-600 border-purple-100 text-slate-700',
};

/** Accent badges (S/C/T legend) */
export const SESSION_ACCENT_COLORS = {
    morning: { bg: 'bg-blue-600', text: 'text-white', label: 'Sáng', translationKey: 'shifts.morning', short: 'S' },
    afternoon: { bg: 'bg-orange-700', text: 'text-white', label: 'Chiều', translationKey: 'shifts.afternoon', short: 'C' },
    evening: { bg: 'bg-purple-600', text: 'text-white', label: 'Tối', translationKey: 'shifts.evening', short: 'T' },
};

/** Course type badge colors */
export const COURSE_TYPE_COLORS = {
    LT: 'bg-accent-100 text-accent-700 border-accent-200 dark:bg-accent-900/40 dark:text-accent-300 dark:border-accent-800',
    TH: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
};

/** Warning thresholds defaults */
export const DEFAULT_THRESHOLDS = {
    daily: { warning: 8, danger: 10 },
    weekly: { warning: 25, danger: 35 },
};

/** Ending-soon session warning threshold options (`0` = disabled) */
export type EndingSoonThreshold = 0 | 1 | 2 | 3;

export const ENDING_SOON_THRESHOLD_OPTIONS: readonly EndingSoonThreshold[] = [0, 1, 2, 3] as const;

export const DEFAULT_ENDING_SOON_THRESHOLD: EndingSoonThreshold = 3;

export const isValidEndingSoonThreshold = (value: unknown): value is EndingSoonThreshold =>
    value === 0 || value === 1 || value === 2 || value === 3;

/**
 * Standard period times in [hour, minute] format for Theory (LT):
 * 45 min/period with breaks.
 */
export const PERIOD_TIMES: Record<number, { start: [number, number]; end: [number, number] }> = {
    // Sáng
    1: { start: [7, 0], end: [7, 45] },
    2: { start: [7, 55], end: [8, 40] },
    3: { start: [8, 50], end: [9, 35] },
    4: { start: [9, 45], end: [10, 30] },
    5: { start: [10, 40], end: [11, 25] },
    // Chiều
    6: { start: [13, 30], end: [14, 15] },
    7: { start: [14, 25], end: [15, 10] },
    8: { start: [15, 20], end: [16, 5] },
    9: { start: [16, 15], end: [17, 0] },
    // Tối
    11: { start: [17, 10], end: [17, 55] },
    12: { start: [18, 0], end: [18, 45] },
    13: { start: [18, 50], end: [19, 35] },
};

/**
 * Standard period times in [hour, minute] format for Practice (TH):
 * 60 min/period, consecutive (no breaks).
 */
export const PERIOD_TIMES_TH: Record<number, { start: [number, number]; end: [number, number] }> = {
    // Sáng
    1: { start: [7, 0], end: [8, 0] },
    2: { start: [8, 0], end: [9, 0] },
    3: { start: [9, 0], end: [10, 0] },
    4: { start: [10, 0], end: [11, 0] },
    5: { start: [11, 0], end: [12, 0] },
    // Chiều
    6: { start: [13, 30], end: [14, 30] },
    7: { start: [14, 30], end: [15, 30] },
    8: { start: [15, 30], end: [16, 30] },
    9: { start: [16, 30], end: [17, 30] },
    // Tối
    11: { start: [17, 10], end: [18, 10] },
    12: { start: [18, 10], end: [19, 10] },
    13: { start: [19, 10], end: [20, 10] },
};

/**
 * Returns the standard period time table matching the given course type.
 * @param type - `'LT'` (45m theory periods) or `'TH'` (60m practical periods)
 */
export const getPeriodTimes = (
    type: 'LT' | 'TH'
): Record<number, { start: [number, number]; end: [number, number] }> =>
    type === 'TH' ? PERIOD_TIMES_TH : PERIOD_TIMES;
