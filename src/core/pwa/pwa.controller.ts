/**
 * Typed PWA Controller & Store — TdyTime
 * Replaces untyped window global PWA hooks with a centralized typed singleton controller and Zustand state store.
 * Registers early beforeinstallprompt / appinstalled listeners immediately at app bootstrap.
 */

import { create } from 'zustand';
import { API_ENDPOINTS, PWA_CONFIG, STORAGE_KEYS } from '@/core/config/constants';
import { createLogger } from '@/core/utils/logger';

const log = createLogger('PWA');
const INSTALL_PROMPT_DISMISS_KEY = STORAGE_KEYS.installPromptDismissed;
const PWA_DISMISS_KEY = STORAGE_KEYS.pwaDismissDate;
const DISMISS_DURATION_MS = PWA_CONFIG.timeouts.installDismissDurationMs;

async function rehydrateDataStores(): Promise<void> {
    const [{ useScheduleStore }, { useExamStore }] = await Promise.all([
        import('@/core/stores/schedule.store'),
        import('@/core/stores/exam.store'),
    ]);
    await useScheduleStore.getState().initFromStorage();
    await Promise.resolve(useExamStore.persist?.rehydrate?.());
}

export interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type PWACheckStatus = 'idle' | 'checking' | 'up-to-date' | 'offline' | 'error';

export interface PWAState {
    installPrompt: BeforeInstallPromptEvent | null;
    checkStatus: PWACheckStatus;
    isDismissed: boolean;
    updateBypassed: boolean;
    showInstallGuide: boolean;
    offlineReady: boolean;
    needUpdate: boolean;
    isInstalled: boolean;
}

function readInitialDismissed(): boolean {
    if (typeof window === 'undefined') return true;
    try {
        const lastDismissed = localStorage.getItem(INSTALL_PROMPT_DISMISS_KEY);
        if (!lastDismissed) return false;
        const ts = Number(lastDismissed);
        if (Number.isNaN(ts)) return false;
        return Date.now() - ts < DISMISS_DURATION_MS;
    } catch {
        return false;
    }
}

function detectStandaloneInstalled(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return (
            (typeof window.matchMedia === 'function' &&
                window.matchMedia('(display-mode: standalone)').matches) ||
            (window.navigator as unknown as { standalone?: boolean }).standalone === true
        );
    } catch {
        return false;
    }
}

export const usePWAStore = create<PWAState>(() => ({
    installPrompt: null,
    checkStatus: 'idle',
    isDismissed: readInitialDismissed(),
    updateBypassed: false,
    showInstallGuide: false,
    offlineReady: false,
    needUpdate: false,
    isInstalled: detectStandaloneInstalled(),
}));

const activeTimeouts = new Set<number>();
let registrationRef: ServiceWorkerRegistration | null = null;
let registerPromiseRef: Promise<ServiceWorkerRegistration | null> | null = null;
let refreshing = false;
let userConfirmedUpdate = false;
let earlyListenersAttached = false;
let earlyInstallPromptHandler: ((e: Event) => void) | null = null;
let earlyAppInstalledHandler: (() => void) | null = null;

function scheduleTimeout(fn: () => void, delayMs: number): number {
    const id = window.setTimeout(() => {
        activeTimeouts.delete(id);
        fn();
    }, delayMs);
    activeTimeouts.add(id);
    return id;
}

function attachRegistrationListeners(reg: ServiceWorkerRegistration) {
    if (reg.waiting && navigator.serviceWorker?.controller) {
        usePWAStore.setState({ needUpdate: true });
    }

    reg.addEventListener('updatefound', () => {
        const installingWorker = reg.installing;
        if (!installingWorker) return;

        installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed') {
                if (navigator.serviceWorker?.controller) {
                    usePWAStore.setState({ needUpdate: true });
                } else {
                    usePWAStore.setState({ offlineReady: true });
                }
            }
        });
    });
}

