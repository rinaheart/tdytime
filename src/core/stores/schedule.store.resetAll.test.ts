import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useScheduleStore } from './schedule.store';
import { useExamStore } from './exam.store';
import { useAnalyticsStore } from './analytics.store';
import { useUIStore } from './ui.store';
import { STORAGE_KEYS } from '../config/constants';
import { closeDB } from '../utils/idb';
import { historyService } from '../schedule/history.service';
import { CourseType, type ScheduleData } from '../schedule/schedule.types';

function installFakeIndexedDB(failDelete = false) {
    const storage = new Map<string, unknown>();

    const fakeIndexedDB = {
        open: vi.fn(() => {
            const openReq: Record<string, unknown> = {
                result: null,
                error: null,
                onupgradeneeded: null,
                onsuccess: null,
                onerror: null,
                onblocked: null,
            };

            const db = {
                objectStoreNames: { contains: () => true },
                createObjectStore: vi.fn(),
                close: vi.fn(),
                onversionchange: null,
                onclose: null,
                transaction: vi.fn(() => {
                    const tx: Record<string, unknown> = {
                        error: null,
                        oncomplete: null,
                        onerror: null,
                        onabort: null,
                    };
                    tx.objectStore = () => ({
                        get: (key: string) => {
                            const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                            queueMicrotask(() => {
                                req.result = storage.get(key);
                                (req.onsuccess as (() => void) | null)?.();
                                queueMicrotask(() => (tx.oncomplete as (() => void) | null)?.());
                            });
                            return req;
                        },
                        put: (val: unknown, key: string) => {
                            const req: Record<string, unknown> = { result: key, error: null, onsuccess: null, onerror: null };
                            queueMicrotask(() => {
                                storage.set(key, structuredClone(val));
                                (req.onsuccess as (() => void) | null)?.();
                                queueMicrotask(() => (tx.oncomplete as (() => void) | null)?.());
                            });
                            return req;
                        },
                        delete: (key: string) => {
                            const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                            queueMicrotask(() => {
                                if (failDelete) {
                                    const err = new Error('Simulated IDB Delete Failure');
                                    req.error = err;
                                    tx.error = err;
                                    (req.onerror as (() => void) | null)?.();
                                    queueMicrotask(() => (tx.onerror as (() => void) | null)?.());
                                    return;
                                }
                                storage.delete(key);
                                (req.onsuccess as (() => void) | null)?.();
                                queueMicrotask(() => (tx.oncomplete as (() => void) | null)?.());
                            });
                            return req;
                        },
                    });
                    return tx;
                }),
            };

            openReq.result = db;
            queueMicrotask(() => (openReq.onsuccess as (() => void) | null)?.());
            return openReq;
        }),
    };

    Object.defineProperty(globalThis, 'indexedDB', {
        value: fakeIndexedDB,
        writable: true,
        configurable: true,
    });
    return storage;
}

const sampleSchedule: ScheduleData = {
    metadata: {
        teacher: 'TS. Nguyễn Văn Reset',
        semester: '1',
        academicYear: '2026-2027',
        extractedDate: '2026-11-01T00:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '02/11/2026 - 08/11/2026',
            days: { Monday: { morning: [], afternoon: [], evening: [] } },
        },
    ],
    allCourses: [],
    overrides: { CS101: CourseType.TH },
};

