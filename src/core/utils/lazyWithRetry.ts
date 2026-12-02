/**
 * Resilient Dynamic Import & Lazy Route Recovery — TdyTime
 * Handles transient network hiccups, Vite dev-server dep re-optimization, and post-deploy stale chunk errors
 * (`Failed to fetch dynamically imported module`, `ChunkLoadError`, `Importing a module script failed`)
 * without permanently trapping `React.lazy` in a rejected promise state.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { PWA_CONFIG, STORAGE_KEYS } from '@/core/config/constants';

const DYNAMIC_IMPORT_ERROR_PATTERNS = [
    /failed to fetch dynamically imported module/i,
    /importing a module script failed/i,
    /error loading dynamically imported module/i,
    /loading chunk [\w-]+ failed/i,
    /chunkloaderror/i,
    /unable to preload css/i,
];

export function isDynamicImportError(error: unknown): boolean {
    if (!error) return false;
    const message =
        error instanceof Error
            ? `${error.name} ${error.message}`
            : typeof error === 'string'
              ? error
              : '';
    return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export interface LazyRetryOptions {
    maxRetries?: number;
    baseDelayMs?: number;
    autoReloadOnFailure?: boolean;
}

export const dynamicImportRecovery = {
    reloadPage(): void {
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    },

    async attemptStaleChunkReload(force = false): Promise<boolean> {
        if (typeof window === 'undefined') return false;
        try {
            const now = Date.now();
            if (!force) {
                const lastReload = Number(sessionStorage.getItem(STORAGE_KEYS.preloadReloadTs) || '0');
                if (now - lastReload < PWA_CONFIG.timeouts.preloadRecoveryCooldownMs) {
                    return false;
                }
            }
            sessionStorage.setItem(STORAGE_KEYS.preloadReloadTs, String(now));

            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
                if (reg?.waiting) {
                    reg.waiting.postMessage({ type: PWA_CONFIG.messages.skipWaiting });
                }
            }

            if ('caches' in window) {
                const keys = await window.caches.keys();
                await Promise.all(keys.map((k) => window.caches.delete(k)));
            }

            dynamicImportRecovery.reloadPage();
            return true;
        } catch {
            return false;
        }
    },
};

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        globalThis.setTimeout(resolve, ms);
    });
}

export async function importWithRetry<T>(
    importer: () => Promise<T>,
    options: LazyRetryOptions = {},
): Promise<T> {
    const maxRetries = options.maxRetries ?? 2;
    const baseDelayMs = options.baseDelayMs ?? 300;
    const autoReloadOnFailure = options.autoReloadOnFailure ?? true;

    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await importer();
        } catch (error) {
            lastError = error;
            if (!isDynamicImportError(error)) {
                throw error;
            }
            if (attempt < maxRetries) {
                await sleep(baseDelayMs * (attempt + 1));
            }
        }
    }

    if (autoReloadOnFailure && isDynamicImportError(lastError)) {
        const reloaded = await dynamicImportRecovery.attemptStaleChunkReload(false);
        if (reloaded) {
            // Keep Suspense pending while the browser navigates/reloads so ErrorBoundary does not flash
            return new Promise<T>(() => {});
        }
    }

    throw lastError;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
    importer: () => Promise<{ default: T }>,
    options?: LazyRetryOptions,
): LazyExoticComponent<T> {
    return lazy(() => importWithRetry(importer, options));
}
