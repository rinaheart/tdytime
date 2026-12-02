import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get, set, remove, closeDB } from './idb';

interface FakeRequest<T = unknown> {
    result: T;
    error: Error | null;
    onsuccess: ((ev?: Event) => void) | null;
    onerror: ((ev?: Event) => void) | null;
}

interface FakeTransaction {
    mode: IDBTransactionMode;
    error: Error | null;
    oncomplete: ((ev?: Event) => void) | null;
    onerror: ((ev?: Event) => void) | null;
    onabort: ((ev?: Event) => void) | null;
    objectStore: (name: string) => {
        get: (key: string) => FakeRequest;
        put: (val: unknown, key: string) => FakeRequest;
        delete: (key: string) => FakeRequest;
    };
}

interface FakeDatabase {
    objectStoreNames: { contains: (name: string) => boolean };
    createObjectStore: ReturnType<typeof vi.fn>;
    transaction: (storeName: string, mode: IDBTransactionMode) => FakeTransaction;
    close: ReturnType<typeof vi.fn>;
    onversionchange: ((ev?: Event) => void) | null;
    onclose: ((ev?: Event) => void) | null;
}

interface TransactionHookContext {
    op: 'get' | 'put' | 'delete';
    key: string;
    val?: unknown;
    request: FakeRequest;
    transaction: FakeTransaction;
    store: Map<string, unknown>;
    defaultCommit: () => void;
}

function installFakeIndexedDB(options?: {
    onOpen?: (openReq: {
        result: FakeDatabase;
        error: Error | null;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
        onblocked: (() => void) | null;
    }, attempt: number) => void;
    onOperation?: (ctx: TransactionHookContext) => void;
    onTransactionCreate?: (db: FakeDatabase, mode: IDBTransactionMode, callCount: number) => void;
}) {
    const store = new Map<string, unknown>();
    const createdStores = new Set<string>();
    const openedDbs: FakeDatabase[] = [];
    let openAttempts = 0;
    let txCount = 0;

    const fakeIndexedDB = {
        open: vi.fn(() => {
            openAttempts += 1;
            const currentAttempt = openAttempts;
            const db: FakeDatabase = {
                objectStoreNames: {
                    contains: (name: string) => createdStores.has(name),
                },
                createObjectStore: vi.fn((name: string) => {
                    createdStores.add(name);
                }),
                close: vi.fn(),
                onversionchange: null,
                onclose: null,
                transaction: (_storeName: string, mode: IDBTransactionMode) => {
                    txCount += 1;
                    options?.onTransactionCreate?.(db, mode, txCount);

                    const tx: FakeTransaction = {
                        mode,
                        error: null,
                        oncomplete: null,
                        onerror: null,
                        onabort: null,
                        objectStore: () => ({
                            get: (key: string) => {
                                const req: FakeRequest = {
                                    result: undefined,
                                    error: null,
                                    onsuccess: null,
                                    onerror: null,
                                };
                                const defaultCommit = () => {
                                    req.result = store.get(key);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => {
                                    if (options?.onOperation) {
                                        options.onOperation({ op: 'get', key, request: req, transaction: tx, store, defaultCommit });
                                    } else {
                                        defaultCommit();
                                    }
                                });
                                return req;
                            },
                            put: (val: unknown, key: string) => {
                                const req: FakeRequest = {
                                    result: key,
                                    error: null,
                                    onsuccess: null,
                                    onerror: null,
                                };
                                const defaultCommit = () => {
                                    store.set(key, val);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => {
                                    if (options?.onOperation) {
                                        options.onOperation({ op: 'put', key, val, request: req, transaction: tx, store, defaultCommit });
                                    } else {
                                        defaultCommit();
                                    }
                                });
                                return req;
                            },
                            delete: (key: string) => {
                                const req: FakeRequest = {
                                    result: undefined,
                                    error: null,
                                    onsuccess: null,
                                    onerror: null,
                                };
                                const defaultCommit = () => {
                                    store.delete(key);
                                    req.onsuccess?.();
                                    tx.oncomplete?.();
                                };
                                queueMicrotask(() => {
                                    if (options?.onOperation) {
                                        options.onOperation({ op: 'delete', key, request: req, transaction: tx, store, defaultCommit });
                                    } else {
                                        defaultCommit();
                                    }
                                });
                                return req;
                            },
                        }),
                    };
                    return tx;
                },
            };
            openedDbs.push(db);

            const openReq = {
                result: db,
                error: null as Error | null,
                onupgradeneeded: null as (() => void) | null,
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
                onblocked: null as (() => void) | null,
            };

            queueMicrotask(() => {
                if (options?.onOpen) {
                    options.onOpen(openReq, currentAttempt);
                } else {
                    if (!createdStores.has('keyval')) {
                        openReq.onupgradeneeded?.();
                    }
                    openReq.onsuccess?.();
                }
            });

            return openReq;
        }),
    };

    Object.defineProperty(globalThis, 'indexedDB', {
        value: fakeIndexedDB,
        writable: true,
        configurable: true,
    });

    return { fakeIndexedDB, store, openedDbs };
}

