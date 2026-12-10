/**
 * Schedule Store — TdyTime v2
 * Global state for schedule data, metrics, overrides, history.
 * Replaces old useSchedule hook with Zustand for selective re-renders.
 */

import { startTransition } from 'react';
import { create } from 'zustand';
import {
    ScheduleData,
    Metrics,
    CourseType,
    Thresholds,
    calculateMetrics,
    parseDateFromRange,
    isCurrentWeek,
    buildScheduleIndex,
    computeScheduleDiff,
    isSameTeacherAndSemester,
    isValidStoredDiffReport,
    mergePreservedOverrides,
    type FlatSession,
    type ScheduleDiffReport,
} from '../schedule';
import { historyService, type HistoryItem } from '../schedule/history.service';
import { parseScheduleHTML, sanitizeScheduleData } from '../schedule/parser';
import { DEFAULT_THRESHOLDS, STORAGE_KEYS } from '../config/constants';
import { yieldToMain } from '../utils/scheduler';
import { useUIStore } from './ui.store';
import { useExamStore } from './exam.store';
import { useAnalyticsStore } from './analytics.store';
import { createAtomicStore } from './createAtomicStore';

let cachedDefaultTimezone: string | null = null;
function getDefaultTimezone(): string {
    if (!cachedDefaultTimezone) {
        try {
            cachedDefaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
        } catch {
            cachedDefaultTimezone = 'Asia/Ho_Chi_Minh';
        }
    }
    return cachedDefaultTimezone;
}

export interface PendingScheduleImport {
    candidateData: ScheduleData;
    diff: ScheduleDiffReport;
    lang: string;
    onApplied?: () => void;
}

export type UploadOutcome = 'applied' | 'pending_diff' | 'no_changes' | 'error';

interface ScheduleState {
    // Data
    data: ScheduleData | null;
    metrics: Metrics | null;
    currentWeekIndex: number;
    thresholds: Thresholds;
    overrides: Record<string, CourseType>;
    abbreviations: Record<string, string>;
    sessionsIndex: FlatSession[];
    semesterBounds: { start: number; end: number } | null;
    maxWeekIdx: number; // 1-based index của tuần cuối cùng có lịch giảng
    userTimezone: string;

    // Diff preview & persisted latest diff
    pendingImport: PendingScheduleImport | null;
    lastScheduleDiff: ScheduleDiffReport | null;
    isDiffReviewOpen: boolean;

    // UI state
    error: string | null;
    isProcessing: boolean;
    isInitialized: boolean;
    historyList: HistoryItem[];

    // Mock/Demo testing state
    mockState: { startTimeLocal: number; startTimeMock: number; multiplier: number } | null;
    isMockEnabled: boolean;

    // Actions
    processLoadedData: (data: ScheduleData, t: (key: string, opts?: Record<string, unknown>) => string, lang: string) => Promise<void>;
    handleFileUpload: (content: string, t: (key: string, opts?: Record<string, unknown>) => string, lang: string) => Promise<boolean>;
    prepareOrApplyUpload: (
        content: string,
        t: (key: string, opts?: Record<string, unknown>) => string,
        lang: string,
        onApplied?: () => void
    ) => Promise<UploadOutcome>;
    confirmPendingImport: (t: (key: string, opts?: Record<string, unknown>) => string) => Promise<boolean>;
    cancelPendingImport: () => void;
    openDiffReview: () => void;
    closeDiffReview: () => void;
    clearLastScheduleDiff: () => void;
    jumpToCurrentWeek: (data: ScheduleData) => void;
    setCurrentWeekIndex: (idx: number | ((prev: number) => number)) => void;
    setThresholds: (thresholds: Thresholds) => void;
    setOverrides: (overrides: Record<string, CourseType>) => void;
    setAbbreviations: (abbreviations: Record<string, string>) => void;
    setError: (error: string | null) => void;
    setMockState: (state: { startTimeLocal: number; startTimeMock: number; multiplier: number } | null) => void;
    toggleMockEnabled: () => void;
    loadHistoryItem: (item: HistoryItem, t: (key: string, opts?: Record<string, unknown>) => string) => void;
    deleteHistoryItem: (id: string) => Promise<void>;
    goToUpload: () => void;
    resetAll: () => Promise<void>;
    initFromStorage: () => Promise<void>;
    setTimezone: (tz: string) => void;
}

