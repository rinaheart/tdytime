import '@testing-library/jest-dom';

/**
 * Spec-like prototype-based Storage fallback for Node 22/24/26 environments
 * where globalThis.localStorage is exposed as a stub without a working `.clear()`.
 * Keeping methods on the prototype ensures prototype-based spying works consistently
 * across JSDOM and Node versions.
 */
class MemoryStorage implements Storage {
    private store = new Map<string, string>();

    get length(): number {
        return this.store.size;
    }

    clear(): void {
        this.store.clear();
    }

    getItem(key: string): string | null {
        const k = String(key);
        return this.store.has(k) ? this.store.get(k)! : null;
    }

    key(index: number): string | null {
        const keys = Array.from(this.store.keys());
        return keys[index] ?? null;
    }

    removeItem(key: string): void {
        this.store.delete(String(key));
    }

    setItem(key: string, value: string): void {
        this.store.set(String(key), String(value));
    }
}

const isBrokenStorage = (storage: unknown): boolean => {
    if (!storage || typeof storage !== 'object') return true;
    const candidate = storage as Partial<Storage>;
    return (
        typeof candidate.getItem !== 'function' ||
        typeof candidate.setItem !== 'function' ||
        typeof candidate.removeItem !== 'function' ||
        typeof candidate.clear !== 'function'
    );
};

// Polyfill Node 22/24/26 experimental localStorage if missing or non-functional
try {
    const windowStorage = typeof window !== 'undefined' ? window.localStorage : undefined;
    if (isBrokenStorage(globalThis.localStorage) || isBrokenStorage(windowStorage)) {
        const fallbackStorage = new MemoryStorage();
        Object.defineProperty(globalThis, 'localStorage', {
            value: fallbackStorage,
            writable: true,
            configurable: true,
        });
        if (typeof window !== 'undefined') {
            Object.defineProperty(window, 'localStorage', {
                value: fallbackStorage,
                writable: true,
                configurable: true,
            });
        }
    }
} catch {
    (globalThis as unknown as { localStorage: Storage }).localStorage = new MemoryStorage();
}
