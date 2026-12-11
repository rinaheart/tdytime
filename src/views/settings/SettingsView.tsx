/**
 * Settings View — TdyTime vNext
 * Clean 3-tab mobile-first Settings layout:
 * 1. Dữ liệu & PWA (Giao diện Sáng/Tối, Tải lịch mới, Sao lưu & Khôi phục, PWA & Cache, Xóa dữ liệu)
 * 2. Môn học (Nhãn "Còn X buổi", Tên viết tắt, Phân loại LT / TH)
 * 3. Thông tin (Khung giờ tiết học, Lịch sử cập nhật, Liên hệ & Bản quyền)
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    Settings,
    Clock,
    Sparkles,
    Tag,
    CheckCircle2,
    X,
    UploadCloud,
    Download,
    RefreshCw,
    Mail,
    Code2,
    Globe,
    Database,
    BookOpen,
    Info,
    BellRing,
    Smartphone,
    ChevronRight,
    GitCompareArrows,
    Sun,
    Moon,
} from 'lucide-react';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useUIStore } from '@/core/stores/ui.store';
import { Card } from '@/ui/primitives/Card';
import { Badge } from '@/ui/primitives/Badge';
import { APP_VERSION } from '@/core/config/constants';
import { pwaController, usePWAStore } from '@/core/pwa/pwa.controller';
import type { CourseType } from '@/core/schedule/schedule.types';
import PeriodStandardsCard from './PeriodStandardsCard';
import AbbreviationsCard from './AbbreviationsCard';
import CourseTypeCard from './CourseTypeCard';
import BackupRestoreCard from './BackupRestoreCard';
import DangerZoneCard from './DangerZoneCard';
import EndingSoonThresholdCard from './EndingSoonThresholdCard';

type SettingsTab = 'data' | 'courses' | 'info';

const SettingsView: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const data = useScheduleStore((s) => s.data);
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    const overrides = useScheduleStore((s) => s.overrides);
    const setAbbreviations = useScheduleStore((s) => s.setAbbreviations);
    const setOverrides = useScheduleStore((s) => s.setOverrides);
    const resetSchedule = useScheduleStore((s) => s.resetAll);
    const lastScheduleDiff = useScheduleStore((s) => s.lastScheduleDiff);
    const openDiffReview = useScheduleStore((s) => s.openDiffReview);

    const darkMode = useUIStore((s) => s.darkMode);
    const setDarkMode = useUIStore((s) => s.setDarkMode);
    const setToast = useUIStore((s) => s.setToast);

    const [activeTab, setActiveTab] = useState<SettingsTab>('data');
    const [showPeriods, setShowPeriods] = useState(false);
    const [showChangelog, setShowChangelog] = useState(false);
    const [isClearingCache, setIsClearingCache] = useState(false);
    const [confirmClearCache, setConfirmClearCache] = useState(false);
    const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

    const isInstalled = usePWAStore((s) => s.isInstalled);
    const needUpdate = usePWAStore((s) => s.needUpdate);
    const checkStatus = usePWAStore((s) => s.checkStatus);
    const isChecking = checkStatus === 'checking';

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Auto-reset 2-step cache clear confirmation after 4 seconds
    useEffect(() => {
        if (!confirmClearCache) return;
        const timer = window.setTimeout(() => setConfirmClearCache(false), 4000);
        return () => window.clearTimeout(timer);
    }, [confirmClearCache]);

    // Close modals on Escape key
    useEffect(() => {
        if (!showPeriods && !showChangelog) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowPeriods(false);
                setShowChangelog(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showPeriods, showChangelog]);

    const handleInstallClick = async () => {
        await pwaController.triggerInstall();
    };

    const handleCheckForUpdates = async () => {
        if (isChecking) return;
        if (needUpdate) {
            await pwaController.applyUpdate();
            return;
        }
        await pwaController.checkUpdate();
    };

    const handleClearCacheClick = async () => {
        if (isClearingCache) return;

        // Step 1: Request in-place confirmation without native window.confirm()
        if (!confirmClearCache) {
            setConfirmClearCache(true);
            return;
        }

        // Step 2: Execute cache & service worker cleanup via pwaController.clearCache()
        setConfirmClearCache(false);
        setIsClearingCache(true);
        try {
            await pwaController.clearCache();
        } finally {
            setIsClearingCache(false);
        }
    };

    const handleSaveAbbrev = useCallback(
        (localMap: Record<string, string>) => {
            setAbbreviations(localMap);
            setToast(t('settings.toast.abbreviationsSaved'), 'success');
        },
        [setAbbreviations, setToast, t]
    );

    const handleResetAbbrev = useCallback(() => {
        setToast(t('settings.toast.abbreviationsReset'), 'info');
    }, [setToast, t]);

    const handleSaveType = useCallback(
        (localMap: Record<string, CourseType>) => {
            setOverrides(localMap);
            setToast(t('settings.toast.courseTypeSaved'), 'success');
        },
        [setOverrides, setToast, t]
    );

    const handleResetType = useCallback(() => {
        setToast(t('settings.toast.courseTypeReset'), 'success');
    }, [setToast, t]);

    const handleResetAll = useCallback(async () => {
        try {
            await resetSchedule();
            navigate('/', { replace: true });
        } catch (error) {
            console.error('Failed to reset application data:', error);
            setToast(t('settings.dangerZone.resetError'), 'error');
        }
    }, [resetSchedule, navigate, setToast, t]);

    const changelogItems =
        (t('about.history', { returnObjects: true }) as {
            version: string;
            date: string;
            isMajor?: boolean;
            changes: string[];
        }[]) || [];

    const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] =
        [
            {
                id: 'data',
                label: t('settings.tabs.data', 'Dữ liệu & PWA'),
                icon: Database,
            },
            {
                id: 'courses',
                label: t('settings.tabs.courses', 'Môn học'),
                icon: BookOpen,
            },
            {
                id: 'info',
                label: t('settings.tabs.info', 'Thông tin'),
                icon: Info,
            },
        ];

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        let nextIndex: number | null = null;
        if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
            e.preventDefault();
            const nextTab = tabs[nextIndex];
            setActiveTab(nextTab.id);
            const nextEl = document.getElementById(`settings-tab-${nextTab.id}`);
            nextEl?.focus();
        }
    };

    return (
        <div className="space-y-4 pb-8 max-w-5xl mx-auto">
            {/* Compact Header + Segmented Navigation Tabs */}
            <div className="pt-1 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <h1 className="text-lg md:text-2xl font-bold text-text-primary tracking-tight flex items-center gap-2">
                            <Settings className="text-brand shrink-0" size={20} />
                            {t('settings.title')}
                        </h1>
                        <p className="text-xs text-text-secondary mt-0.5">
                            {t('settings.subtitle')}
                        </p>
                    </div>
                    <Badge variant="pending" className="font-mono text-[11px] shrink-0">
                        v{APP_VERSION}
                    </Badge>
                </div>

                {/* Segmented Tab Bar */}
                <div
                    role="tablist"
                    aria-label={t('settings.title')}
                    className="grid grid-cols-3 gap-1 p-1 bg-surface-subtle rounded-container border border-border"
                >
                    {tabs.map((tab, idx) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                id={`settings-tab-${tab.id}`}
                                role="tab"
                                type="button"
                                tabIndex={isActive ? 0 : -1}
                                aria-selected={isActive}
                                aria-controls={`settings-panel-${tab.id}`}
                                onClick={() => setActiveTab(tab.id)}
                                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                                className={`min-h-[40px] px-2 py-2 rounded-control text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                    isActive
                                        ? 'bg-surface text-brand border border-border'
                                        : 'text-text-secondary hover:text-text-primary'
                                }`}
                            >
                                <Icon size={15} className="shrink-0" />
                                <span className="truncate">{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* =========================================================
                TAB 1: DATA & PWA (Appearance, Upload, Backup/Restore, PWA, Danger Zone)
               ========================================================= */}
            {activeTab === 'data' && (
                <div
                    id="settings-panel-data"
                    role="tabpanel"
                    aria-labelledby="settings-tab-data"
                    className="space-y-4 animate-in fade-in duration-150"
                >
                    {/* Appearance Switch (Light / Dark mode only — vNext Minimal Academic Utility) */}
                    <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0">
                                {darkMode ? <Moon size={18} /> : <Sun size={18} />}
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-sm font-bold text-text-primary">
                                    {t('nav.appearance', 'Giao diện')}
                                </h2>
                                <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                                    {t('settings.appearanceDesc', 'Chọn chế độ Sáng hoặc Tối phù hợp với môi trường làm việc.')}
                                </p>
                            </div>
                        </div>

                        <div
                            role="group"
                            aria-label={t('nav.appearance', 'Giao diện')}
                            className="grid grid-cols-2 gap-1 p-1 bg-surface-subtle border border-border rounded-control shrink-0"
                        >
                            <button
                                type="button"
                                aria-pressed={!darkMode}
                                onClick={() => setDarkMode(false)}
                                className={`min-h-[36px] px-3 rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                    !darkMode
                                        ? 'bg-surface text-brand border border-border'
                                        : 'text-text-secondary hover:text-text-primary'
                                }`}
                            >
                                <Sun size={14} />
                                <span>{t('common.lightMode', 'Sáng')}</span>
                            </button>
                            <button
                                type="button"
                                aria-pressed={darkMode}
                                onClick={() => setDarkMode(true)}
                                className={`min-h-[36px] px-3 rounded-[8px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                    darkMode
                                        ? 'bg-surface text-brand border border-border'
                                        : 'text-text-secondary hover:text-text-primary'
                                }`}
                            >
                                <Moon size={14} />
                                <span>{t('common.darkMode', 'Tối')}</span>
                            </button>
                        </div>
                    </Card>

                    {/* Primary Action: Upload New Schedule + Backup/Restore */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {/* Upload New Schedule Card */}
                        <Card className="flex flex-col justify-between gap-4">
                            <div className="space-y-3">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0">
                                        <UploadCloud size={20} />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-sm font-bold text-text-primary">
                                            {t('app.uploadTitle', 'Tải tệp lịch')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                                            {t('upload.description')}
                                        </p>
                                    </div>
                                </div>

                                {/* Current active schedule summary pill */}
                                {data?.metadata && (
                                    <div className="p-3 rounded-control bg-surface-subtle border border-border text-xs space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-text-secondary font-medium">
                                                {t('report.teacher', 'Giảng viên')}:
                                            </span>
                                            <span className="font-bold text-text-primary truncate">
                                                {data.metadata.teacher}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-text-secondary font-medium">
                                                {t('nav.semester', 'Học kỳ')}:
                                            </span>
                                            <span className="font-semibold text-text-secondary font-mono text-[11px]">
                                                {data.metadata.semester} ({data.metadata.academicYear})
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                {lastScheduleDiff && lastScheduleDiff.entries.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={openDiffReview}
                                        className="w-full min-h-[40px] px-3.5 py-2 bg-surface-subtle hover:bg-brand-subtle border border-border rounded-control text-xs font-semibold text-brand flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                    >
                                        <span className="flex items-center gap-1.5 truncate">
                                            <GitCompareArrows size={15} className="shrink-0" />
                                            <span className="truncate">
                                                {t('scheduleDiff.settingsCardTitle', 'Thay đổi lịch gần nhất')} ({lastScheduleDiff.entries.length})
                                            </span>
                                        </span>
                                        <ChevronRight size={14} className="shrink-0" />
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => navigate('/', { state: { forceUpload: true } })}
                                    className="w-full min-h-[42px] px-4 py-2.5 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    <UploadCloud size={16} />
                                    {t('nav.loadData', 'Nạp dữ liệu')}
                                </button>
                            </div>
                        </Card>

                        {/* Backup & Restore Card */}
                        <BackupRestoreCard
                            onSuccess={(msg) => setToast(msg, 'success')}
                            onError={(msg) => setToast(msg, 'error')}
                        />
                    </div>

                    {/* PWA & Offline Cache Status Card */}
                    <Card>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-border">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-control bg-surface-subtle border border-border flex items-center justify-center text-text-secondary shrink-0">
                                    <Smartphone size={18} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-text-primary">
                                        {t('settings.pwaCache.title')}
                                    </h2>
                                    <p className="text-[11px] text-text-secondary">
                                        {t('settings.pwaCache.subtitle')}
                                    </p>
                                </div>
                            </div>
                            <Badge variant={isOnline ? 'live' : 'info'} showDot className="self-start sm:self-center">
                                {isOnline ? t('settings.pwaCache.online') : t('settings.pwaCache.offline')}
                            </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {!isInstalled && (
                                <button
                                    type="button"
                                    onClick={handleInstallClick}
                                    className="min-h-[40px] px-3.5 py-2 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    <Download size={14} strokeWidth={2.5} />
                                    {t('pwa.install_app', 'Cài đặt ứng dụng')}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleCheckForUpdates}
                                disabled={isChecking}
                                className={`min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                    needUpdate
                                        ? 'bg-brand-action hover:bg-brand-action-hover text-brand-on-action'
                                        : 'bg-surface-subtle hover:bg-border/40 text-text-primary border border-border'
                                } ${isChecking ? 'opacity-70 cursor-wait' : ''}`}
                            >
                                <RefreshCw size={14} className={isChecking ? 'animate-spin' : ''} />
                                {isChecking
                                    ? t('pwa.checking')
                                    : needUpdate
                                      ? t('pwa.reloadButton')
                                      : t('pwa.update_check')}
                            </button>

                            <button
                                type="button"
                                onClick={handleClearCacheClick}
                                disabled={isClearingCache}
                                className={`min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                    confirmClearCache
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-surface hover:bg-danger-subtle text-danger border border-border'
                                }`}
                            >
                                {isClearingCache
                                    ? t('settings.pwaCache.clearing')
                                    : confirmClearCache
                                      ? t('settings.pwaCache.confirmClear', 'Bấm lần nữa để xóa Cache')
                                      : t('settings.pwaCache.clearBtn', 'Xóa bộ nhớ đệm (Clear Cache)')}
                            </button>
                        </div>
                    </Card>

                    {/* Danger Zone */}
                    <DangerZoneCard onResetAll={handleResetAll} />
                </div>
            )}

            {/* =========================================================
                TAB 2: COURSES & RULES (Ending Soon Threshold, Abbrev, LT/TH)
               ========================================================= */}
            {activeTab === 'courses' && (
                <div
                    id="settings-panel-courses"
                    role="tabpanel"
                    aria-labelledby="settings-tab-courses"
                    className="space-y-4 animate-in fade-in duration-150"
                >
                    {/* Compact inline Ending Soon Threshold row */}
                    <Card>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0 mt-0.5">
                                    <BellRing size={16} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-text-primary">
                                        {t('settings.endingSoon.title')}
                                    </h2>
                                    <p className="text-xs text-text-secondary mt-0.5">
                                        {t('settings.endingSoon.description')}
                                    </p>
                                </div>
                            </div>
                            <div className="sm:w-72 shrink-0">
                                <EndingSoonThresholdCard />
                            </div>
                        </div>
                    </Card>

                    {/* Course Abbreviations & LT/TH Classification side-by-side on desktop */}
                    {data && data.allCourses.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                            <AbbreviationsCard
                                courses={data.allCourses}
                                abbrevMap={abbreviations}
                                onSave={handleSaveAbbrev}
                                onReset={handleResetAbbrev}
                            />
                            <CourseTypeCard
                                courses={data.allCourses}
                                typeMap={overrides}
                                onSave={handleSaveType}
                                onReset={handleResetType}
                            />
                        </div>
                    ) : (
                        <Card className="text-center py-8 space-y-1.5">
                            <h3 className="text-sm font-bold text-text-primary">
                                {t('settings.coursesEmptyTitle')}
                            </h3>
                            <p className="text-xs text-text-secondary max-w-md mx-auto">
                                {t('settings.coursesEmptyDesc')}
                            </p>
                        </Card>
                    )}
                </div>
            )}

            {/* =========================================================
                TAB 3: INFO & STANDARDS (Period Standards, Changelog, Contact)
               ========================================================= */}
            {activeTab === 'info' && (
                <div
                    id="settings-panel-info"
                    role="tabpanel"
                    aria-labelledby="settings-tab-info"
                    className="space-y-4 animate-in fade-in duration-150"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Period Standards Trigger Card */}
                        <button
                            type="button"
                            onClick={() => setShowPeriods(true)}
                            className="w-full text-left p-4 rounded-container bg-surface border border-border hover:border-border-strong transition-colors flex items-center justify-between gap-3 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0">
                                    <Clock size={18} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-sm font-bold text-text-primary truncate">
                                        {t('about.periodStandards', 'Quy chuẩn thời gian tiết giảng')}
                                    </h2>
                                    <p className="text-xs text-text-secondary truncate mt-0.5">
                                        {t('about.note')}
                                    </p>
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className="text-text-muted group-hover:text-brand shrink-0 transition-transform group-hover:translate-x-0.5"
                            />
                        </button>

                        {/* Changelog Trigger Card */}
                        <button
                            type="button"
                            onClick={() => setShowChangelog(true)}
                            className="w-full text-left p-4 rounded-container bg-surface border border-border hover:border-border-strong transition-colors flex items-center justify-between gap-3 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0">
                                    <Sparkles size={18} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-sm font-bold text-text-primary truncate">
                                        {t('about.changelog', 'Changelog')} (v{APP_VERSION})
                                    </h2>
                                    <p className="text-xs text-text-secondary truncate mt-0.5">
                                        {t('about.description')}
                                    </p>
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className="text-text-muted group-hover:text-brand shrink-0 transition-transform group-hover:translate-x-0.5"
                            />
                        </button>
                    </div>

                    {/* About & Contact Card */}
                    <Card className="text-center space-y-4">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-control bg-brand-subtle text-brand text-xs font-bold mb-2">
                                TdyTime v{APP_VERSION}
                            </div>
                            <p className="text-xs text-text-secondary max-w-md mx-auto">
                                {t('common.copyright')}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <a
                                href="mailto:tdyphan@gmail.com"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-surface-subtle hover:bg-brand-subtle border border-border text-text-secondary hover:text-brand text-xs font-semibold transition-colors"
                            >
                                <Mail size={14} /> Email
                            </a>
                            <a
                                href="https://github.com/rinaheart/tdytime"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-surface-subtle hover:bg-brand-subtle border border-border text-text-secondary hover:text-brand text-xs font-semibold transition-colors"
                            >
                                <Code2 size={14} /> GitHub
                            </a>
                            <a
                                href="https://time.tdy.io.vn/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-surface-subtle hover:bg-brand-subtle border border-border text-text-secondary hover:text-brand text-xs font-semibold transition-colors"
                            >
                                <Globe size={14} /> Web
                            </a>
                        </div>
                    </Card>
                </div>
            )}

            {/* =========================================================
                MODALS: Period Standards & Changelog
               ========================================================= */}
            {showPeriods && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="period-standards-modal-title"
                    onClick={() => setShowPeriods(false)}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface w-full max-w-2xl rounded-dialog shadow-modal border border-border overflow-hidden flex flex-col max-h-[85vh]"
                    >
                        <div className="p-5 border-b border-border flex items-center justify-between bg-surface-subtle">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <h2
                                        id="period-standards-modal-title"
                                        className="font-bold text-text-primary leading-tight"
                                    >
                                        {t('about.periodStandards', 'Quy chuẩn thời gian tiết giảng')}
                                    </h2>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPeriods(false)}
                                aria-label={t('common.close', 'Đóng')}
                                className="w-8 h-8 rounded-control flex items-center justify-center text-text-muted hover:bg-surface hover:text-text-primary transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div
                            tabIndex={0}
                            className="flex-1 overflow-y-auto p-5 custom-scrollbar focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                        >
                            <PeriodStandardsCard />
                        </div>

                        <div className="p-4 border-t border-border bg-surface-subtle text-center">
                            <button
                                type="button"
                                onClick={() => setShowPeriods(false)}
                                className="px-6 py-2 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors cursor-pointer"
                            >
                                {t('common.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showChangelog && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="changelog-modal-title"
                    onClick={() => setShowChangelog(false)}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface w-full max-w-lg rounded-dialog shadow-modal border border-border overflow-hidden flex flex-col max-h-[80vh]"
                    >
                        <div className="p-5 border-b border-border flex items-center justify-between bg-surface-subtle">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand">
                                    <Sparkles size={20} />
                                </div>
                                <div>
                                    <h2
                                        id="changelog-modal-title"
                                        className="font-bold text-text-primary leading-tight"
                                    >
                                        {t('about.changelog', 'Changelog')}
                                    </h2>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowChangelog(false)}
                                aria-label={t('common.close', 'Đóng')}
                                className="w-8 h-8 rounded-control flex items-center justify-center text-text-muted hover:bg-surface hover:text-text-primary transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div
                            tabIndex={0}
                            className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                        >
                            {Array.isArray(changelogItems) &&
                                changelogItems.map((ver, idx) => (
                                    <div
                                        key={ver.version}
                                        className="relative pl-6 border-l-2 border-border last:border-transparent pb-1"
                                    >
                                        <div
                                            className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-surface ${
                                                idx === 0
                                                    ? 'bg-brand-action ring-4 ring-brand-subtle'
                                                    : 'bg-text-muted'
                                            }`}
                                        />

                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`text-sm font-bold tracking-tight ${
                                                        idx === 0 ? 'text-brand' : 'text-text-primary'
                                                    }`}
                                                >
                                                    {ver.version}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-medium text-text-muted flex items-center gap-1">
                                                <Tag size={10} /> {ver.date}
                                            </span>
                                        </div>

                                        <ul className="space-y-2">
                                            {ver.changes.map((change, cIdx) => (
                                                <li
                                                    key={cIdx}
                                                    className="text-xs text-text-secondary leading-relaxed flex items-start gap-2"
                                                >
                                                    <CheckCircle2
                                                        size={13}
                                                        className="text-success shrink-0 mt-0.5"
                                                    />
                                                    <span>{change}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                        </div>

                        <div className="p-4 border-t border-border bg-surface-subtle text-center">
                            <button
                                type="button"
                                onClick={() => setShowChangelog(false)}
                                className="px-6 py-2 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors cursor-pointer"
                            >
                                {t('common.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SettingsView;