const scheduleStoreBase = create<ScheduleState>((set, get) => ({
    data: null,
    metrics: null,
    currentWeekIndex: 0,
    thresholds: DEFAULT_THRESHOLDS,
    overrides: {},
    abbreviations: {},
    sessionsIndex: [],
    semesterBounds: null,
    maxWeekIdx: -1,
    userTimezone: 'Asia/Ho_Chi_Minh',
    pendingImport: null,
    lastScheduleDiff: null,
    isDiffReviewOpen: false,
    error: null,
    isProcessing: false,
    isInitialized: false,
    historyList: [],
    mockState: null,
    isMockEnabled: false,

    initFromStorage: async () => {
        await yieldToMain();
        await historyService.init();
        const fetchedHistory = await historyService.getAll();
        const prevHistory = get().historyList;
        const historyList =
            fetchedHistory.length === 0 && prevHistory.length === 0 ? prevHistory : fetchedHistory;

        const savedAbbrStr = localStorage.getItem(STORAGE_KEYS.abbreviations);
        let globalAbbr: Record<string, string> = {};
        if (savedAbbrStr) {
            try {
                globalAbbr = JSON.parse(savedAbbrStr);
            } catch {
                // Malformed value — fall back to empty map instead of crashing app init.
                globalAbbr = {};
            }
        }
        const prevAbbr = get().abbreviations;
        const nextEmptyAbbr =
            Object.keys(globalAbbr).length === 0 && Object.keys(prevAbbr).length === 0
                ? prevAbbr
                : globalAbbr;

        const savedDiffStr = localStorage.getItem(STORAGE_KEYS.lastScheduleDiff);
        let storedDiff: ScheduleDiffReport | null = null;
        if (savedDiffStr) {
            try {
                const parsedDiff: unknown = JSON.parse(savedDiffStr);
                if (isValidStoredDiffReport(parsedDiff)) {
                    storedDiff = parsedDiff;
                }
            } catch {
                storedDiff = null;
            }
        }

        const resolvedTz = getDefaultTimezone();
        const saved = localStorage.getItem(STORAGE_KEYS.activeSchedule);
        if (saved) {
            try {
                await yieldToMain();
                const parsed = JSON.parse(saved) as ScheduleData;
                const sanitized = sanitizeScheduleData(parsed);
                // Merge loaded abbreviations with global ones (global takes precedence)
                const mergedAbbr = { ...(sanitized.abbreviations || {}), ...globalAbbr };

                await yieldToMain();
                const sessions = buildScheduleIndex(sanitized, { timezone: resolvedTz });
                const metrics = calculateMetrics(sanitized);
                const currentWeekIndex = findCurrentWeekIndex(sanitized);
                const semesterBounds = calculateSemesterBounds(sessions);
                const maxWeekIdx = calculateMaxWeekIdx(sessions);

                await yieldToMain();
                startTransition(() => {
                    set({
                        historyList,
                        data: sanitized,
                        metrics,
                        currentWeekIndex,
                        overrides: sanitized.overrides || {},
                        abbreviations: mergedAbbr,
                        sessionsIndex: sessions,
                        semesterBounds,
                        maxWeekIdx,
                        userTimezone: resolvedTz,
                        lastScheduleDiff: storedDiff,
                        isInitialized: true,
                    });
                });
            } catch {
                startTransition(() => {
                    set({
                        historyList,
                        abbreviations: nextEmptyAbbr,
                        userTimezone: resolvedTz,
                        lastScheduleDiff: storedDiff,
                        isInitialized: true,
                    });
                });
            }
        } else {
            startTransition(() => {
                set({
                    historyList,
                    abbreviations: nextEmptyAbbr,
                    userTimezone: resolvedTz,
                    lastScheduleDiff: storedDiff,
                    isInitialized: true,
                });
            });
        }
    },

    processLoadedData: async (parsedData, t, lang) => {
        set({ isProcessing: true });

        try {
            if (!parsedData || !Array.isArray(parsedData.weeks) || parsedData.weeks.length === 0) {
                throw new Error('error.invalidStructure');
            }

            const sanitizedData = sanitizeScheduleData(parsedData);
            if (!Array.isArray(sanitizedData.weeks) || sanitizedData.weeks.length === 0) {
                throw new Error('error.invalidStructure');
            }

            const now = new Date();
            now.setHours(0, 0, 0, 0);

            let message = '';
            let targetWeekIdx = 0;

            const firstWeekStart = parseDateFromRange(sanitizedData.weeks[0].dateRange, 'start');
            const lastWeekEnd = parseDateFromRange(sanitizedData.weeks[sanitizedData.weeks.length - 1].dateRange, 'end');

            if (firstWeekStart && lastWeekEnd) {
                const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
                if (now > lastWeekEnd) {
                    message = t('success.loadedPast', { date: lastWeekEnd.toLocaleDateString(locale) });
                    targetWeekIdx = sanitizedData.weeks.length - 1;
                } else if (now < firstWeekStart) {
                    message = t('success.loadedFuture', { date: firstWeekStart.toLocaleDateString(locale) });
                    targetWeekIdx = 0;
                } else {
                    targetWeekIdx = findCurrentWeekIndex(sanitizedData);
                    message = t('success.loadedCurrent');
                }
            } else {
                message = t('success.loaded');
            }

            const metrics = calculateMetrics(sanitizedData);

            // Retain global abbreviations when loading a new file
            const currentAbbr = get().abbreviations;
            const mergedAbbr = { ...currentAbbr, ...(sanitizedData.abbreviations || {}) };
            sanitizedData.abbreviations = mergedAbbr;

            // Persist the newly sanitized data BEFORE mutating in-memory store state so QuotaExceededError preserves previous valid schedule
            try {
                localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(sanitizedData));
            } catch {
                throw new Error('error.storageQuotaExceeded');
            }

            await historyService.save(sanitizedData);

            const sessions = buildScheduleIndex(sanitizedData, { timezone: get().userTimezone });
            const historyList = await historyService.getAll();

            set({
                data: sanitizedData,
                metrics,
                overrides: sanitizedData.overrides || {},
                abbreviations: mergedAbbr,
                sessionsIndex: sessions,
                semesterBounds: calculateSemesterBounds(sessions),
                maxWeekIdx: calculateMaxWeekIdx(sessions),
                error: null,
                currentWeekIndex: targetWeekIdx,
                isProcessing: false,
                isInitialized: true,
                historyList,
            });

            useUIStore.getState().setToast(message);
        } finally {
            set({ isProcessing: false });
        }
    },

    handleFileUpload: async (content, t, lang) => {
        try {
            const parsedData = parseUploadedScheduleContent(content);
            await get().processLoadedData(parsedData, t, lang);
            return true;
        } catch (err: unknown) {
            const rawMessage = err instanceof Error ? err.message : 'error.noData';
            const message = t(rawMessage);
            set({
                error: message,
                isProcessing: false,
            });
            useUIStore.getState().setToast(message, 'error');
            return false;
        }
    },

    prepareOrApplyUpload: async (content, t, lang, onApplied) => {
        try {
            const rawCandidate = parseUploadedScheduleContent(content);
            const sanitizedCandidate = sanitizeScheduleData(rawCandidate);
            if (!Array.isArray(sanitizedCandidate.weeks) || sanitizedCandidate.weeks.length === 0) {
                throw new Error('error.invalidStructure');
            }

            const currentData = get().data;
            if (currentData && isSameTeacherAndSemester(currentData.metadata, sanitizedCandidate.metadata)) {
                const diff = computeScheduleDiff(currentData, sanitizedCandidate, {
                    timezone: get().userTimezone,
                });
                if (diff.entries.length === 0) {
                    set({
                        pendingImport: null,
                        isDiffReviewOpen: false,
                        error: null,
                        isProcessing: false,
                    });
                    useUIStore.getState().setToast(
                        t('scheduleDiff.noChangesToast', {
                            defaultValue: 'Lịch giảng không có thay đổi nào — đã giữ nguyên lịch hiện tại.',
                        }),
                        'info'
                    );
                    return 'no_changes';
                }
                set({
                    pendingImport: {
                        candidateData: sanitizedCandidate,
                        diff,
                        lang,
                        onApplied,
                    },
                    isDiffReviewOpen: false,
                    error: null,
                    isProcessing: false,
                });
                return 'pending_diff';
            }

            await get().processLoadedData(sanitizedCandidate, t, lang);
            onApplied?.();
            return 'applied';
        } catch (err: unknown) {
            const rawMessage = err instanceof Error ? err.message : 'error.noData';
            const message = t(rawMessage);
            set({
                error: message,
                isProcessing: false,
            });
            useUIStore.getState().setToast(message, 'error');
            return 'error';
        }
    },

    confirmPendingImport: async (t) => {
        const pending = get().pendingImport;
        if (!pending) return false;

        try {
            const currentOverrides = get().data?.overrides || get().overrides;
            const mergedOverrides = mergePreservedOverrides(currentOverrides, pending.candidateData);
            const candidateToSave: ScheduleData =
                Object.keys(mergedOverrides).length > 0
                    ? { ...pending.candidateData, overrides: mergedOverrides }
                    : pending.candidateData;

            await get().processLoadedData(candidateToSave, t, pending.lang);

            if (pending.diff.entries.length > 0) {
                try {
                    localStorage.setItem(STORAGE_KEYS.lastScheduleDiff, JSON.stringify(pending.diff));
                } catch {
                    // Non-critical secondary snapshot: never fail a committed schedule update
                }

                set({
                    pendingImport: null,
                    lastScheduleDiff: pending.diff,
                    isDiffReviewOpen: false,
                });
            } else {
                set({
                    pendingImport: null,
                    isDiffReviewOpen: false,
                });
            }

            pending.onApplied?.();
            return true;
        } catch (err: unknown) {
            const rawMessage = err instanceof Error ? err.message : 'error.noData';
            const message = t(rawMessage);
            set({
                error: message,
                isProcessing: false,
            });
            useUIStore.getState().setToast(message, 'error');
            return false;
        }
    },

    cancelPendingImport: () => {
        set({ pendingImport: null, error: null });
    },

    openDiffReview: () => {
        if (get().lastScheduleDiff) {
            set({ isDiffReviewOpen: true });
        }
    },

    closeDiffReview: () => {
        set({ isDiffReviewOpen: false });
    },

    clearLastScheduleDiff: () => {
        localStorage.removeItem(STORAGE_KEYS.lastScheduleDiff);
        set({ lastScheduleDiff: null, isDiffReviewOpen: false });
    },

    jumpToCurrentWeek: (scheduleData) => {
        set({ currentWeekIndex: findCurrentWeekIndex(scheduleData) });
    },

    setCurrentWeekIndex: (idxOrFn) => {
        if (typeof idxOrFn === 'function') {
            set((state) => ({ currentWeekIndex: idxOrFn(state.currentWeekIndex) }));
        } else {
            set({ currentWeekIndex: idxOrFn });
        }
    },

    setThresholds: (thresholds) => set({ thresholds }),

    setMockState: (state) => {
        set({ 
            mockState: state,
            isMockEnabled: state !== null ? true : get().isMockEnabled
        });
    },

    toggleMockEnabled: () => {
        const { mockState, isMockEnabled } = get();
        if (!isMockEnabled && !mockState) {
            // Start fresh if no state exists
            set({
                mockState: {
                    startTimeLocal: Date.now(),
                    startTimeMock: Date.now(),
                    multiplier: 1
                },
                isMockEnabled: true
            });
        } else {
            set({ isMockEnabled: !isMockEnabled });
        }
    },

    setOverrides: (overrides) => {
        const { data, abbreviations } = get();
        set({ overrides });
        if (data) {
            const updatedData = { ...data, overrides, abbreviations };
            localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(updatedData));
            const sessions = buildScheduleIndex(updatedData, { timezone: get().userTimezone });
            set({ 
                data: updatedData, 
                metrics: calculateMetrics(updatedData),
                sessionsIndex: sessions,
                semesterBounds: calculateSemesterBounds(sessions),
                maxWeekIdx: calculateMaxWeekIdx(sessions),
            });
        }
    },

    setAbbreviations: (abbreviations) => {
        const { data, overrides } = get();
        set({ abbreviations });
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify(abbreviations));
        if (data) {
            const updatedData = { ...data, overrides, abbreviations };
            localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(updatedData));
            const sessions = buildScheduleIndex(updatedData, { timezone: get().userTimezone });
            set({ 
                data: updatedData, 
                metrics: calculateMetrics(updatedData),
                sessionsIndex: sessions,
                semesterBounds: calculateSemesterBounds(sessions),
                maxWeekIdx: calculateMaxWeekIdx(sessions),
            });
        }
    },

    setError: (error) => set({ error }),

    loadHistoryItem: (item, t) => {
        // Re-use processLoadedData but we need t and lang — handled at component level
        const sanitizedData = sanitizeScheduleData(item.data);
        const metrics = calculateMetrics(sanitizedData);
        const weekIdx = findCurrentWeekIndex(sanitizedData);
        
        // Retain global abbreviations
        const currentAbbr = get().abbreviations;
        const mergedAbbr = { ...currentAbbr, ...(sanitizedData.abbreviations || {}) };
        sanitizedData.abbreviations = mergedAbbr;

        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(sanitizedData));

        const sessions = buildScheduleIndex(sanitizedData, { timezone: get().userTimezone });

        set({
            data: sanitizedData,
            metrics,
            currentWeekIndex: weekIdx,
            overrides: sanitizedData.overrides || {},
            abbreviations: mergedAbbr,
            sessionsIndex: sessions,
            semesterBounds: calculateSemesterBounds(sessions),
            maxWeekIdx: calculateMaxWeekIdx(sessions),
            error: null,
        });

        useUIStore.getState().setToast(t('success.loadedHistory'));
    },

    deleteHistoryItem: async (id) => {
        await historyService.removeItem(id);
        set({ historyList: await historyService.getAll() });
    },

    goToUpload: () => {
        localStorage.removeItem(STORAGE_KEYS.activeSchedule);
        set({
            data: null,
            metrics: null,
            currentWeekIndex: 0,
            overrides: {},
            abbreviations: {},
            error: null,
            isProcessing: false,
            mockState: null,
            isMockEnabled: false,
            sessionsIndex: [],
            userTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
    },

    setTimezone: (tz) => {
        const { data } = get();
        set({ userTimezone: tz });
        if (data) {
            const sessions = buildScheduleIndex(data, { timezone: tz });
            set({ 
                sessionsIndex: sessions,
                semesterBounds: calculateSemesterBounds(sessions),
                maxWeekIdx: calculateMaxWeekIdx(sessions),
            });
        }    
    },

    resetAll: async () => {
        // 1. Strictly clear IndexedDB history first — propagate error if IDB transaction fails/aborts
        await historyService.clearStrict();

        // 2. Clear in-memory & persisted stores
        useExamStore.getState().clearExamData();
        useAnalyticsStore.getState().clearAnalytics();
        useUIStore.getState().resetAll();

        // 3. Remove all registered application & legacy storage keys AFTER persist writes
        const keysToRemove = [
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
            STORAGE_KEYS.installPromptDismissed,
            STORAGE_KEYS.pwaDismissDate,
            STORAGE_KEYS.debugLogs,
            STORAGE_KEYS.endingSoonThreshold,
        ];
        for (const key of keysToRemove) {
            localStorage.removeItem(key);
        }

        set({
            data: null,
            metrics: null,
            currentWeekIndex: 0,
            thresholds: DEFAULT_THRESHOLDS,
            overrides: {},
            abbreviations: {},
            pendingImport: null,
            lastScheduleDiff: null,
            isDiffReviewOpen: false,
            error: null,
            isProcessing: false,
            historyList: [],
            mockState: null,
            isMockEnabled: false,
            sessionsIndex: [],
            semesterBounds: null,
            maxWeekIdx: -1,
            userTimezone: getDefaultTimezone(),
        });
    },
}));

