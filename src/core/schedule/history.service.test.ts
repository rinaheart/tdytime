import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { historyService, type HistoryItem } from './history.service';
import { closeDB } from '../utils/idb';
import { STORAGE_KEYS } from '../config/constants';
import type { ScheduleData } from './schedule.types';

function makeSchedule(teacher: string, semester: string, academicYear: string): ScheduleData {
    return {
        metadata: { teacher, semester, academicYear, extractedDate: '2026-09-01' },
        weeks: [
            {
                weekNumber: 1,
                dateRange: '01/09/2026 - 07/09/2026',
                days: {},
            },
        ],
        allCourses: [],
    };
}

function makeHistoryItem(id: string, savedAt: number, teacher: string, semester: string): HistoryItem {
    return {
        id,
        teacher,
        semester,
        academicYear: '2026-2027',
        savedAt,
        preview: `${semester} - 2026-2027`,
        data: makeSchedule(teacher, semester, '2026-2027'),
    };
}

interface MockOpContext {
    op: 'get' | 'put' | 'delete';
    key: string;
    val?: unknown;
    store: Map<string, unknown>;
    request: {
        result: unknown;
        error: Error | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
    };
    transaction: {
        error: Error | null;
        oncomplete: (() => void) | null;
        onerror: (() => void) | null;
        onabort: (() => void) | null;
    };
    defaultCommit: () => void;
}

