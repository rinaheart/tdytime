/**
 * App Layout — TdyTime Design System vNext
 * Main layout wrapper with flat Header, Desktop Sidebar, and Mobile BottomNav.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Zap, LayoutGrid, BarChart3, Settings,
    CalendarDays, Menu, Upload, Globe,
    Sun, Moon
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useUIStore } from '@/core/stores/ui.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { APP_VERSION } from '@/core/constants';
import { formatSemester } from '@/core/schedule/schedule.utils';
import { changeLanguage } from '@/i18n/config';
import { useAnalytics } from '@/core/hooks/useAnalytics';
import { BrandMark } from '@/ui/primitives/BrandMark';

// Navigation items for both Desktop Sidebar and Mobile BottomNav
const NAV_ITEMS = [
    { path: '/today', icon: Zap, labelKey: 'nav.today' },
    { path: '/week', icon: CalendarDays, labelKey: 'nav.weekly' },
    { path: '/semester', icon: LayoutGrid, labelKey: 'nav.semester' },
    { path: '/stats', icon: BarChart3, labelKey: 'nav.statistics' },
    { path: '/settings', icon: Settings, labelKey: 'nav.settings' },
];

const AppLayout: React.FC = () => {
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
    const toggleSidebar = useUIStore((s) => s.toggleSidebar);
    const darkMode = useUIStore((s) => s.darkMode);
    const toggleDarkMode = useUIStore((s) => s.toggleDarkMode);
    const metadata = useScheduleStore(useShallow(s => s.data?.metadata));
    const { trackNavigation, trackInteraction } = useAnalytics();
    // eslint-disable-next-line react-hooks/purity
    const lastActiveRef = useRef<number>(Date.now());

    // Track route views automatically on pathname changes
    useEffect(() => {
        trackNavigation(location.pathname);
    }, [location.pathname, trackNavigation]);

    // Smart Session Auto-Reset Logic
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                const now = Date.now();
                const idleTime = now - lastActiveRef.current;
                const THRESHOLD = 30 * 60 * 1000; // 30 minutes

                if (idleTime > THRESHOLD && location.pathname !== '/today') {
                    navigate('/today', { replace: true });
                }
                lastActiveRef.current = now;
            } else {
                lastActiveRef.current = Date.now();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [location.pathname, navigate]);

    const handleReset = useCallback(() => {
        trackInteraction('open_upload_screen');
        navigate('/', { state: { forceUpload: true } });
    }, [navigate, trackInteraction]);

    const toggleLanguage = useCallback(() => {
        const next = i18n.language === 'vi' ? 'en' : 'vi';
        trackInteraction('switch_language', { to: next });
        changeLanguage(next);
    }, [i18n, trackInteraction]);

    const handleBrandHome = useCallback(() => {
        trackInteraction('brand_home_today');
        navigate('/today');
    }, [navigate, trackInteraction]);

    return (
        <div className="min-h-dvh transition-colors duration-200 bg-background text-text-primary selection:bg-brand-100 dark:selection:bg-brand-800/40">
            {/* Header — Flat surface separated by 1px border hairline */}
            <header className="fixed top-0 left-0 right-0 z-40 h-12 md:h-14 bg-surface border-b border-border transition-colors duration-150 print:hidden">
                <div className="flex items-center justify-between h-full px-3 md:px-6">
                    {/* Left: Menu toggle + Teacher name & semester context */}
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={toggleSidebar}
                            className="hidden lg:flex w-11 h-11 md:w-9 md:h-9 items-center justify-center rounded-control cursor-pointer hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            aria-label={sidebarCollapsed ? t('nav.expandSidebar', { defaultValue: 'Mở rộng thanh bên' }) : t('nav.collapseSidebar', { defaultValue: 'Thu gọn thanh bên' })}
                            aria-expanded={!sidebarCollapsed}
                            title={sidebarCollapsed ? t('nav.expandSidebar', { defaultValue: 'Mở rộng' }) : t('nav.collapseSidebar', { defaultValue: 'Thu gọn' })}
                        >
                            <Menu size={20} />
                        </button>
                        <button
                            type="button"
                            onClick={handleBrandHome}
                            className="md:hidden flex items-center gap-2 min-h-[44px] -ml-1.5 px-1.5 rounded-control cursor-pointer hover:bg-surface-subtle transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            aria-label={t('nav.homeToday', { defaultValue: 'TdyTime — Hôm nay' })}
                            title={t('nav.homeToday', { defaultValue: 'TdyTime — Hôm nay' })}
                        >
                            <BrandMark size={22} />
                            <span className="text-sm font-bold text-text-primary font-heading tracking-tight">
                                TdyTime
                            </span>
                        </button>
                        <div className="hidden md:block text-sm font-semibold text-text-primary truncate">
                            {metadata?.teacher || 'TdyTime'}
                        </div>
                        {metadata && (
                            <span className="hidden md:inline text-xs text-text-muted font-num shrink-0">
                                {formatSemester(metadata.semester)} · {metadata.academicYear}
                            </span>
                        )}
                    </div>

                    {/* Right: Actions — Globe → DarkMode → Upload */}
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={toggleLanguage}
                            className="w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-control cursor-pointer hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            aria-label={t('common.switchLanguage')}
                            title={i18n.language === 'vi' ? 'English' : 'Tiếng Việt'}
                        >
                            <Globe size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={toggleDarkMode}
                            className="w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-control cursor-pointer hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            aria-label={darkMode ? t('common.lightMode', 'Sáng') : t('common.darkMode', 'Tối')}
                            title={darkMode ? t('common.lightMode', 'Chế độ sáng') : t('common.darkMode', 'Chế độ tối')}
                        >
                            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-control cursor-pointer hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            aria-label={t('nav.loadData')}
                            title={t('nav.loadData')}
                        >
                            <Upload size={18} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Area */}
            <div className="flex h-[calc(100dvh-48px)] md:h-[calc(100dvh-56px)] print:h-auto pt-12 md:pt-14 print:pt-0 relative">
                {/* Sidebar (desktop only) — Flat surface + 1px border */}
                <aside
                    aria-label="Thanh điều hướng bên"
                    className={`hidden lg:flex flex-col fixed top-12 md:top-14 bottom-0 left-0 z-30 bg-surface border-r border-border transition-all duration-150 ${
                        sidebarCollapsed ? 'w-20' : 'w-48'
                    } print:hidden`}
                >
                    <nav aria-label="Điều hướng chính" className="flex-1 py-4 space-y-1 px-3 overflow-y-auto">
                        {NAV_ITEMS.map(({ path, icon: Icon, labelKey }) => {
                            const isActive = location.pathname === path;
                            return (
                                <button
                                    key={path}
                                    type="button"
                                    onClick={() => navigate(path)}
                                    aria-label={t(labelKey)}
                                    aria-current={isActive ? 'page' : undefined}
                                    title={sidebarCollapsed ? t(labelKey) : undefined}
                                    className={`relative w-full flex items-center gap-0 px-2 py-2.5 rounded-control text-sm cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                        isActive
                                            ? 'bg-brand-subtle text-brand font-semibold'
                                            : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle font-medium'
                                    }`}
                                >
                                    {isActive && (
                                        <span
                                            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-brand"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <div className="w-10 flex items-center justify-center shrink-0">
                                        <Icon size={20} strokeWidth={isActive ? 2.25 : 1.9} />
                                    </div>
                                    {!sidebarCollapsed && <span className="ml-1 truncate">{t(labelKey)}</span>}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Version */}
                    <div className="mt-auto pl-5 pb-6">
                        <div className="w-10 flex items-center justify-center shrink-0">
                            <span className="text-[11px] text-text-muted uppercase font-semibold tracking-wider font-mono select-none">
                                v{APP_VERSION}
                            </span>
                        </div>
                    </div>
                </aside>

                {/* Content Canvas */}
                <main
                    className={`flex-1 min-w-0 transition-all duration-200 ${
                        sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-48'
                    } print:pl-0`}
                >
                    <div className="h-full print:h-auto print:overflow-visible overflow-y-auto custom-scrollbar">
                        <div className="max-w-7xl mx-auto p-3 md:p-8 pb-20 lg:pb-8">
                            <Outlet />
                        </div>
                    </div>
                </main>
            </div>

            {/* Bottom Nav (mobile only) — Flat surface + 1px border hairline, 5 equal tabs */}
            <nav
                aria-label="Điều hướng di động"
                className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border pb-safe print:hidden"
            >
                <div className="flex items-center h-16">
                    {NAV_ITEMS.map(({ path, icon: Icon, labelKey }) => {
                        const isActive = location.pathname === path;
                        return (
                            <button
                                key={path}
                                type="button"
                                onClick={() => navigate(path)}
                                aria-label={t(labelKey)}
                                aria-current={isActive ? 'page' : undefined}
                                className={`relative flex-1 flex flex-col items-center justify-center min-h-[44px] h-full pb-1 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus ${
                                    isActive ? 'text-brand' : 'text-text-muted hover:text-text-secondary'
                                }`}
                            >
                                {isActive && (
                                    <span
                                        className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-brand"
                                        aria-hidden="true"
                                    />
                                )}
                                <div>
                                    <Icon size={21} strokeWidth={isActive ? 2.25 : 1.9} />
                                </div>
                                <span
                                    className={`text-[11px] mt-0.5 truncate w-full text-center px-1 tracking-tight ${
                                        isActive ? 'font-semibold' : 'font-medium'
                                    }`}
                                >
                                    {t(labelKey)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
};

export default AppLayout;
