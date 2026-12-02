/**
 * UI Store — TdyTime v2
 * Theme (dark mode, accent color) and layout state.
 */

import { create } from 'zustand';
import { type AccentTheme, DEFAULT_THEME, THEME_MIGRATION, isValidTheme } from '../themes/theme.registry';
import { STORAGE_KEYS } from '../config/constants';
import { createAtomicStore } from './createAtomicStore';

// Re-export for convenience
export type { AccentTheme };

interface UIState {
    darkMode: boolean;
    accentTheme: AccentTheme;
    sidebarCollapsed: boolean;
    toast: { message: string | null; type: 'success' | 'error' | 'info' };
    toggleDarkMode: () => void;
    setDarkMode: (dark: boolean) => void;
    restoreDarkMode: (rawTheme: string | null) => void;
    setAccentTheme: (theme: AccentTheme) => void;
    restoreAccentTheme: (rawTheme: string | null) => void;
    toggleSidebar: () => void;
    setSidebarCollapsed: (collapsed: boolean) => void;
    setToast: (message: string, type?: 'success' | 'error' | 'info') => void;
    clearToast: () => void;
    resetAll: () => void;
}

/** Resolve a stored theme string to a valid AccentTheme */
function resolveTheme(raw: string | null): AccentTheme {
    if (!raw) return DEFAULT_THEME;
    if (isValidTheme(raw)) return raw;
    return THEME_MIGRATION[raw] || DEFAULT_THEME;
}

/** Apply accent theme attribute to <html> without redundant style invalidation */
function applyAccentTheme(theme: AccentTheme) {
    if (typeof document !== 'undefined' && document.documentElement.getAttribute('data-accent') !== theme) {
        document.documentElement.setAttribute('data-accent', theme);
    }
}

function applyDarkModeClass(dark: boolean) {
    if (typeof document === 'undefined') return;
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
}

function getSystemDarkPreference(): boolean {
    return typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function isViewportCollapsed(): boolean {
    if (typeof window === 'undefined') return true;
    if (typeof window.matchMedia === 'function') {
        return !window.matchMedia('(min-width: 1024px)').matches;
    }
    return window.innerWidth < 1024;
}

export const useUIStore = createAtomicStore(
    create<UIState>((set) => ({
        darkMode: (() => {
            try {
                const saved = localStorage.getItem(STORAGE_KEYS.colorTheme);
                if (saved) return saved === 'dark';
                return getSystemDarkPreference();
            } catch {
                return false;
            }
        })(),

        accentTheme: (() => {
            try {
                return resolveTheme(localStorage.getItem(STORAGE_KEYS.accentTheme));
            } catch {
                return DEFAULT_THEME;
            }
        })(),

        sidebarCollapsed: isViewportCollapsed(),
        
        toast: { message: null, type: 'success' },

        toggleDarkMode: () =>
            set((state) => {
                const newDark = !state.darkMode;
                const theme = newDark ? 'dark' : 'light';
                try {
                    localStorage.setItem(STORAGE_KEYS.colorTheme, theme);
                } catch {
                    // Ignore storage failure
                }
                applyDarkModeClass(newDark);
                return { darkMode: newDark };
            }),

        setDarkMode: (dark: boolean) => {
            const theme = dark ? 'dark' : 'light';
            try {
                localStorage.setItem(STORAGE_KEYS.colorTheme, theme);
            } catch {
                // Ignore storage failure
            }
            applyDarkModeClass(dark);
            set({ darkMode: dark });
        },

        restoreDarkMode: (rawTheme: string | null) => {
            if (rawTheme === 'dark' || rawTheme === 'light') {
                const dark = rawTheme === 'dark';
                try {
                    localStorage.setItem(STORAGE_KEYS.colorTheme, rawTheme);
                } catch {
                    // Ignore storage failure
                }
                applyDarkModeClass(dark);
                set({ darkMode: dark });
                return;
            }
            try {
                localStorage.removeItem(STORAGE_KEYS.colorTheme);
            } catch {
                // Ignore storage failure
            }
            const systemDark = getSystemDarkPreference();
            applyDarkModeClass(systemDark);
            set({ darkMode: systemDark });
        },

        setAccentTheme: (theme: AccentTheme) => {
            try {
                localStorage.setItem(STORAGE_KEYS.accentTheme, theme);
            } catch {
                // Ignore storage failure
            }
            applyAccentTheme(theme);
            set({ accentTheme: theme });
        },

        restoreAccentTheme: (rawTheme: string | null) => {
            if (!rawTheme) {
                try {
                    localStorage.removeItem(STORAGE_KEYS.accentTheme);
                } catch {
                    // Ignore storage failure
                }
                applyAccentTheme(DEFAULT_THEME);
                set({ accentTheme: DEFAULT_THEME });
                return;
            }
            const resolved = resolveTheme(rawTheme);
            try {
                localStorage.setItem(STORAGE_KEYS.accentTheme, resolved);
            } catch {
                // Ignore storage failure
            }
            applyAccentTheme(resolved);
            set({ accentTheme: resolved });
        },

        toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

        setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

        setToast: (message, type = 'success') => set({ toast: { message, type } }),
        
        clearToast: () => set({ toast: { message: null, type: 'success' } }),

        resetAll: () => {
            localStorage.removeItem(STORAGE_KEYS.colorTheme);
            localStorage.removeItem(STORAGE_KEYS.accentTheme);
            const systemDark = getSystemDarkPreference();
            applyDarkModeClass(systemDark);
            applyAccentTheme(DEFAULT_THEME);

            set({
                darkMode: systemDark,
                accentTheme: DEFAULT_THEME,
                sidebarCollapsed: isViewportCollapsed(),
                toast: { message: null, type: 'success' }
            });
        },
    }))
);

// Apply initial classes on load without forcing redundant DOM invalidation
if (typeof window !== 'undefined') {
    try {
        const savedDark = localStorage.getItem(STORAGE_KEYS.colorTheme);
        const shouldBeDark =
            savedDark === 'dark' ||
            (!savedDark && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (shouldBeDark && !document.documentElement.classList.contains('dark')) {
            document.documentElement.classList.add('dark');
        }
        
        const rawAccent = localStorage.getItem(STORAGE_KEYS.accentTheme);
        const accent = resolveTheme(rawAccent);
        applyAccentTheme(accent);

        // Only write to localStorage if migrated or missing
        if (rawAccent !== accent) {
            localStorage.setItem(STORAGE_KEYS.accentTheme, accent);
        }
    } catch {
        // Ignore
    }
}
