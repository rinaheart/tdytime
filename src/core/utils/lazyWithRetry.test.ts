import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    dynamicImportRecovery,
    importWithRetry,
    isDynamicImportError,
} from './lazyWithRetry';
import { STORAGE_KEYS } from '@/core/config/constants';

describe('lazyWithRetry — Resilient Dynamic Module Loading', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('detects Vite/browser dynamic import and chunk load errors accurately', () => {
        expect(
            isDynamicImportError(
                new TypeError('Failed to fetch dynamically imported module: https://example.app/src/views/settings/SettingsView.tsx'),
            ),
        ).toBe(true);
        expect(isDynamicImportError(new Error('Importing a module script failed.'))).toBe(true);
        expect(isDynamicImportError(new Error('Loading chunk 42 failed.'))).toBe(true);
        expect(isDynamicImportError(new Error('Regular runtime exception'))).toBe(false);
    });

    it('retries transient dynamic import failures and resolves when a subsequent attempt succeeds', async () => {
        const importer = vi
            .fn<() => Promise<{ default: string }>>()
            .mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module: /SettingsView.tsx'))
            .mockResolvedValueOnce({ default: 'SettingsViewComponent' });

        const reloadSpy = vi.spyOn(dynamicImportRecovery, 'reloadPage').mockImplementation(() => undefined);

        const mod = await importWithRetry(importer, { maxRetries: 2, baseDelayMs: 1 });
        expect(mod.default).toBe('SettingsViewComponent');
        expect(importer).toHaveBeenCalledTimes(2);
        expect(reloadSpy).not.toHaveBeenCalled();
    });

    it('does not retry non-dynamic-import runtime errors', async () => {
        const importer = vi
            .fn<() => Promise<{ default: string }>>()
            .mockRejectedValue(new ReferenceError('Unexpected module bug'));

        await expect(importWithRetry(importer, { maxRetries: 2, baseDelayMs: 1 })).rejects.toThrow(
            'Unexpected module bug',
        );
        expect(importer).toHaveBeenCalledTimes(1);
    });

    it('triggers a single cooldown-guarded page reload when retries exhaust, then rethrows inside cooldown to prevent reload loops', async () => {
        const error = new TypeError('Failed to fetch dynamically imported module: /SettingsView.tsx');
        const importer = vi.fn<() => Promise<{ default: string }>>().mockRejectedValue(error);
        const reloadSpy = vi.spyOn(dynamicImportRecovery, 'reloadPage').mockImplementation(() => undefined);

        // First exhausted failure triggers reload once and records cooldown timestamp
        const firstAttemptPromise = importWithRetry(importer, { maxRetries: 1, baseDelayMs: 1 });
        await vi.waitFor(() => expect(reloadSpy).toHaveBeenCalledTimes(1));
        expect(sessionStorage.getItem(STORAGE_KEYS.preloadReloadTs)).not.toBeNull();
        expect(firstAttemptPromise).toBeInstanceOf(Promise);

        // Second failure within cooldown rethrows instead of looping reloads
        await expect(importWithRetry(importer, { maxRetries: 1, baseDelayMs: 1 })).rejects.toThrow(
            /Failed to fetch dynamically imported module/,
        );
        expect(reloadSpy).toHaveBeenCalledTimes(1);
    });
});