describe('P0.1 — IndexedDB Foundation (idb.ts)', () => {
    const originalIndexedDB = globalThis.indexedDB;

    beforeEach(() => {
        closeDB();
    });

    afterEach(() => {
        closeDB();
        Object.defineProperty(globalThis, 'indexedDB', {
            value: originalIndexedDB,
            writable: true,
            configurable: true,
        });
        vi.restoreAllMocks();
    });

    it('1. Performs basic set/get/remove and reuses a singleton IDBDatabase connection', async () => {
        const { fakeIndexedDB, openedDbs } = installFakeIndexedDB();

        await set('k1', { hello: 'world' });
        const loaded = await get<{ hello: string }>('k1');
        expect(loaded).toEqual({ hello: 'world' });

        await remove('k1');
        const afterRemove = await get('k1');
        expect(afterRemove).toBeUndefined();

        expect(fakeIndexedDB.open).toHaveBeenCalledTimes(1);
        expect(fakeIndexedDB.open).toHaveBeenCalledWith('TdyTimeDB', 1);
        expect(openedDbs[0].createObjectStore).toHaveBeenCalledWith('keyval');
    });

    it('2. set() does NOT resolve on request.onsuccess — waits strictly for transaction.oncomplete', async () => {
        let completeTx!: () => void;
        let requestSucceeded = false;

        installFakeIndexedDB({
            onOperation: ({ op, request, transaction, store, key, val }) => {
                if (op === 'put') {
                    store.set(key, val);
                    requestSucceeded = true;
                    request.onsuccess?.();
                    completeTx = () => transaction.oncomplete?.();
                }
            },
        });

        let resolved = false;
        const setPromise = set('deferred_key', [1, 2, 3]).then(() => {
            resolved = true;
        });

        // Flush microtasks after request.onsuccess has fired
        await new Promise((r) => setTimeout(r, 10));
        expect(requestSucceeded).toBe(true);
        expect(resolved).toBe(false);

        completeTx();
        await setPromise;
        expect(resolved).toBe(true);
    });

    it('3. set() rejects when transaction aborts AFTER request.onsuccess and BEFORE transaction.oncomplete', async () => {
        installFakeIndexedDB({
            onOperation: ({ op, request, transaction }) => {
                if (op === 'put') {
                    request.onsuccess?.();
                    const quotaErr = new Error('QuotaExceededError: disk full');
                    quotaErr.name = 'QuotaExceededError';
                    transaction.error = quotaErr;
                    transaction.onabort?.();
                }
            },
        });

        await expect(set('aborted_key', { big: true })).rejects.toThrow('QuotaExceededError');
    });

    it('4. remove() waits for transaction.oncomplete and rejects on transaction.onerror / onabort', async () => {
        let mode: 'abort' | 'error' = 'abort';
        installFakeIndexedDB({
            onOperation: ({ op, request, transaction }) => {
                if (op === 'delete') {
                    request.onsuccess?.();
                    if (mode === 'abort') {
                        transaction.error = new Error('Delete aborted before commit');
                        transaction.onabort?.();
                    } else {
                        transaction.error = new Error('Delete transaction error');
                        transaction.onerror?.();
                    }
                }
            },
        });

        await expect(remove('k_del')).rejects.toThrow('Delete aborted before commit');
        mode = 'error';
        await expect(remove('k_del')).rejects.toThrow('Delete transaction error');
    });

    it('5. get() rejects on readonly transaction.onerror and transaction.onabort (even after request.onsuccess)', async () => {
        let mode: 'abort' | 'error' = 'abort';
        installFakeIndexedDB({
            onOperation: ({ op, request, transaction }) => {
                if (op === 'get') {
                    request.result = 'partial';
                    request.onsuccess?.();
                    if (mode === 'abort') {
                        transaction.error = new Error('Read transaction aborted');
                        transaction.onabort?.();
                    } else {
                        transaction.error = new Error('Read transaction failed');
                        transaction.onerror?.();
                    }
                }
            },
        });

        await expect(get('k_read')).rejects.toThrow('Read transaction aborted');
        mode = 'error';
        await expect(get('k_read')).rejects.toThrow('Read transaction failed');
    });

    it('6. Handles onversionchange by closing cached connection and cleanly re-opening on next call', async () => {
        const { fakeIndexedDB, openedDbs } = installFakeIndexedDB();

        await set('k_vc', 'v1');
        expect(fakeIndexedDB.open).toHaveBeenCalledTimes(1);

        // Simulate another tab upgrading DB version
        openedDbs[0].onversionchange?.();
        expect(openedDbs[0].close).toHaveBeenCalledTimes(1);

        const value = await get<string>('k_vc');
        expect(value).toBe('v1');
        expect(fakeIndexedDB.open).toHaveBeenCalledTimes(2);
    });

    it('7. Clears failed openDB cache so subsequent calls recover instead of staying permanently rejected', async () => {
        const { fakeIndexedDB } = installFakeIndexedDB({
            onOpen: (openReq, attempt) => {
                if (attempt === 1) {
                    openReq.error = new Error('Transient open failure');
                    openReq.onerror?.();
                } else {
                    openReq.onupgradeneeded?.();
                    openReq.onsuccess?.();
                }
            },
        });

        await expect(get('k_retry')).rejects.toThrow('Transient open failure');
        await set('k_retry', 42);
        await expect(get<number>('k_retry')).resolves.toBe(42);
        expect(fakeIndexedDB.open).toHaveBeenCalledTimes(2);
    });

    it('8. Automatically recovers when cached connection throws InvalidStateError on transaction creation', async () => {
        const { fakeIndexedDB } = installFakeIndexedDB({
            onTransactionCreate: (_db, _mode, callCount) => {
                if (callCount === 2) {
                    const err = new Error('The database connection is closing.');
                    err.name = 'InvalidStateError';
                    throw err;
                }
            },
        });

        await set('k_reopen', 'initial');
        const value = await get<string>('k_reopen');
        expect(value).toBe('initial');
        expect(fakeIndexedDB.open).toHaveBeenCalledTimes(2);
    });

    it('9. Rejects clearly when IndexedDB is unavailable', async () => {
        Object.defineProperty(globalThis, 'indexedDB', {
            value: undefined,
            writable: true,
            configurable: true,
        });

        await expect(get('any')).rejects.toThrow('IndexedDB is not available');
    });
});
