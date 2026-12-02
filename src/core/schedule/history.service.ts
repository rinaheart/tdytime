/**
 * History Service — TdyTime v2
 * Manages upload history in IndexedDB with deduplication, safe migration,
 * and strict operations for Backup/Restore/Reset integrity.
 */

import { ScheduleData } from './schedule.types';
import { get, set, remove } from '../utils/idb';
import { HISTORY_CONFIG, STORAGE_KEYS } from '../config/constants';
import { createLogger } from '../utils/logger';

const log = createLogger('History');
const STORAGE_KEY = STORAGE_KEYS.history;
const MAX_ITEMS = HISTORY_CONFIG.maxItems;

export interface HistoryMetadata {
    id: string;
    teacher: string;
    semester: string;
    academicYear: string;
    savedAt: number;
    preview: string;
}

export interface HistoryItem extends HistoryMetadata {
    data: ScheduleData;
}

function generateHistoryId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `hist_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function normalizeHistoryItem(item: HistoryItem): HistoryItem {
    const teacher = typeof item.teacher === 'string' && item.teacher.length > 0
        ? item.teacher
        : item.data?.metadata?.teacher || '';
    const semester = typeof item.semester === 'string' && item.semester.length > 0
        ? item.semester
        : item.data?.metadata?.semester || '';
    const academicYear = typeof item.academicYear === 'string' && item.academicYear.length > 0
        ? item.academicYear
        : item.data?.metadata?.academicYear || '';
    const savedAt = typeof item.savedAt === 'number' && Number.isFinite(item.savedAt)
        ? item.savedAt
        : Date.now();
    const id = typeof item.id === 'string' && item.id.trim().length > 0
        ? item.id
        : generateHistoryId();
    const preview = typeof item.preview === 'string' && item.preview.length > 0
        ? item.preview
        : `${semester} - ${academicYear}`;

    return {
        id,
        teacher,
        semester,
        academicYear,
        savedAt,
        preview,
        data: item.data,
    };
}

export const historyService = {
    /**
     * Initialize and migrate legacy history from localStorage to IndexedDB if present.
     * Only deletes the legacy localStorage entry AFTER the IndexedDB write transaction
     * has fully committed (transaction.oncomplete via idb.set).
     */
    init: async (): Promise<void> => {
        try {
            const oldData = localStorage.getItem(STORAGE_KEY);
            if (!oldData) return;

            const parsed: unknown = JSON.parse(oldData);
            if (!Array.isArray(parsed)) {
                log.warn('Legacy history in localStorage is not an array; skipping migration');
                return;
            }

            const legacyItems = (parsed as HistoryItem[]).filter(
                (item) => Boolean(item && typeof item === 'object' && item.data),
            );

            // Preserve any existing IndexedDB items if a previous run already wrote to IDB
            const existing = await get<HistoryItem[]>(STORAGE_KEY);
            let merged: HistoryItem[];
            if (Array.isArray(existing) && existing.length > 0) {
                const existingIds = new Set(existing.map((i) => i.id));
                const dedupedLegacy = legacyItems.filter((i) => !existingIds.has(i.id));
                merged = [...existing, ...dedupedLegacy].slice(0, MAX_ITEMS);
            } else {
                merged = legacyItems.slice(0, MAX_ITEMS);
            }

            await set(STORAGE_KEY, merged);
            localStorage.removeItem(STORAGE_KEY);
            log.info('Migrated history to IndexedDB');
        } catch (e) {
            log.error('Migration failed', e);
        }
    },

    /**
     * Strict read for Backup/Restore/Reset — propagates IndexedDB errors
     * instead of returning an empty array on failure.
     */
    getAllStrict: async (): Promise<HistoryItem[]> => {
        const history = await get<HistoryItem[]>(STORAGE_KEY);
        if (history === undefined || history === null) return [];
        if (!Array.isArray(history)) {
            throw new Error('Corrupted history payload in IndexedDB');
        }
        return history;
    },

    /**
     * Strict atomic-per-store replacement for Restore and Rollback.
     * Preserves original item id, savedAt, and ordering in a single IDB transaction,
     * and propagates any IndexedDB error/abort.
     */
    replaceAllStrict: async (items: HistoryItem[]): Promise<void> => {
        const sanitized = items
            .filter((item): item is HistoryItem => Boolean(item && typeof item === 'object' && item.data))
            .slice(0, MAX_ITEMS)
            .map(normalizeHistoryItem);

        await set(STORAGE_KEY, sanitized);
    },

    /**
     * Strict delete for Complete Reset and integrity-sensitive flows.
     * Propagates any IndexedDB error/abort.
     */
    clearStrict: async (): Promise<void> => {
        await remove(STORAGE_KEY);
    },

    /** Save schedule to history (deduplicates by teacher + semester + year) */
    save: async (data: ScheduleData): Promise<void> => {
        try {
            let history: HistoryItem[] = (await get<HistoryItem[]>(STORAGE_KEY)) || [];

            const newItem: HistoryItem = {
                id: generateHistoryId(),
                teacher: data.metadata.teacher,
                semester: data.metadata.semester,
                academicYear: data.metadata.academicYear,
                savedAt: Date.now(),
                preview: `${data.metadata.semester} - ${data.metadata.academicYear}`,
                data,
            };

            // Remove duplicate if exists
            const duplicateIndex = history.findIndex(
                (item) =>
                    item.teacher === newItem.teacher &&
                    item.semester === newItem.semester &&
                    item.academicYear === newItem.academicYear,
            );
            if (duplicateIndex !== -1) history.splice(duplicateIndex, 1);

            history.unshift(newItem);
            if (history.length > MAX_ITEMS) history = history.slice(0, MAX_ITEMS);

            await set(STORAGE_KEY, history);
        } catch (error) {
            log.error('Failed to save history', error);
        }
    },

    /** Get all history items (soft fallback for non-critical UI reads) */
    getAll: async (): Promise<HistoryItem[]> => {
        try {
            const history = await get<HistoryItem[]>(STORAGE_KEY);
            return Array.isArray(history) ? history : [];
        } catch {
            return [];
        }
    },

    /** Remove a specific item by ID */
    removeItem: async (id: string): Promise<void> => {
        try {
            let history: HistoryItem[] = (await get<HistoryItem[]>(STORAGE_KEY)) || [];
            history = history.filter((item) => item.id !== id);
            await set(STORAGE_KEY, history);
        } catch (error) {
            log.error('Failed to remove history item', error);
        }
    },

    /** Clear all history (soft wrapper) */
    clear: async (): Promise<void> => {
        try {
            await remove(STORAGE_KEY);
        } catch (error) {
            log.error('Failed to clear history', error);
        }
    },
};

