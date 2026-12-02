/**
 * App Router — TdyTime v2
 * Hash-based routing for PWA compatibility (back button works).
 */

import React, { Suspense, useEffect } from 'react';
import { createHashRouter, Navigate, useRouteError } from 'react-router-dom';
import { useScheduleStore } from '../core/stores/schedule.store';
import { useExamStore } from '../core/stores/exam.store';
import { SessionCardSkeleton } from '../ui/primitives/Skeleton';
import WelcomeView from '../views/welcome/WelcomeView';
import i18n, { loadLanguage } from '../i18n/config';
import { createLogger } from '../core/utils/logger';
import {
    dynamicImportRecovery,
    isDynamicImportError,
    lazyWithRetry,
} from '../core/utils/lazyWithRetry';

const log = createLogger('Router');

/** Global Error Boundary for Router */

const AppLayout = lazyWithRetry(() => import('./layout/AppLayout'));
const TodayView = lazyWithRetry(() => import('../views/today/TodayView'));
const WeeklyView = lazyWithRetry(() => import('../views/weekly/WeeklyView'));
const SemesterView = lazyWithRetry(() => import('../views/semester/SemesterView'));
const StatisticsView = lazyWithRetry(() => import('../views/statistics/StatisticsView'));
const SettingsView = lazyWithRetry(() => import('../views/settings/SettingsView'));
const ExamView = lazyWithRetry(() => import('../views/exam/ExamView'));

const RouteError = () => {
    const error = useRouteError();
    const isChunkError = isDynamicImportError(error);
    log.error('RouteError caught', error);

    const handleReloadApp = () => {
        void dynamicImportRecovery.attemptStaleChunkReload(true);
    };

    const handleReturnHome = () => {
        window.location.hash = '#/';
        window.location.reload();
    };

    return (
        <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-white dark:bg-slate-950">
            <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl">⚠️</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 mb-2">
                {isChunkError
                    ? 'Ứng dụng vừa được cập nhật'
                    : 'Unexpected Application Error!'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-8">
                {isChunkError ? (
                    'Không thể tải mô-đun giao diện do bộ nhớ đệm cũ hoặc kết nối tạm gián đoạn. Nhấn tải lại để đồng bộ phiên bản mới (dữ liệu của bạn được giữ nguyên 100%).'
                ) : (
                    <>
                        Something went wrong while rendering this page.
                        <br />
                        <span className="text-[10px] opacity-70 mt-2 block">
                            Hint: If you&apos;re using Google Translate, try disabling it for this site.
                        </span>
                    </>
                )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={handleReloadApp}
                    className="px-6 py-3 bg-accent-action hover:bg-accent-action-hover text-accent-on-action rounded-2xl font-bold shadow-xl shadow-accent-500/20 active:scale-95 transition-all outline-none cursor-pointer"
                >
                    {isChunkError ? 'Tải lại ứng dụng' : 'Reload App'}
                </button>
                <button
                    type="button"
                    onClick={handleReturnHome}
                    className="px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-bold active:scale-95 transition-all outline-none cursor-pointer"
                >
                    Return Home
                </button>
            </div>
        </div>
    );
};

/** Loading fallback with premium Skeleton UI */
const LoadingFallback = () => (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 p-3 md:p-8">
        <SessionCardSkeleton />
        <SessionCardSkeleton />
        <SessionCardSkeleton />
    </div>
);

/** Redirect to /welcome if no data loaded, otherwise render children */
const RequireData = ({ children }: { children: React.ReactNode }) => {
    const isInitSchedule = useScheduleStore((s) => s.isInitialized);
    const hasData = useScheduleStore((s) => !!s.data);
    const isInitExam = useExamStore((s) => s.isInitialized);
    const hasExamData = useExamStore((s) => !!s.data);
    const currentLang = i18n.language || 'vi';

    useEffect(() => {
        if (isInitSchedule && isInitExam && (hasData || hasExamData)) {
            void loadLanguage(currentLang);
        }
    }, [isInitSchedule, isInitExam, hasData, hasExamData, currentLang]);

    if (!isInitSchedule || !isInitExam) return <LoadingFallback />;
    if (!hasData && !hasExamData) return <Navigate to="/" replace />;

    return <>{children}</>;
};

export const router = createHashRouter([
    {
        path: '/',
        errorElement: <RouteError />,
        element: <WelcomeView />,
    },
    {
        errorElement: <RouteError />,
        element: (
            <RequireData>
                <Suspense fallback={<LoadingFallback />}>
                    <AppLayout />
                </Suspense>
            </RequireData>
        ),
        children: [
            {
                path: '/today',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <TodayView />
                    </Suspense>
                ),
            },
            {
                path: '/week',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <WeeklyView />
                    </Suspense>
                ),
            },
            {
                path: '/semester',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <SemesterView />
                    </Suspense>
                ),
            },
            {
                path: '/stats',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <StatisticsView />
                    </Suspense>
                ),
            },
            {
                path: '/settings',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <SettingsView />
                    </Suspense>
                ),
            },
            {
                path: '/exam',
                element: (
                    <Suspense fallback={<LoadingFallback />}>
                        <ExamView />
                    </Suspense>
                ),
            },
        ],
    },
    // Fallback
    { path: '*', element: <Navigate to="/" replace /> },
]);