export const useScheduleStore = createAtomicStore(scheduleStoreBase);

/** Helper to calculate semester bounds (UTC timestamps) */
function calculateSemesterBounds(sessions: FlatSession[]) {
    if (sessions.length === 0) return null;
    return {
        start: Math.min(...sessions.map(s => s.startTs)),
        end: Math.max(...sessions.map(s => s.endTs)),
    };
}

/** Helper to calculate the max week index (1-based) */
function calculateMaxWeekIdx(sessions: FlatSession[]) {
    if (sessions.length === 0) return -1;
    return Math.max(...sessions.map(s => s.weekIdx));
}

/** Find the index of the current week in the schedule */
function findCurrentWeekIndex(data: ScheduleData): number {
    if (!data.weeks.length) return 0;
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const firstWeekStart = parseDateFromRange(data.weeks[0].dateRange, 'start');
    const lastWeekEnd = parseDateFromRange(data.weeks[data.weeks.length - 1].dateRange, 'end');

    const weekIdx = data.weeks.findIndex((w) => isCurrentWeek(w.dateRange, now));
    if (weekIdx !== -1) return weekIdx;

    if (firstWeekStart && now < firstWeekStart) return 0;
    if (lastWeekEnd && now > lastWeekEnd) return data.weeks.length - 1;

    return -1; // Within semester bounds but week not explicitly in data (empty week gap)
}