export const pwaController = {
    /**
     * Overridable navigation reload hook (enables deterministic reload-loop testing).
     */
    reloadPage(): void {
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    },

    /**
     * Register `beforeinstallprompt` & `appinstalled` immediately at bootstrap so early events are never missed.
     */
    initEarlyInstallListeners(): void {
        if (typeof window === 'undefined' || earlyListenersAttached) return;
        earlyListenersAttached = true;

        usePWAStore.setState({
            isInstalled: detectStandaloneInstalled(),
            isDismissed: readInitialDismissed(),
        });

        earlyInstallPromptHandler = (e: Event) => {
            e.preventDefault();
            usePWAStore.setState({ installPrompt: e as BeforeInstallPromptEvent });
        };

        earlyAppInstalledHandler = () => {
            usePWAStore.setState({
                isInstalled: true,
                installPrompt: null,
                showInstallGuide: false,
            });
        };

        window.addEventListener('beforeinstallprompt', earlyInstallPromptHandler);
        window.addEventListener('appinstalled', earlyAppInstalledHandler);
    },

    clearPendingTimers(): void {
        if (typeof window === 'undefined') return;
        activeTimeouts.forEach((id) => window.clearTimeout(id));
        activeTimeouts.clear();
        if (usePWAStore.getState().checkStatus === 'checking') {
            usePWAStore.setState({ checkStatus: 'idle' });
        }
    },

    async ensureServiceWorkerRegistered(allowNonProd = false): Promise<ServiceWorkerRegistration | null> {
        if (
            typeof window === 'undefined' ||
            typeof navigator === 'undefined' ||
            !('serviceWorker' in navigator) ||
            (!import.meta.env.PROD && !allowNonProd)
        ) {
            return null;
        }
        if (registrationRef) {
            return registrationRef;
        }
        if (registerPromiseRef) {
            return registerPromiseRef;
        }

        const promise = navigator.serviceWorker
            .register(API_ENDPOINTS.serviceWorker, { scope: '/' })
            .then((reg) => {
                registrationRef = reg;
                attachRegistrationListeners(reg);
                return reg;
            })
            .catch(() => {
                registerPromiseRef = null;
                return null;
            });

        registerPromiseRef = promise;
        return promise;
    },

    /**
     * Attach SW `controllerchange` listener and schedule delayed idle SW registration in production.
     * Returns a cleanup disposer.
     */
    mountServiceWorkerLifecycle(options?: { allowNonProd?: boolean; immediateRegister?: boolean }): () => void {
        const allowNonProd = options?.allowNonProd ?? false;
        const immediateRegister = options?.immediateRegister ?? false;

        if (
            typeof window === 'undefined' ||
            typeof navigator === 'undefined' ||
            !('serviceWorker' in navigator) ||
            (!import.meta.env.PROD && !allowNonProd)
        ) {
            return () => {};
        }

        let isMounted = true;
        let idleTimerId: number | undefined;
        let idleCallbackId: number | undefined;

        let hadPreviousController = Boolean(navigator.serviceWorker.controller);

        const handleControllerChange = () => {
            // Do not reload on initial first-install claim (null -> v1),
            // but DO reload on any subsequent controller swap (v1 -> v2) or user-confirmed update.
            if (!hadPreviousController && !userConfirmedUpdate) {
                hadPreviousController = Boolean(navigator.serviceWorker.controller);
                return;
            }
            if (refreshing) return;
            refreshing = true;
            pwaController.reloadPage();
        };

        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

        const runRegistration = () => {
            if (!isMounted) return;
            void pwaController.ensureServiceWorkerRegistered(allowNonProd);
        };

        const scheduleRegistration = () => {
            if (immediateRegister) {
                runRegistration();
                return;
            }
            idleTimerId = window.setTimeout(() => {
                if (!isMounted) return;
                const winWithIdle = window as Window & {
                    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
                };
                if (typeof winWithIdle.requestIdleCallback === 'function') {
                    idleCallbackId = winWithIdle.requestIdleCallback(runRegistration, { timeout: 2000 });
                } else {
                    runRegistration();
                }
            }, 6000);
        };

        if (immediateRegister || document.readyState === 'complete') {
            scheduleRegistration();
        } else {
            window.addEventListener('load', scheduleRegistration, { once: true });
        }

        return () => {
            isMounted = false;
            window.removeEventListener('load', scheduleRegistration);
            if (idleTimerId !== undefined) window.clearTimeout(idleTimerId);
            const winWithCancelIdle = window as Window & {
                cancelIdleCallback?: (id: number) => void;
            };
            if (idleCallbackId !== undefined && typeof winWithCancelIdle.cancelIdleCallback === 'function') {
                winWithCancelIdle.cancelIdleCallback(idleCallbackId);
            }
            navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
        };
    },

    closeUpdateBanner(): void {
        const { needUpdate } = usePWAStore.getState();
        if (needUpdate) {
            try {
                const today = new Date().toISOString().split('T')[0];
                localStorage.setItem(PWA_DISMISS_KEY, today);
            } catch {
                // Ignore storage failures
            }
        }
        usePWAStore.setState({
            offlineReady: false,
            needUpdate: false,
            updateBypassed: false,
        });
    },

    setShowInstallGuide(show: boolean): void {
        usePWAStore.setState({ showInstallGuide: show });
    },

    dismissInstall(): void {
        try {
            localStorage.setItem(INSTALL_PROMPT_DISMISS_KEY, Date.now().toString());
        } catch {
            // Ignore storage failures
        }
        usePWAStore.setState({
            isDismissed: true,
            installPrompt: null,
        });
    },

    async triggerInstall(): Promise<void> {
        const { installPrompt } = usePWAStore.getState();
        if (!installPrompt) {
            usePWAStore.setState({ showInstallGuide: true });
            return;
        }
        await installPrompt.prompt();
        const { outcome } = await installPrompt.userChoice;
        if (outcome === 'accepted') {
            usePWAStore.setState({
                isInstalled: true,
                installPrompt: null,
            });
        } else {
            pwaController.dismissInstall();
        }
    },

    async applyUpdate(allowNonProd = false): Promise<void> {
        userConfirmedUpdate = true;

        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            const reg =
                registrationRef ||
                (await pwaController.ensureServiceWorkerRegistered(allowNonProd)) ||
                (await navigator.serviceWorker.getRegistration());
            if (reg?.waiting) {
                reg.waiting.postMessage({ type: PWA_CONFIG.messages.skipWaiting });
                scheduleTimeout(() => {
                    if (!refreshing) {
                        refreshing = true;
                        pwaController.reloadPage();
                    }
                }, PWA_CONFIG.timeouts.updateReloadFallbackMs);
                return;
            }
        }
        if (!refreshing) {
            refreshing = true;
            pwaController.reloadPage();
        }
    },

    async checkUpdate(allowNonProd = false): Promise<void> {
        if (usePWAStore.getState().checkStatus === 'checking') return;

        if (typeof navigator !== 'undefined' && !navigator.onLine) {
            try {
                await rehydrateDataStores();
            } catch {
                // Ignore local storage errors
            }
            usePWAStore.setState({ checkStatus: 'offline' });
            scheduleTimeout(
                () => usePWAStore.setState({ checkStatus: 'idle' }),
                PWA_CONFIG.timeouts.offlineNoticeMs,
            );
            return;
        }

        usePWAStore.setState({ checkStatus: 'checking' });

        try {
            await rehydrateDataStores();

            let remoteVersionDiffers = false;
            try {
                const verRes = await fetch(`${API_ENDPOINTS.version}?t=${Date.now()}`, { cache: 'no-store' });
                if (verRes.ok) {
                    const data = (await verRes.json()) as { version?: string };
                    if (data.version && typeof __APP_VERSION__ !== 'undefined' && data.version !== __APP_VERSION__) {
                        remoteVersionDiffers = true;
                    }
                }
            } catch {
                // Offline or unreachable version.json — continue with SW check
            }

            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                const registration =
                    registrationRef ||
                    (await pwaController.ensureServiceWorkerRegistered(allowNonProd)) ||
                    (await navigator.serviceWorker.getRegistration());

                if (registration) {
                    registrationRef = registration;
                    await registration.update();

                    scheduleTimeout(() => {
                        const { needUpdate } = usePWAStore.getState();
                        if (needUpdate || registration.waiting || remoteVersionDiffers) {
                            usePWAStore.setState({
                                needUpdate: true,
                                updateBypassed: true,
                                checkStatus: 'idle',
                            });
                        } else {
                            usePWAStore.setState({ checkStatus: 'up-to-date' });
                            scheduleTimeout(
                                () => usePWAStore.setState({ checkStatus: 'idle' }),
                                PWA_CONFIG.timeouts.statusResetMs,
                            );
                        }
                    }, PWA_CONFIG.timeouts.updateCheckDelayMs);
                } else {
                    scheduleTimeout(() => {
                        if (remoteVersionDiffers) {
                            usePWAStore.setState({
                                needUpdate: true,
                                updateBypassed: true,
                                checkStatus: 'idle',
                            });
                        } else {
                            usePWAStore.setState({ checkStatus: 'up-to-date' });
                            scheduleTimeout(
                                () => usePWAStore.setState({ checkStatus: 'idle' }),
                                PWA_CONFIG.timeouts.statusResetMs,
                            );
                        }
                    }, PWA_CONFIG.timeouts.updateCheckFallbackDelayMs);
                }
            } else {
                throw new Error('Service Workers not supported');
            }
        } catch {
            usePWAStore.setState({ checkStatus: 'error' });
            scheduleTimeout(
                () => usePWAStore.setState({ checkStatus: 'idle' }),
                PWA_CONFIG.timeouts.statusResetMs,
            );
        }
    },

    async clearCache(): Promise<void> {
        try {
            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
                const targetWorker =
                    navigator.serviceWorker.controller ||
                    registrationRef?.active ||
                    registrationRef?.waiting;

                if (targetWorker) {
                    await new Promise<void>((resolve) => {
                        const channel = new MessageChannel();
                        const timeout = scheduleTimeout(() => resolve(), PWA_CONFIG.timeouts.clearCacheAckMs);
                        channel.port1.onmessage = () => {
                            window.clearTimeout(timeout);
                            activeTimeouts.delete(timeout);
                            resolve();
                        };
                        targetWorker.postMessage(
                            { type: PWA_CONFIG.messages.clearCache },
                            [channel.port2],
                        );
                    });
                }
            }

            if (typeof window !== 'undefined' && 'caches' in window) {
                const keys = await window.caches.keys();
                await Promise.all(keys.map((key) => window.caches.delete(key)));
            }
        } catch (err) {
            log.warn('Clear cache fallback warning', err);
        } finally {
            pwaController.reloadPage();
        }
    },

    /** Reset module-level singleton state between automated tests */
    resetForTests(): void {
        pwaController.clearPendingTimers();
        if (typeof window !== 'undefined') {
            if (earlyInstallPromptHandler) {
                window.removeEventListener('beforeinstallprompt', earlyInstallPromptHandler);
                earlyInstallPromptHandler = null;
            }
            if (earlyAppInstalledHandler) {
                window.removeEventListener('appinstalled', earlyAppInstalledHandler);
                earlyAppInstalledHandler = null;
            }
        }
        earlyListenersAttached = false;
        registrationRef = null;
        registerPromiseRef = null;
        refreshing = false;
        userConfirmedUpdate = false;
        usePWAStore.setState({
            installPrompt: null,
            checkStatus: 'idle',
            isDismissed: readInitialDismissed(),
            updateBypassed: false,
            showInstallGuide: false,
            offlineReady: false,
            needUpdate: false,
            isInstalled: detectStandaloneInstalled(),
        });
    },
};
