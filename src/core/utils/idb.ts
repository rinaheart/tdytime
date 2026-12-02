/**
 * Native IndexedDB Wrapper for TdyTime
 * Replaces idb-keyval to avoid external dependencies.
 *
 * Guarantees:
 * - Singleton IDBDatabase connection with automatic recovery on versionchange / close / open errors.
 * - Strict transaction lifecycle: all operations settle on transaction.oncomplete
 *   and reject on request.onerror, transaction.onerror, or transaction.onabort.
 */

const DB_NAME = 'TdyTimeDB';
const STORE_NAME = 'keyval';
const VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;
let activeDb: IDBDatabase | null = null;

function toError(cause: unknown, fallbackMessage: string): Error {
    if (cause instanceof Error) return cause;
    if (typeof DOMException !== 'undefined' && cause instanceof DOMException) return cause;
    if (cause && typeof cause === 'object' && 'message' in cause && typeof (cause as { message: unknown }).message === 'string') {
        const err = new Error((cause as { message: string }).message);
        if ('name' in cause && typeof (cause as { name: unknown }).name === 'string') {
            err.name = (cause as { name: string }).name;
        }
        return err;
    }
    return new Error(fallbackMessage);
}

function clearCachedConnection(targetDb?: IDBDatabase): void {
    if (!targetDb || activeDb === targetDb) {
        activeDb = null;
        dbPromise = null;
    }
}

/**
 * Close and clear the cached IndexedDB connection.
 * Useful for clean teardown in tests or explicit lifecycle reset.
 */
export function closeDB(): void {
    if (activeDb) {
        try {
            activeDb.close();
        } catch {
            // Ignore close errors if connection is already closing/closed
        }
    }
    activeDb = null;
    dbPromise = null;
}

function openDB(): Promise<IDBDatabase> {
    if (dbPromise) return dbPromise;

    if (typeof indexedDB === 'undefined') {
        return Promise.reject(new Error('IndexedDB is not available in this environment'));
    }

    const promise = new Promise<IDBDatabase>((resolve, reject) => {
        let openSettled = false;
        let request: IDBOpenDBRequest;
        try {
            request = indexedDB.open(DB_NAME, VERSION);
        } catch (err) {
            dbPromise = null;
            reject(toError(err, 'Failed to open IndexedDB'));
            return;
        }

        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };

        request.onsuccess = () => {
            const db = request.result;
            if (openSettled) {
                try {
                    db.close();
                } catch {
                    // Ignore close errors
                }
                return;
            }
            openSettled = true;
            activeDb = db;

            db.onversionchange = () => {
                try {
                    db.close();
                } catch {
                    // Ignore close errors
                }
                clearCachedConnection(db);
            };

            db.onclose = () => {
                clearCachedConnection(db);
            };

            resolve(db);
        };

        request.onerror = () => {
            if (openSettled) return;
            openSettled = true;
            if (dbPromise === promise) dbPromise = null;
            reject(toError(request.error, 'Failed to open IndexedDB'));
        };

        request.onblocked = () => {
            if (openSettled) return;
            openSettled = true;
            if (dbPromise === promise) dbPromise = null;
            reject(new Error('IndexedDB open request was blocked by another connection'));
        };
    });

    dbPromise = promise;
    return promise;
}

async function openTransaction(mode: IDBTransactionMode): Promise<IDBTransaction> {
    const db = await openDB();
    try {
        return db.transaction(STORE_NAME, mode);
    } catch (err) {
        const normalized = toError(err, `Failed to start IndexedDB ${mode} transaction`);
        const isClosingError =
            normalized.name === 'InvalidStateError' || /closing|closed/i.test(normalized.message);

        if (isClosingError) {
            clearCachedConnection(db);
            const reopenedDb = await openDB();
            try {
                return reopenedDb.transaction(STORE_NAME, mode);
            } catch (retryErr) {
                throw toError(retryErr, `Failed to start IndexedDB ${mode} transaction`);
            }
        }
        throw normalized;
    }
}

export async function get<T>(key: string): Promise<T | undefined> {
    const transaction = await openTransaction('readonly');
    return new Promise<T | undefined>((resolve, reject) => {
        let settled = false;
        let result: T | undefined;

        const fail = (err: unknown, fallback: string) => {
            if (settled) return;
            settled = true;
            reject(toError(err, fallback));
        };

        let request: IDBRequest<T>;
        try {
            const store = transaction.objectStore(STORE_NAME);
            request = store.get(key) as IDBRequest<T>;
        } catch (err) {
            fail(err, 'Failed to read from IndexedDB');
            return;
        }

        request.onsuccess = () => {
            result = request.result;
        };

        request.onerror = () => {
            fail(request.error ?? transaction.error, 'IndexedDB get request failed');
        };

        transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            resolve(result);
        };

        transaction.onerror = () => {
            fail(transaction.error ?? request.error, 'IndexedDB read transaction failed');
        };

        transaction.onabort = () => {
            fail(transaction.error ?? request.error, 'IndexedDB read transaction aborted');
        };
    });
}

export async function set<T>(key: string, val: T): Promise<void> {
    const transaction = await openTransaction('readwrite');
    return new Promise<void>((resolve, reject) => {
        let settled = false;

        const fail = (err: unknown, fallback: string) => {
            if (settled) return;
            settled = true;
            reject(toError(err, fallback));
        };

        let request: IDBRequest<IDBValidKey>;
        try {
            const store = transaction.objectStore(STORE_NAME);
            request = store.put(val, key);
        } catch (err) {
            fail(err, 'Failed to write to IndexedDB');
            return;
        }

        request.onerror = () => {
            fail(request.error ?? transaction.error, 'IndexedDB put request failed');
        };

        transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            resolve();
        };

        transaction.onerror = () => {
            fail(transaction.error ?? request.error, 'IndexedDB write transaction failed');
        };

        transaction.onabort = () => {
            fail(transaction.error ?? request.error, 'IndexedDB write transaction aborted');
        };
    });
}

export async function remove(key: string): Promise<void> {
    const transaction = await openTransaction('readwrite');
    return new Promise<void>((resolve, reject) => {
        let settled = false;

        const fail = (err: unknown, fallback: string) => {
            if (settled) return;
            settled = true;
            reject(toError(err, fallback));
        };

        let request: IDBRequest<undefined>;
        try {
            const store = transaction.objectStore(STORE_NAME);
            request = store.delete(key);
        } catch (err) {
            fail(err, 'Failed to delete from IndexedDB');
            return;
        }

        request.onerror = () => {
            fail(request.error ?? transaction.error, 'IndexedDB delete request failed');
        };

        transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            resolve();
        };

        transaction.onerror = () => {
            fail(transaction.error ?? request.error, 'IndexedDB delete transaction failed');
        };

        transaction.onabort = () => {
            fail(transaction.error ?? request.error, 'IndexedDB delete transaction aborted');
        };
    });
}