const UPLOAD_FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasForbiddenKeys(obj: Record<string, unknown>): boolean {
    return Object.keys(obj).some((key) => UPLOAD_FORBIDDEN_KEYS.has(key));
}

function isValidUploadedSchedule(value: unknown): value is ScheduleData {
    if (!isPlainRecord(value) || hasForbiddenKeys(value)) return false;
    if (!isPlainRecord(value.metadata) || hasForbiddenKeys(value.metadata)) return false;
    if (!Array.isArray(value.weeks) || value.weeks.length === 0) return false;

    for (const week of value.weeks) {
        if (!isPlainRecord(week) || hasForbiddenKeys(week)) return false;
        if (typeof week.dateRange !== 'string' || week.dateRange.trim().length === 0) return false;
        if (!isPlainRecord(week.days) || hasForbiddenKeys(week.days)) return false;
    }

    return true;
}

function parseUploadedScheduleContent(content: string): ScheduleData {
    if (!content || content.trim().length === 0) throw new Error('error.noData');

    const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
    if (
        content.length > MAX_UPLOAD_BYTES ||
        (typeof TextEncoder !== 'undefined' && new TextEncoder().encode(content).length > MAX_UPLOAD_BYTES)
    ) {
        throw new Error('upload.errors.fileTooLarge');
    }

    const trimmed = content.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsedJson: unknown = JSON.parse(content);
        if (!isValidUploadedSchedule(parsedJson)) {
            throw new Error('error.invalidStructure');
        }
        return parsedJson;
    }

    const parsedData = parseScheduleHTML(content);
    if (parsedData && Array.isArray(parsedData.weeks) && parsedData.weeks.length > 0) {
        return parsedData;
    }
    throw new Error('error.noData');
}
