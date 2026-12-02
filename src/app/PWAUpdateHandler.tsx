/**
 * PWAUpdateHandler — Zero-Dependency PWA Lifecycle UI
 * Subscribes to the typed `pwaController` / `usePWAStore` singleton instead of untyped `window.*` globals.
 * Renders Install Prompt Banner, iOS/Manual Install Guide Modal, Update/Offline Banner, and Check Status Toast.
 */

import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Download, Check, X, WifiOff } from 'lucide-react';
import { STORAGE_KEYS } from '@/core/config/constants';
import { pwaController, usePWAStore } from '@/core/pwa/pwa.controller';

function isUpdateDismissedToday(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return localStorage.getItem(STORAGE_KEYS.pwaDismissDate) === new Date().toISOString().split('T')[0];
    } catch {
        return false;
    }
}

export const PWAUpdateHandler: React.FC = () => {
    const { t } = useTranslation();
    const installPrompt = usePWAStore((s) => s.installPrompt);
    const checkStatus = usePWAStore((s) => s.checkStatus);
    const isDismissed = usePWAStore((s) => s.isDismissed);
    const updateBypassed = usePWAStore((s) => s.updateBypassed);
    const showInstallGuide = usePWAStore((s) => s.showInstallGuide);
    const offlineReady = usePWAStore((s) => s.offlineReady);
    const needUpdate = usePWAStore((s) => s.needUpdate);
    const isInstalled = usePWAStore((s) => s.isInstalled);

    useEffect(() => {
        pwaController.initEarlyInstallListeners();
        return pwaController.mountServiceWorkerLifecycle();
    }, []);

    const showUpdateOrOfflineBanner =
        offlineReady || (needUpdate && (updateBypassed || !isUpdateDismissedToday()));

    return (
        <>
            {/* Install Prompt Banner (Bottom Left/Center) */}
            {installPrompt && !isDismissed && !isInstalled && (
                <div className="fixed bottom-24 left-4 right-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-full md:max-w-sm z-[100] animate-in slide-in-from-bottom-10 fade-in duration-300">
                    <div className="bg-white dark:bg-slate-900 border-[1.5px] border-accent-500 rounded-2xl shadow-2xl p-4 flex flex-col gap-3 relative mx-auto max-w-[calc(100vw-2rem)] md:max-w-none">
                        <button
                            type="button"
                            onClick={() => pwaController.dismissInstall()}
                            className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors flex items-center justify-center"
                            aria-label={t('common.close', 'Đóng')}
                        >
                            <X size={14} />
                        </button>
                        <div className="flex items-start gap-3 w-full pr-6 justify-center md:justify-start">
                            <div className="w-10 h-10 bg-accent-50 dark:bg-accent-900/20 rounded-xl flex items-center justify-center text-accent-600 shrink-0 mt-0.5">
                                <Download size={20} />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">
                                    {t('pwa.install_title')}
                                </h4>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                                    {t('pwa.install_desc')}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => void pwaController.triggerInstall()}
                            className="w-full py-2.5 bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-xs font-bold rounded-xl transition-colors shadow-sm shadow-accent-500/20 flex justify-center items-center gap-2"
                        >
                            <Download size={15} strokeWidth={2.5} />
                            {t('pwa.install_button')}
                        </button>
                    </div>
                </div>
            )}

            {/* Install Guide Modal (iOS Safari / Manual Install Fallback) */}
            {showInstallGuide && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pwa-install-guide-title"
                    className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200"
                >
                    <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2.5">
                                <img src="/pwa-64x64.png" alt="TdyTime" className="w-8 h-8 rounded-lg" />
                                <h3 id="pwa-install-guide-title" className="text-sm font-bold text-slate-800 dark:text-white">
                                    {t('pwa.ios_guide_title')}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => pwaController.setShowInstallGuide(false)}
                                aria-label={t('common.close', 'Đóng')}
                                className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                            {t('pwa.install_desc')}
                        </p>
                        <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
                            <p>{t('pwa.ios_guide_step1')}</p>
                            <p>{t('pwa.ios_guide_step2')}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => pwaController.setShowInstallGuide(false)}
                            className="mt-4 w-full rounded-xl bg-accent-action hover:bg-accent-action-hover py-2.5 text-xs font-bold text-accent-on-action transition-colors cursor-pointer"
                        >
                            {t('common.close', 'Đóng')}
                        </button>
                    </div>
                </div>
            )}

            {/* Update / Offline Notification (Top Right) */}
            {showUpdateOrOfflineBanner && (
                <aside role="region" aria-label={needUpdate ? t('pwa.updateReady') : t('pwa.offlineReady')} className="fixed top-20 right-4 z-[110] animate-in slide-in-from-right-10 fade-in duration-300">
                    <div className="bg-slate-800 dark:bg-white text-white dark:text-slate-900 p-4 rounded-2xl shadow-2xl min-w-[280px]">
                        <div className="flex flex-col items-center text-center">
                            <div className="flex justify-center items-center w-full mb-2 relative">
                                <h4 className="text-xs font-bold text-accent-400 dark:text-accent-700">
                                    {needUpdate ? t('pwa.updateReady') : t('pwa.offlineReady')}
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => pwaController.closeUpdateBanner()}
                                    className="absolute -top-1 -right-1 p-1 hover:bg-white/10 dark:hover:bg-slate-100 rounded-xl"
                                    aria-label={t('common.close', 'Đóng')}
                                >
                                    <X size={14} />
                                </button>
                            </div>
                            <p className="text-xs mb-3 font-medium whitespace-pre-line">
                                {needUpdate ? t('pwa.updateReadyDesc') : t('pwa.offlineReadyDesc')}
                            </p>
                        </div>
                        {needUpdate && (
                            <button
                                type="button"
                                onClick={() => void pwaController.applyUpdate()}
                                className="w-full flex items-center justify-center gap-2 py-2 bg-accent-action text-accent-on-action rounded-xl text-xs font-bold hover:bg-accent-action-hover transition-colors shadow-lg shadow-accent-500/20"
                            >
                                <RefreshCw size={14} />
                                {t('pwa.reloadButton')}
                            </button>
                        )}
                    </div>
                </aside>
            )}

            {/* Global Check for Update Toast */}
            {checkStatus !== 'idle' && (
                <div role="status" aria-live="polite" className="fixed top-20 right-4 z-[110] max-w-xs sm:max-w-sm animate-in slide-in-from-right-10 fade-in duration-300">
                    <div className="bg-slate-800 dark:bg-white text-white dark:text-slate-900 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3">
                        <div className={`shrink-0 ${
                            checkStatus === 'checking'
                                ? 'animate-spin'
                                : checkStatus === 'offline'
                                ? 'bg-amber-700 rounded-full p-1 text-white'
                                : checkStatus === 'error'
                                ? 'bg-red-600 rounded-full p-0.5 text-white'
                                : 'bg-green-700 rounded-full p-0.5 text-white'
                        }`}>
                            {checkStatus === 'checking' ? (
                                <RefreshCw size={14} />
                            ) : checkStatus === 'offline' ? (
                                <WifiOff size={12} strokeWidth={2.5} />
                            ) : checkStatus === 'error' ? (
                                <X size={12} strokeWidth={4} />
                            ) : (
                                <Check size={12} strokeWidth={4} />
                            )}
                        </div>
                        <span className="text-xs font-bold leading-snug">
                            {checkStatus === 'checking'
                                ? t('pwa.checking')
                                : checkStatus === 'offline'
                                ? t('pwa.offline_mode')
                                : checkStatus === 'error'
                                ? t('pwa.check_error')
                                : t('pwa.up_to_date')}
                        </span>
                    </div>
                </div>
            )}
        </>
    );
};
