/**
 * Real PWA Lifecycle, Service Worker & Multi-Tab Update Integration Suite (DEBT-02 / Scenario 8)
 *
 * Exercises production code directly — zero self-asserting fake mocks:
 * - Real `public/sw.js` evaluated in an isolated ServiceWorkerGlobalScope sandbox
 * - Real `pwaController`, `usePWAStore`, `<PWAUpdateHandler />`, and `<SettingsView />`
 *
 * Validates:
 * 1. `public/sw.js` install precaching, waiting vs immediate skipWaiting, N-1 cache pruning, and HTML-fallback poisoning guard
 * 2. First-time install shows `offlineReady` WITHOUT triggering reload; subsequent SW update shows `needUpdate`
 * 3. Multi-tab `SKIP_WAITING` -> `controllerchange` broadcasts across open tabs and reloads each tab at most once (no reload loop)
 * 4. Early `beforeinstallprompt` fired before `<PWAUpdateHandler />` mounts is captured at bootstrap and triggers install prompt/modal
 * 5. Two-step Clear Cache in `<SettingsView />` posts `CLEAR_CACHE` via `MessageChannel`, wipes Cache Storage, and preserves `localStorage` schedule/exam/abbreviation data
 * 6. Unmounting `<PWAUpdateHandler />` cancels pending `pwaController` timers with zero leaked callbacks
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import '@/i18n/config';
import { PWAUpdateHandler } from '@/app/PWAUpdateHandler';
import SettingsView from '@/views/settings/SettingsView';
import { pwaController, usePWAStore, type BeforeInstallPromptEvent } from '@/core/pwa/pwa.controller';
import { APP_VERSION, STORAGE_KEYS } from '@/core/config/constants';
import { useExamStore } from '@/core/stores/exam.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useUIStore } from '@/core/stores/ui.store';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');
const SW_SCRIPT = readFileSync(resolve(ROOT_DIR, 'public/sw.js'), 'utf-8');

class InMemoryCache {
    private entries = new Map<string, { body: string; status: number; contentType: string }>();

    private keyOf(req: string | Request): string {
        return typeof req === 'string' ? new URL(req, 'https://time.tdy.io.vn').toString() : req.url;
    }

    async put(req: string | Request, res: Response): Promise<void> {
        const contentType = res.headers.get('content-type') || 'text/plain';
        const body = await res.clone().text();
        this.entries.set(this.keyOf(req), { body, status: res.status || 200, contentType });
    }

    async match(req: string | Request): Promise<Response | undefined> {
        const hit = this.entries.get(this.keyOf(req));
        if (!hit) return undefined;
        return new Response(hit.body, {
            status: hit.status,
            headers: { 'content-type': hit.contentType },
        });
    }
}

class InMemoryCacheStorage implements CacheStorage {
    private stores = new Map<string, InMemoryCache>();

    async open(cacheName: string): Promise<Cache> {
        let store = this.stores.get(cacheName);
        if (!store) {
            store = new InMemoryCache();
            this.stores.set(cacheName, store);
        }
        return store as unknown as Cache;
    }

    async has(cacheName: string): Promise<boolean> {
        return this.stores.has(cacheName);
    }

    async delete(cacheName: string): Promise<boolean> {
        return this.stores.delete(cacheName);
    }

    async keys(): Promise<string[]> {
        return Array.from(this.stores.keys());
    }

    async match(request: RequestInfo | URL): Promise<Response | undefined> {
        const key =
            request instanceof URL
                ? request.toString()
                : typeof request === 'string'
                  ? request
                  : request.url;
        for (const store of this.stores.values()) {
            const hit = await store.match(key);
            if (hit) return hit;
        }
        return undefined;
    }
}

type SwListener = (event: Record<string, unknown>) => void;

interface SwSandbox {
    caches: InMemoryCacheStorage;
    skipWaitingSpy: ReturnType<typeof vi.fn>;
    clientsClaimSpy: ReturnType<typeof vi.fn>;
    dispatchInstall: () => Promise<void>;
    dispatchActivate: () => Promise<void>;
    dispatchMessage: (data: unknown, ports?: MessagePort[]) => Promise<void>;
    dispatchFetch: (request: Request) => Promise<Response> | null;
}

function createSwSandbox(options?: {
    hasActiveRegistration?: boolean;
    fetchHandler?: (url: string) => Promise<Response>;
    onSkipWaiting?: () => void;
    sharedCaches?: InMemoryCacheStorage;
}): SwSandbox {
    const cacheStorage = options?.sharedCaches ?? new InMemoryCacheStorage();
    const listeners = new Map<string, SwListener[]>();
    const pendingWaitUntil: Promise<unknown>[] = [];

    const skipWaitingSpy = vi.fn(async () => {
        options?.onSkipWaiting?.();
    });
    const clientsClaimSpy = vi.fn(async () => undefined);

    const selfScope: Record<string, unknown> = {
        location: { origin: 'https://time.tdy.io.vn' },
        registration: {
            active: options?.hasActiveRegistration ? ({ state: 'activated' } as ServiceWorker) : null,
        },
        clients: {
            claim: clientsClaimSpy,
        },
        skipWaiting: skipWaitingSpy,
        addEventListener(type: string, cb: SwListener) {
            const list = listeners.get(type) ?? [];
            list.push(cb);
            listeners.set(type, list);
        },
    };
    selfScope.self = selfScope;

    const fakeFetch = vi.fn(async (input: string | Request) => {
        const url = typeof input === 'string' ? input : input.url;
        const res = options?.fetchHandler
            ? await options.fetchHandler(url)
            : new Response(`ok:${url}`, {
                  status: 200,
                  headers: {
                      'content-type': url.endsWith('.js')
                          ? 'application/javascript'
                          : url.endsWith('.svg')
                            ? 'image/svg+xml'
                            : url.endsWith('.webmanifest')
                              ? 'application/manifest+json'
                              : 'text/html',
                  },
              });
        // Real browser same-origin fetches produce `type === 'basic'`; Node Undici defaults to `'default'`
        if (res.type === 'default') {
            Object.defineProperty(res, 'type', { value: 'basic', configurable: true });
        }
        return res;
    });

    vm.runInNewContext(SW_SCRIPT, {
        self: selfScope,
        caches: cacheStorage,
        fetch: fakeFetch,
        URL,
        Request,
        Response,
        Headers,
        Promise,
        Array,
        Error,
    });

    const fireLifecycle = async (type: string, extra: Record<string, unknown> = {}) => {
        pendingWaitUntil.length = 0;
        const handlers = listeners.get(type) ?? [];
        for (const handler of handlers) {
            handler({
                ...extra,
                waitUntil(promise: Promise<unknown>) {
                    pendingWaitUntil.push(promise);
                },
            });
        }
        await Promise.all(pendingWaitUntil);
    };

    return {
        caches: cacheStorage,
        skipWaitingSpy,
        clientsClaimSpy,
        dispatchInstall: () => fireLifecycle('install'),
        dispatchActivate: () => fireLifecycle('activate'),
        dispatchMessage: (data: unknown, ports: MessagePort[] = []) =>
            fireLifecycle('message', { data, ports }),
        dispatchFetch: (request: Request) => {
            let capturedResponse: Promise<Response> | null = null;
            const handlers = listeners.get('fetch') ?? [];
            for (const handler of handlers) {
                handler({
                    request,
                    respondWith(promise: Promise<Response>) {
                        capturedResponse = promise;
                    },
                });
            }
            return capturedResponse;
        },
    };
}

function createFakeWorker(initialState: ServiceWorkerState, onPostMessage?: (msg: unknown, transfer?: Transferable[]) => void) {
    const target = new EventTarget();
    const worker = {
        state: initialState,
        scriptURL: 'https://time.tdy.io.vn/sw.js',
        addEventListener: target.addEventListener.bind(target),
        removeEventListener: target.removeEventListener.bind(target),
        dispatchEvent: target.dispatchEvent.bind(target),
        postMessage(msg: unknown, transfer?: Transferable[]) {
            onPostMessage?.(msg, transfer);
        },
        setState(next: ServiceWorkerState) {
            worker.state = next;
            target.dispatchEvent(new Event('statechange'));
        },
    };
    return worker;
}

describe('Real PWA Lifecycle, Service Worker & Multi-Tab Integration (Scenario 8)', () => {
    const originalServiceWorkerDescriptor = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
    const originalCachesDescriptor = Object.getOwnPropertyDescriptor(window, 'caches');
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        vi.restoreAllMocks();
        pwaController.resetForTests();
        localStorage.clear();
        useExamStore.getState().clearExamData();
        useUIStore.setState({ toast: { message: null, type: 'success' } });
        useScheduleStore.setState({ data: null, abbreviations: {}, overrides: {} });
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        pwaController.resetForTests();
        globalThis.fetch = originalFetch;

        if (originalServiceWorkerDescriptor) {
            Object.defineProperty(navigator, 'serviceWorker', originalServiceWorkerDescriptor);
        } else {
            Reflect.deleteProperty(navigator, 'serviceWorker');
        }

        if (originalCachesDescriptor) {
            Object.defineProperty(window, 'caches', originalCachesDescriptor);
        } else {
            Reflect.deleteProperty(window, 'caches');
        }
    });

    it('1. public/sw.js enforces atomic precache, deferred skipWaiting on update, N-1 cache pruning, and HTML fallback poison rejection', async () => {
        const sharedCaches = new InMemoryCacheStorage();
        await sharedCaches.open('tdytime-pwa-v2026.10.01');
        await sharedCaches.open('tdytime-pwa-v2026.11.01');

        // 1a. Initial install (no active SW): skipWaiting IS called automatically
        const initialSw = createSwSandbox({ hasActiveRegistration: false, sharedCaches });
        await initialSw.dispatchInstall();
        expect(initialSw.skipWaitingSpy).toHaveBeenCalledTimes(1);

        // 1b. Activate retains current cache + 1 previous (N-1 = v2026.11.01) and deletes older (v2026.10.01)
        await initialSw.dispatchActivate();
        expect(initialSw.clientsClaimSpy).toHaveBeenCalledTimes(1);
        const remainingKeys = await sharedCaches.keys();
        expect(remainingKeys).not.toContain('tdytime-pwa-v2026.10.01');
        expect(remainingKeys).toContain('tdytime-pwa-v2026.11.01');

        // 1c. Subsequent SW update (active registration exists): waits until SKIP_WAITING message
        const updateSw = createSwSandbox({
            hasActiveRegistration: true,
            sharedCaches,
            fetchHandler: async (url) => {
                if (url.includes('/assets/broken-chunk.js')) {
                    return new Response('<html>SPA fallback</html>', {
                        status: 200,
                        headers: { 'content-type': 'text/html; charset=utf-8' },
                    });
                }
                if (url.includes('/assets/vendor-ok.js')) {
                    return new Response('console.log("ok")', {
                        status: 200,
                        headers: { 'content-type': 'application/javascript' },
                    });
                }
                return new Response(`asset:${url}`, {
                    status: 200,
                    headers: { 'content-type': 'text/plain' },
                });
            },
        });
        await updateSw.dispatchInstall();
        expect(updateSw.skipWaitingSpy).not.toHaveBeenCalled();

        await updateSw.dispatchMessage({ type: 'SKIP_WAITING' });
        expect(updateSw.skipWaitingSpy).toHaveBeenCalledTimes(1);

        // 1d. HTML fallback on /assets/*.js MUST reject and NEVER poison Cache Storage
        const poisonedFetch = updateSw.dispatchFetch(new Request('https://time.tdy.io.vn/assets/broken-chunk.js'));
        expect(poisonedFetch).not.toBeNull();
        await expect(poisonedFetch!).rejects.toThrow(/Invalid HTML fallback received for asset/);
        expect(await sharedCaches.match('https://time.tdy.io.vn/assets/broken-chunk.js')).toBeUndefined();

        // Valid /assets/*.js is served and cached cleanly
        const validResponse = await updateSw.dispatchFetch(new Request('https://time.tdy.io.vn/assets/vendor-ok.js'))!;
        expect(validResponse.status).toBe(200);
        await new Promise((r) => setTimeout(r, 10));
        expect(await sharedCaches.match('https://time.tdy.io.vn/assets/vendor-ok.js')).toBeDefined();
    });

    it('2. Real pwaController & PWAUpdateHandler coordinate multi-tab SKIP_WAITING -> controllerchange reloads without reload loops', async () => {
        const swContainer = new EventTarget();
        const reloadTabA = vi.spyOn(pwaController, 'reloadPage').mockImplementation(() => undefined);
        const reloadTabB = vi.fn();

        let currentController: ReturnType<typeof createFakeWorker> | null = null;
        let waitingWorker: ReturnType<typeof createFakeWorker> | null = null;
        let installingWorker: ReturnType<typeof createFakeWorker> | null = null;
        const regTarget = new EventTarget();

        const sharedCaches = new InMemoryCacheStorage();
        const swSandbox = createSwSandbox({
            hasActiveRegistration: true,
            sharedCaches,
            onSkipWaiting: () => {
                // SW promotes waiting -> active and fires controllerchange across ALL controlled tabs
                if (waitingWorker) {
                    currentController = waitingWorker;
                    waitingWorker = null;
                    currentController.setState('activated');
                    swContainer.dispatchEvent(new Event('controllerchange'));
                }
            },
        });

        const registration = {
            scope: 'https://time.tdy.io.vn/',
            get active() {
                return currentController;
            },
            get waiting() {
                return waitingWorker;
            },
            get installing() {
                return installingWorker;
            },
            addEventListener: regTarget.addEventListener.bind(regTarget),
            removeEventListener: regTarget.removeEventListener.bind(regTarget),
            update: vi.fn(async () => undefined),
        };

        Object.defineProperty(navigator, 'serviceWorker', {
            configurable: true,
            value: {
                get controller() {
                    return currentController;
                },
                register: vi.fn(async () => registration),
                getRegistration: vi.fn(async () => registration),
                addEventListener: swContainer.addEventListener.bind(swContainer),
                removeEventListener: swContainer.removeEventListener.bind(swContainer),
            },
        });

        // Simulate a second open tab (Tab B) listening to controllerchange with the same single-reload guard
        let tabBRefreshing = false;
        const tabBControllerListener = () => {
            if (tabBRefreshing) return;
            tabBRefreshing = true;
            reloadTabB();
        };
        swContainer.addEventListener('controllerchange', tabBControllerListener);

        const unmountLifecycle = pwaController.mountServiceWorkerLifecycle({
            allowNonProd: true,
            immediateRegister: true,
        });

        render(React.createElement(PWAUpdateHandler));
        await waitFor(() => expect(navigator.serviceWorker.register).toHaveBeenCalledTimes(1));

        // Phase A: First-time install completes -> shows offlineReady WITHOUT reloading
        installingWorker = createFakeWorker('installing');
        act(() => {
            regTarget.dispatchEvent(new Event('updatefound'));
            installingWorker!.setState('installed');
        });
        expect(usePWAStore.getState().offlineReady).toBe(true);
        expect(usePWAStore.getState().needUpdate).toBe(false);
        expect(reloadTabA).not.toHaveBeenCalled();

        // First-install claim sets active controller (must NOT reload)
        act(() => {
            currentController = installingWorker;
            installingWorker = null;
            currentController!.setState('activated');
            swContainer.dispatchEvent(new Event('controllerchange'));
        });
        expect(reloadTabA).not.toHaveBeenCalled();

        // Phase B: Subsequent deployment arrives while controlled -> shows needUpdate banner
        waitingWorker = null;
        installingWorker = createFakeWorker('installing', (msg) => {
            void swSandbox.dispatchMessage(msg);
        });
        act(() => {
            regTarget.dispatchEvent(new Event('updatefound'));
            waitingWorker = installingWorker;
            installingWorker.setState('installed');
        });

        await waitFor(() => {
            expect(usePWAStore.getState().needUpdate).toBe(true);
            expect(screen.getByRole('button', { name: /Nâng cấp ngay|Reload/i })).toBeDefined();
        });

        // Confirm update via UI button -> dispatches real SKIP_WAITING -> promotes waiting -> reloads Tab A & Tab B ONCE
        fireEvent.click(screen.getByRole('button', { name: /Nâng cấp ngay|Reload/i }));

        await waitFor(() => {
            expect(swSandbox.skipWaitingSpy).toHaveBeenCalledTimes(1);
            expect(reloadTabA).toHaveBeenCalledTimes(1);
            expect(reloadTabB).toHaveBeenCalledTimes(1);
        });

        // Duplicate controllerchange MUST NOT trigger reload loop
        swContainer.dispatchEvent(new Event('controllerchange'));
        expect(reloadTabA).toHaveBeenCalledTimes(1);
        expect(reloadTabB).toHaveBeenCalledTimes(1);

        swContainer.removeEventListener('controllerchange', tabBControllerListener);
        unmountLifecycle();
    });

    it('3. Early beforeinstallprompt event fired BEFORE PWAUpdateHandler mounts is captured and triggers install prompt', async () => {
        pwaController.initEarlyInstallListeners();

        const promptMock = vi.fn(async () => undefined);
        const earlyEvent = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
            prompt: promptMock,
            userChoice: Promise.resolve({ outcome: 'accepted' as const }),
        }) as BeforeInstallPromptEvent;

        window.dispatchEvent(earlyEvent);
        expect(earlyEvent.defaultPrevented).toBe(true);
        expect(usePWAStore.getState().installPrompt).toBe(earlyEvent);

        // Mount PWAUpdateHandler AFTER the early event fired (simulating deferred 5.5s mount)
        render(React.createElement(PWAUpdateHandler));
        const installBtn = await screen.findByRole('button', { name: /^(Cài đặt|Install)$/i });
        fireEvent.click(installBtn);

        await waitFor(() => {
            expect(promptMock).toHaveBeenCalledTimes(1);
            expect(usePWAStore.getState().isInstalled).toBe(true);
        });
    });

    it('4. 2-step Clear Cache in SettingsView invokes sw.js CLEAR_CACHE via MessageChannel, clears Cache Storage, and preserves user data', async () => {
        const scheduleFixture: ScheduleData = {
            metadata: {
                teacher: 'TS. Lê Thị Mai',
                semester: '1',
                academicYear: '2026-2027',
                extractedDate: '2026-09-01T08:00:00.000Z',
            },
            weeks: [],
            allCourses: [
                {
                    code: 'CS101',
                    name: 'Nhập môn Lập trình',
                    classes: ['26CNTT1'],
                    groups: ['01'],
                    types: [CourseType.LT],
                    totalPeriods: 30,
                    totalSessions: 10,
                },
            ],
        };
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(scheduleFixture));
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify({ 'Nhập môn Lập trình': 'NMLT' }));
        localStorage.setItem(STORAGE_KEYS.examStorage, JSON.stringify({ state: { exams: [{ id: 'ex-1' }] }, version: 0 }));

        const sharedCaches = new InMemoryCacheStorage();
        const cache = await sharedCaches.open(`tdytime-pwa-v${APP_VERSION}`);
        await cache.put('https://time.tdy.io.vn/', new Response('<html>cached</html>', { status: 200 }));
        Object.defineProperty(window, 'caches', { configurable: true, value: sharedCaches });

        const swSandbox = createSwSandbox({ hasActiveRegistration: false, sharedCaches });
        const swWorker = createFakeWorker('activated', (msg, transfer) => {
            const ports = (transfer ?? []) as MessagePort[];
            void swSandbox.dispatchMessage(msg, ports);
        });

        Object.defineProperty(navigator, 'serviceWorker', {
            configurable: true,
            value: {
                controller: swWorker,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
                getRegistration: vi.fn(async () => undefined),
            },
        });

        const reloadSpy = vi.spyOn(pwaController, 'reloadPage').mockImplementation(() => undefined);

        render(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(SettingsView),
            ),
        );

        const clearBtn = screen.getByRole('button', { name: /Xóa bộ nhớ đệm|Clear Cache/i });
        fireEvent.click(clearBtn);
        expect(reloadSpy).not.toHaveBeenCalled();

        const confirmBtn = screen.getByRole('button', { name: /Bấm lần nữa để xóa Cache|Tap again to Clear Cache/i });
        fireEvent.click(confirmBtn);

        await waitFor(() => expect(reloadSpy).toHaveBeenCalledTimes(1));
        expect(await sharedCaches.keys()).toHaveLength(0);
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).toContain('TS. Lê Thị Mai');
        expect(localStorage.getItem(STORAGE_KEYS.abbreviations)).toContain('NMLT');
        expect(localStorage.getItem(STORAGE_KEYS.examStorage)).toContain('ex-1');
    });

    it('5. StrictMode remount preserves in-flight checkUpdate while unmount cancels deferred SW registration and clearPendingTimers cancels all timeouts', async () => {
        vi.useFakeTimers();

        const registerSpy = vi.fn(async () => ({
            scope: 'https://time.tdy.io.vn/',
            active: null,
            waiting: null,
            installing: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            update: vi.fn(async () => undefined),
        }));

        Object.defineProperty(navigator, 'serviceWorker', {
            configurable: true,
            value: {
                controller: null,
                register: registerSpy,
                getRegistration: vi.fn(async () => undefined),
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            },
        });

        globalThis.fetch = vi.fn(async () =>
            new Response(JSON.stringify({ version: APP_VERSION }), {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }),
        ) as unknown as typeof fetch;

        // 5a. StrictMode mount -> cleanup -> remount MUST NOT abort an active checkUpdate triggered concurrently
        await act(async () => {
            await pwaController.checkUpdate(true);
        });
        expect(usePWAStore.getState().checkStatus).toBe('checking');

        const { unmount: unmountStrict } = render(
            React.createElement(React.StrictMode, null, React.createElement(PWAUpdateHandler)),
        );
        expect(usePWAStore.getState().checkStatus).toBe('checking');

        await act(async () => {
            vi.advanceTimersByTime(1300);
        });
        expect(usePWAStore.getState().checkStatus).toBe('up-to-date');

        // 5b. Unmounting before the 6s idle SW registration window cancels the idle registration timer cleanly
        pwaController.resetForTests();
        registerSpy.mockClear();
        const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
        const disposeLifecycle = pwaController.mountServiceWorkerLifecycle({
            allowNonProd: true,
            immediateRegister: false,
        });
        disposeLifecycle();
        expect(clearTimeoutSpy).toHaveBeenCalled();

        await act(async () => {
            vi.advanceTimersByTime(10000);
        });
        expect(registerSpy).not.toHaveBeenCalled();

        // 5c. clearPendingTimers cancels active controller timers with zero leaked callbacks
        await act(async () => {
            await pwaController.checkUpdate(true);
        });
        expect(usePWAStore.getState().checkStatus).toBe('checking');

        pwaController.clearPendingTimers();
        expect(usePWAStore.getState().checkStatus).toBe('idle');

        await act(async () => {
            vi.advanceTimersByTime(10000);
        });
        expect(usePWAStore.getState().checkStatus).toBe('idle');

        unmountStrict();
    });
});