describe('P0.4 — Complete Reset & Exam Key Alignment (Scenario 6)', () => {
    const originalIndexedDB = globalThis.indexedDB;

    beforeEach(() => {
        closeDB();
        localStorage.clear();
        sessionStorage.clear();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        closeDB();
        Object.defineProperty(globalThis, 'indexedDB', {
            value: originalIndexedDB,
            writable: true,
            configurable: true,
        });
    });

    it('aligns STORAGE_KEYS.examStorage to tdytime_exam_v1 matching useExamStore persist key', () => {
        expect(STORAGE_KEYS.examStorage).toBe('tdytime_exam_v1');

        useExamStore.getState().setExamData('TS. Exam', [
            {
                id: 'EX1_10/12/2026',
                courseCode: 'EX1',
                courseName: 'Sinh lý học',
                room: 'A1',
                format: 'Trắc nghiệm',
                dateStr: '10/12/2026',
                timeStr: '08:00',
                duration: 60,
                role: 'CB1',
                startTime: 1,
                endTime: 2,
            },
        ]);

        const persisted = localStorage.getItem(STORAGE_KEYS.examStorage);
        expect(persisted).not.toBeNull();
        expect(persisted).toContain('TS. Exam');
    });

    it('resetAll() wipes schedule, exam, analytics, abbreviations, backup date, preferences, legacy keys, and IndexedDB history', async () => {
        const idbStorage = installFakeIndexedDB(false);

        // Seed every store and storage key
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(sampleSchedule));
        localStorage.setItem(STORAGE_KEYS.lastScheduleDiff, JSON.stringify({ id: 'd1' }));
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify({ 'Sinh lý học': 'SLH' }));
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify([{ id: 'legacy' }]));
        localStorage.setItem(STORAGE_KEYS.legacyExamStorage, 'legacy-exam');
        localStorage.setItem(STORAGE_KEYS.lastBackupDate, '2026-11-24T00:00:00.000Z');
        localStorage.setItem(STORAGE_KEYS.legacySessionNotes, JSON.stringify({ state: { notes: { a: 'b' } } }));
        localStorage.setItem(STORAGE_KEYS.language, 'en');
        localStorage.setItem(STORAGE_KEYS.colorTheme, 'dark');
        localStorage.setItem(STORAGE_KEYS.legacyAccentTheme, 'themeRed');
        document.documentElement.setAttribute('data-accent', 'themeRed');
        localStorage.setItem(STORAGE_KEYS.legacyTheme, 'dark');
        localStorage.setItem(STORAGE_KEYS.legacyThemeAlt, 'dark');
        localStorage.setItem(STORAGE_KEYS.legacyFontSize, 'lg');
        localStorage.setItem(STORAGE_KEYS.debugLogs, '["log"]');

        useExamStore.getState().setExamData('TS. Exam', []);
        useAnalyticsStore.getState().recordEvent('interaction', 'test_click');
        useUIStore.getState().setDarkMode(true);
        await historyService.save(sampleSchedule);
        expect(idbStorage.has(STORAGE_KEYS.history)).toBe(true);

        await useScheduleStore.getState().resetAll();

        // All localStorage keys must be cleared
        const clearedKeys = [
            STORAGE_KEYS.activeSchedule,
            STORAGE_KEYS.lastScheduleDiff,
            STORAGE_KEYS.abbreviations,
            STORAGE_KEYS.history,
            STORAGE_KEYS.examStorage,
            STORAGE_KEYS.legacyExamStorage,
            STORAGE_KEYS.analytics,
            STORAGE_KEYS.lastBackupDate,
            STORAGE_KEYS.legacySessionNotes,
            STORAGE_KEYS.language,
            STORAGE_KEYS.colorTheme,
            STORAGE_KEYS.legacyAccentTheme,
            STORAGE_KEYS.legacyTheme,
            STORAGE_KEYS.legacyThemeAlt,
            STORAGE_KEYS.legacyFontSize,
            STORAGE_KEYS.debugLogs,
        ];
        for (const key of clearedKeys) {
            expect(localStorage.getItem(key)).toBeNull();
        }

        // IndexedDB history cleared
        expect(idbStorage.has(STORAGE_KEYS.history)).toBe(false);
        expect(await historyService.getAllStrict()).toEqual([]);

        // All Zustand stores reset
        expect(useScheduleStore.getState().data).toBeNull();
        expect(useScheduleStore.getState().abbreviations).toEqual({});
        expect(useScheduleStore.getState().historyList).toEqual([]);
        expect(useExamStore.getState().data).toBeNull();
        expect(useAnalyticsStore.getState().events).toEqual([]);
        expect(useAnalyticsStore.getState().interactionCount).toBe(0);
        expect(useUIStore.getState().darkMode).toBe(false);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
        expect(document.documentElement.getAttribute('data-accent')).toBeNull();
    });

    it('defaults strictly to light mode after resetAll even when OS prefers dark mode, and persists explicit user toggles', async () => {
        installFakeIndexedDB(false);
        const originalMatchMedia = window.matchMedia;
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            configurable: true,
            value: (query: string) => ({
                matches: query === '(prefers-color-scheme: dark)',
                media: query,
                onchange: null,
                addListener: () => {},
                removeListener: () => {},
                addEventListener: () => {},
                removeEventListener: () => {},
                dispatchEvent: () => false,
            }),
        });

        try {
            // User explicitly switches to dark mode -> persisted in localStorage
            useUIStore.getState().toggleDarkMode();
            expect(useUIStore.getState().darkMode).toBe(true);
            expect(localStorage.getItem(STORAGE_KEYS.colorTheme)).toBe('dark');
            expect(document.documentElement.classList.contains('dark')).toBe(true);

            // Reset app -> must return to light mode despite OS dark preference
            await useScheduleStore.getState().resetAll();
            expect(useUIStore.getState().darkMode).toBe(false);
            expect(localStorage.getItem(STORAGE_KEYS.colorTheme)).toBeNull();
            expect(document.documentElement.classList.contains('dark')).toBe(false);

            // Restore with null -> must stay light mode
            useUIStore.getState().restoreDarkMode(null);
            expect(useUIStore.getState().darkMode).toBe(false);
            expect(document.documentElement.classList.contains('dark')).toBe(false);
        } finally {
            Object.defineProperty(window, 'matchMedia', {
                writable: true,
                configurable: true,
                value: originalMatchMedia,
            });
        }
    });

    it('resetAll() propagates error and does not silently succeed if IndexedDB history clear fails', async () => {
        installFakeIndexedDB(true);
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(sampleSchedule));

        await expect(useScheduleStore.getState().resetAll()).rejects.toThrow('Simulated IDB Delete Failure');
        // Active schedule was not wiped prematurely when IDB delete failed
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).not.toBeNull();
    });
});