function installRealIdbBackend(onOp?: (ctx: MockOpContext) => void) {
    const store = new Map<string, unknown>();
    const createdStores = new Set<string>();

    const fakeIndexedDB = {
        open: vi.fn(() => {
            const db = {
                objectStoreNames: { contains: (n: string) => createdStores.has(n) },
                createObjectStore: vi.fn((n: string) => createdStores.add(n)),
                close: vi.fn(),
                onversionchange: null as (() => void) | null,
                onclose: null as (() => void) | null,
                transaction: () => {
                    const tx = {
                        error: null as Error | null,
                        oncomplete: null as (() => void) | null,
                        onerror: null as (() => void) | null,
                        onabort: null as (() => void) | null,
                        objectStore: () => ({
                            get: (key: string) => {
                                const req = { result: undefined as unknown, error: null as Error | null, onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
                                const defaultCommit = () => {
                                    req.result = store.get(key);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => (onOp ? onOp({ op: 'get', key, store, request: req, transaction: tx, defaultCommit }) : defaultCommit()));
                                return req;
                            },
                            put: (val: unknown, key: string) => {
                                const req = { result: key as unknown, error: null as Error | null, onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
                                const defaultCommit = () => {
                                    store.set(key, val);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => (onOp ? onOp({ op: 'put', key, val, store, request: req, transaction: tx, defaultCommit }) : defaultCommit()));
                                return req;
                            },
                            delete: (key: string) => {
                                const req = { result: undefined as unknown, error: null as Error | null, onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
                                const defaultCommit = () => {
                                    store.delete(key);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => (onOp ? onOp({ op: 'delete', key, store, request: req, transaction: tx, defaultCommit }) : defaultCommit()));
                                return req;
                            },
                        }),
                    };
                    return tx;
                },
            };

            const openReq = {
                result: db,
                error: null as Error | null,
                onupgradeneeded: null as (() => void) | null,
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
                onblocked: null as (() => void) | null,
            };

            queueMicrotask(() => {
                if (!createdStores.has('keyval')) openReq.onupgradeneeded?.();
                openReq.onsuccess?.();
            });

            return openReq;
        }),
    };

    Object.defineProperty(globalThis, 'indexedDB', {
        value: fakeIndexedDB,
        writable: true,
        configurable: true,
    });

    return { store };
}

describe('P0.2 — History Service Strict Operations & Migration Safety', () => {
    const originalIndexedDB = globalThis.indexedDB;

    beforeEach(() => {
        localStorage.clear();
        closeDB();
    });

    afterEach(() => {
        localStorage.clear();
        closeDB();
        Object.defineProperty(globalThis, 'indexedDB', {
            value: originalIndexedDB,
            writable: true,
            configurable: true,
        });
        vi.restoreAllMocks();
    });

    it('Scenario 5 (Acceptance Gate P0): init() preserves localStorage legacy history if IDB transaction aborts AFTER request.onsuccess and BEFORE transaction.oncomplete', async () => {
        const legacyItems = [
            makeHistoryItem('legacy-1', 1700000001000, 'TS. Nguyễn Văn A', 'HK1'),
            makeHistoryItem('legacy-2', 1700000002000, 'TS. Nguyễn Văn A', 'HK2'),
        ];
        const rawLegacy = JSON.stringify(legacyItems);
        localStorage.setItem(STORAGE_KEYS.history, rawLegacy);

        const { store } = installRealIdbBackend(({ op, request, transaction, defaultCommit }) => {
            if (op === 'put') {
                // Simulate request.onsuccess firing, then transaction aborting before oncomplete
                request.onsuccess?.();
                const abortErr = new Error('Simulated IDB abort after onsuccess');
                abortErr.name = 'AbortError';
                transaction.error = abortErr;
                transaction.onabort?.();
                return;
            }
            defaultCommit();
        });

        await historyService.init();

        // Critical invariant: localStorage legacy history MUST NOT be deleted
        expect(localStorage.getItem(STORAGE_KEYS.history)).toBe(rawLegacy);
        expect(store.has(STORAGE_KEYS.history)).toBe(false);
    });

    it('init() migrates legacy localStorage history and deletes localStorage key ONLY after IDB transaction commits', async () => {
        const legacyItems = [makeHistoryItem('legacy-ok', 1700000005000, 'ThS. Trần B', 'HK1')];
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(legacyItems));

        const { store } = installRealIdbBackend();

        await historyService.init();

        expect(localStorage.getItem(STORAGE_KEYS.history)).toBeNull();
        expect(store.get(STORAGE_KEYS.history)).toEqual(legacyItems);
    });

    it('getAllStrict() returns [] when genuinely empty, and throws on IndexedDB read errors (unlike soft getAll)', async () => {
        let shouldFail = false;
        installRealIdbBackend(({ op, transaction, defaultCommit }) => {
            if (op === 'get' && shouldFail) {
                transaction.error = new Error('IndexedDB read I/O failure');
                transaction.onerror?.();
                return;
            }
            defaultCommit();
        });

        await expect(historyService.getAllStrict()).resolves.toEqual([]);

        shouldFail = true;
        await expect(historyService.getAllStrict()).rejects.toThrow('IndexedDB read I/O failure');
        await expect(historyService.getAll()).resolves.toEqual([]);
    });

    it('replaceAllStrict() preserves original id, savedAt, and order without mutating input array, and propagates IDB failures', async () => {
        let failWrite = false;
        installRealIdbBackend(({ op, transaction, defaultCommit }) => {
            if (op === 'put' && failWrite) {
                transaction.error = new Error('QuotaExceededError during replaceAllStrict');
                transaction.onabort?.();
                return;
            }
            defaultCommit();
        });

        const original = [
            makeHistoryItem('orig-uuid-1', 1710000000000, 'TS. A', 'HK2'),
            makeHistoryItem('orig-uuid-2', 1705000000000, 'TS. A', 'HK1'),
        ];
        const snapshotCopy = structuredClone(original);

        await historyService.replaceAllStrict(original);
        const restored = await historyService.getAllStrict();

        expect(original).toEqual(snapshotCopy);
        expect(restored).toHaveLength(2);
        expect(restored[0].id).toBe('orig-uuid-1');
        expect(restored[0].savedAt).toBe(1710000000000);
        expect(restored[1].id).toBe('orig-uuid-2');
        expect(restored[1].savedAt).toBe(1705000000000);

        failWrite = true;
        await expect(historyService.replaceAllStrict(original)).rejects.toThrow('QuotaExceededError');
    });

    it('clearStrict() deletes stored history and propagates IndexedDB delete failures', async () => {
        let failDelete = false;
        installRealIdbBackend(({ op, transaction, defaultCommit }) => {
            if (op === 'delete' && failDelete) {
                transaction.error = new Error('IndexedDB delete transaction failed');
                transaction.onerror?.();
                return;
            }
            defaultCommit();
        });

        await historyService.replaceAllStrict([makeHistoryItem('h1', 1710000000000, 'TS. A', 'HK1')]);
        expect(await historyService.getAllStrict()).toHaveLength(1);

        await historyService.clearStrict();
        expect(await historyService.getAllStrict()).toEqual([]);

        failDelete = true;
        await expect(historyService.clearStrict()).rejects.toThrow('IndexedDB delete transaction failed');
    });
});
