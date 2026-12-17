/**
 * StatisticsView — Mobile-First "Segmented Focus" Analytics Dashboard (Option 1).
 * Orchestrates core progress cards at the top and lazy-mounts analytical tabs below.
 * Uses precomputed sessionsIndex (O(N) single pass) via calculateScheduleProgress.
 */

import React, { useMemo, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Calendar,
    Clock,
    Activity,
    Zap,
    Users,
    MapPin,
    LayoutGrid,
    CalendarCheck,
    ChevronRight,
    TrendingUp,
    Layers,
} from 'lucide-react';
import { useScheduleStore } from '@/core/stores';
import { getDisplayWeekNumber } from '@/core/schedule/khdt';
import {
    StatsHeader,
    ProgressCard,
    GroupProgressCard,
    InsightCard,
    TeachingStructureCard,
    TopSubjectsCard,
    CoTeachersTable,
} from './cards';
import { HeatmapChart, WeeklyTrendChart, DailyBarChart } from './charts';
import {
    calculateScheduleProgress,
    type GroupProgressSortBy,
    type SortDirection,
} from './stats.utils';
import { EmptyState } from '@/ui';
import { useExamStore } from '@/core/stores/exam.store';
import { useLocation, useNavigate } from 'react-router-dom';
import { getExamDateRange } from '@/core/exam/exam.utils';
import { useCalculatedTime } from '@/core/hooks/useCalculatedTime';

const CHART_COLOR = 'rgb(var(--brand-chart))';
const EMPTY_ARRAY: never[] = [];

type StatsTab = 'overview' | 'trends' | 'details';
const TAB_ORDER: StatsTab[] = ['overview', 'trends', 'details'];

const VALID_SORT_BY = new Set<GroupProgressSortBy>([
    'course',
    'classGroup',
    'periods',
    'sessions',
]);

interface StatisticsLocationState {
    autoExpandGroupProgress?: boolean;
    sortBy?: GroupProgressSortBy;
    sortDir?: SortDirection;
}

const StatisticsView: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const navState = (location.state as StatisticsLocationState | null) ?? null;
    const autoExpandGroupProgress = navState?.autoExpandGroupProgress === true;
    const initialSortBy =
        navState?.sortBy && VALID_SORT_BY.has(navState.sortBy) ? navState.sortBy : undefined;
    const initialSortDir =
        navState?.sortDir === 'asc' || navState?.sortDir === 'desc' ? navState.sortDir : undefined;
    const data = useScheduleStore((s) => s.data);
    const metrics = useScheduleStore((s) => s.metrics);
    const sessionsIndex = useScheduleStore((s) => s.sessionsIndex);
    const hasExamData = useExamStore((s) => !!s.data);
    const examSessions = useExamStore((s) => s.data?.sessions ?? EMPTY_ARRAY);
    const examCount = examSessions.length;
    const examDateRange = useMemo(() => getExamDateRange(examSessions), [examSessions]);

    const now = useCalculatedTime(30000); // 30s tick for stats view

    const [isCollapsed, setIsCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState<StatsTab>('overview');
    const tabRefs = useRef<Record<StatsTab, HTMLButtonElement | null>>({
        overview: null,
        trends: null,
        details: null,
    });

    const teacherName = data?.metadata.teacher || '';

    const weeklyData = useMemo(() => {
        if (!metrics || !data) return EMPTY_ARRAY;
        return data.weeks.map((w, idx) => {
            const displayWeek = getDisplayWeekNumber(w.dateRange, w.weekNumber ?? idx + 1);
            const hours = metrics.hoursByWeek[w.weekNumber] ?? 0;
            return { name: `T${displayWeek}`, value: hours };
        });
    }, [metrics, data]);

    const heatmapWeekNumbers = useMemo(() => {
        if (!data) return EMPTY_ARRAY;
        return data.weeks.map((w, idx) => getDisplayWeekNumber(w.dateRange, w.weekNumber ?? idx + 1));
    }, [data]);

    const dailyData = useMemo(() => {
        if (!metrics) return EMPTY_ARRAY;
        return Object.entries(metrics.hoursByDay).map(([, h], i) => ({ name: t(`days.${i}`), value: h }));
    }, [metrics, t]);

    const { progress, groupProgress } = useMemo(
        () => calculateScheduleProgress(data, sessionsIndex, now, teacherName),
        [data, sessionsIndex, now, teacherName]
    );

    const handleTabKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            const currentIndex = TAB_ORDER.indexOf(activeTab);
            if (currentIndex === -1) return;

            let nextIndex = -1;
            if (e.key === 'ArrowRight') {
                nextIndex = (currentIndex + 1) % TAB_ORDER.length;
            } else if (e.key === 'ArrowLeft') {
                nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
            } else if (e.key === 'Home') {
                nextIndex = 0;
            } else if (e.key === 'End') {
                nextIndex = TAB_ORDER.length - 1;
            }

            if (nextIndex !== -1) {
                e.preventDefault();
                const nextTab = TAB_ORDER[nextIndex];
                setActiveTab(nextTab);
                tabRefs.current[nextTab]?.focus();
            }
        },
        [activeTab]
    );

    if (!data || !metrics) {
        return <EmptyState type="NO_DATA" variant="today" />;
    }

    const avgLoad = metrics.totalWeeks > 0 ? metrics.totalHours / metrics.totalWeeks : 0;
    const intensityStatus =
        avgLoad > 20 ? t('stats.levels.high') : avgLoad > 12 ? t('stats.levels.medium') : t('stats.levels.low');

    const eveningSessions = metrics.shiftStats.evening.sessions;
    const eveningDisplay = eveningSessions > 0 ? `${eveningSessions} ${t('common.sessions')}` : '—';

    const weekendWarningItem = metrics.warnings.find((w) => w.key === 'stats.warningsList.weekend');
    const weekendSessionsCount = weekendWarningItem ? Number(weekendWarningItem.params?.count) || 0 : 0;
    const weekendDisplay = weekendSessionsCount > 0 ? `${weekendSessionsCount} ${t('common.sessions')}` : '—';

    const avgLoadDisplay =
        avgLoad > 0 ? (
            <span>
                {avgLoad.toFixed(1)}
                <span className="text-xs font-medium text-text-muted ml-1 lowercase">
                    {t('common.periods')}
                </span>
            </span>
        ) : (
            '—'
        );

    const maxClassPeriods = metrics.classDistribution[0]?.periods || 1;
    const maxRoomPeriods = metrics.topRooms[0]?.periods || 1;

    const tabs: { id: StatsTab; label: string; icon: typeof LayoutGrid }[] = [
        { id: 'overview', label: t('stats.tabs.overview', 'Tổng quan'), icon: LayoutGrid },
        { id: 'trends', label: t('stats.tabs.trends', 'Xu hướng'), icon: TrendingUp },
        { id: 'details', label: t('stats.tabs.details', 'Lớp & Phòng'), icon: Layers },
    ];

    return (
        <div className="space-y-4 md:space-y-5 pt-1 pb-6 animate-in fade-in duration-300 font-sans">
            {/* 1. Header KPI */}
            <StatsHeader isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />

            {/* 2. General Progress Card */}
            <ProgressCard
                progress={progress}
                currentDate={now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
            />

            {/* 3. Progress by Group/Class (Always visible alongside General Progress Card; table rows lazy-mounted) */}
            <GroupProgressCard
                groups={groupProgress}
                initialExpanded={autoExpandGroupProgress}
                initialSortBy={initialSortBy}
                initialSortDir={initialSortDir}
            />

            {!isCollapsed && (
                <div className="space-y-4 md:space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {/* 4. Mobile-First Segmented Tab Control (min 44x44px touch target, WAI-ARIA tablist) */}
                    <div
                        role="tablist"
                        aria-label={t('stats.overview', 'Tổng quan hoạt động')}
                        onKeyDown={handleTabKeyDown}
                        className="bg-surface-subtle p-1 rounded-container grid grid-cols-3 gap-1 border border-border"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    ref={(el) => {
                                        tabRefs.current[tab.id] = el;
                                    }}
                                    id={`stats-tab-${tab.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={isActive ? `stats-panel-${tab.id}` : undefined}
                                    tabIndex={isActive ? 0 : -1}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`min-h-[44px] px-1.5 sm:px-3 py-2 rounded-control text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap min-w-0 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                        isActive
                                            ? 'bg-surface text-brand border-border'
                                            : 'text-text-secondary hover:text-text-primary border-transparent'
                                    }`}
                                >
                                    <Icon size={14} className="shrink-0" />
                                    <span className="truncate">{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* 5. Lazy-Mounted Tab Panels */}
                    {activeTab === 'overview' && (
                        <div
                            id="stats-panel-overview"
                            role="tabpanel"
                            aria-labelledby="stats-tab-overview"
                            tabIndex={0}
                            className="space-y-4 md:space-y-5 animate-in fade-in duration-200 focus-visible:outline-none"
                        >
                            {/* Teaching Structure */}
                            <TeachingStructureCard />

                            {/* Flat Metric Group: 4 Activity Insights (2x2 on mobile, 4-col on desktop) */}
                            <div
                                role="region"
                                aria-label={t('stats.overview', 'Chỉ số hoạt động')}
                                className="bg-surface rounded-container border border-border overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border"
                            >
                                <InsightCard
                                    icon={Activity}
                                    title={t('stats.intensity')}
                                    value={intensityStatus}
                                    isAlert={avgLoad > 20}
                                />
                                <InsightCard
                                    icon={Zap}
                                    title={t('stats.avgLoad')}
                                    value={avgLoadDisplay}
                                    isAlert={avgLoad > 20}
                                />
                                <InsightCard
                                    icon={Clock}
                                    title={t('stats.eveningTeaching')}
                                    value={eveningDisplay}
                                    isAlert={eveningSessions > 0}
                                />
                                <InsightCard
                                    icon={Calendar}
                                    title={t('stats.weekendTeaching')}
                                    value={weekendDisplay}
                                    isAlert={weekendSessionsCount > 0}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === 'trends' && (
                        <div
                            id="stats-panel-trends"
                            role="tabpanel"
                            aria-labelledby="stats-tab-trends"
                            tabIndex={0}
                            className="space-y-4 md:space-y-5 animate-in fade-in duration-200 focus-visible:outline-none"
                        >
                            {/* Heatmap Distribution */}
                            <div className="bg-surface rounded-container border border-border p-4 md:p-5 flex flex-col justify-between">
                                <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <LayoutGrid size={16} className="text-brand shrink-0" />{' '}
                                    {t('stats.heatmapTitle')}
                                </h2>
                                <div className="flex-1 w-full min-w-0">
                                    <HeatmapChart data={metrics.heatmapData} weekNumbers={heatmapWeekNumbers} />
                                </div>
                            </div>

                            {/* Weekly & Daily Trend Charts */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                                <WeeklyTrendChart data={weeklyData} color={CHART_COLOR} />
                                <DailyBarChart data={dailyData} color={CHART_COLOR} />
                            </div>
                        </div>
                    )}

                    {activeTab === 'details' && (
                        <div
                            id="stats-panel-details"
                            role="tabpanel"
                            aria-labelledby="stats-tab-details"
                            tabIndex={0}
                            className="space-y-4 md:space-y-5 animate-in fade-in duration-200 focus-visible:outline-none"
                        >
                            {/* Top Subjects + Classes + Classrooms */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5 items-stretch">
                                <TopSubjectsCard />

                                {/* Top Student Classes — Flat Single-Elevation List */}
                                <div className="bg-surface p-4 md:p-5 rounded-container border border-border flex flex-col h-full">
                                    <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-5 flex items-center gap-2">
                                        <Users size={15} className="text-brand shrink-0" /> {t('stats.topClasses')}
                                    </h2>
                                    {metrics.classDistribution.length === 0 ? (
                                        <p className="text-xs text-text-muted py-4 text-center">
                                            {t('common.noData', 'Không có dữ liệu')}
                                        </p>
                                    ) : (
                                        <div className="flex-1 flex flex-col justify-between divide-y divide-border">
                                            {metrics.classDistribution.slice(0, 6).map((c, i) => {
                                                const pct = Math.min(
                                                    100,
                                                    Math.max(0, Math.round((c.periods / maxClassPeriods) * 100))
                                                );
                                                return (
                                                    <div
                                                        key={`${c.className}-${i}`}
                                                        className="py-2.5 first:pt-0 last:pb-0 space-y-1.5"
                                                    >
                                                        <div className="flex justify-between items-center gap-2 text-xs">
                                                            <span
                                                                className="font-semibold text-text-primary truncate min-w-0"
                                                                title={c.className || t('common.unknown', 'Chưa rõ')}
                                                            >
                                                                {c.className || t('common.unknown', 'Chưa rõ')}
                                                            </span>
                                                            <span className="font-num tabular-nums font-bold text-text-primary shrink-0">
                                                                {c.periods}
                                                            </span>
                                                        </div>
                                                        <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-brand-chart rounded-full transition-all duration-500"
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Top Classrooms — Flat Single-Elevation List */}
                                <div className="bg-surface p-4 md:p-5 rounded-container border border-border flex flex-col h-full">
                                    <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-5 flex items-center gap-2">
                                        <MapPin size={15} className="text-brand shrink-0" />{' '}
                                        {t('stats.topClassrooms')}
                                    </h2>
                                    {metrics.topRooms.length === 0 ? (
                                        <p className="text-xs text-text-muted py-4 text-center">
                                            {t('common.noData', 'Không có dữ liệu')}
                                        </p>
                                    ) : (
                                        <div className="flex-1 flex flex-col justify-between divide-y divide-border">
                                            {metrics.topRooms.slice(0, 6).map((r, i) => {
                                                const pct = Math.min(
                                                    100,
                                                    Math.max(0, Math.round((r.periods / maxRoomPeriods) * 100))
                                                );
                                                const roomLabel = r.room?.trim() || t('common.unknown', 'Chưa rõ');
                                                return (
                                                    <div
                                                        key={`${roomLabel}-${i}`}
                                                        className="py-2.5 first:pt-0 last:pb-0 space-y-1.5"
                                                    >
                                                        <div className="flex justify-between items-center gap-2 text-xs">
                                                            <span
                                                                className="font-semibold text-text-primary truncate min-w-0"
                                                                title={roomLabel}
                                                            >
                                                                {roomLabel}
                                                            </span>
                                                            <span className="font-num tabular-nums font-bold text-text-primary shrink-0">
                                                                {r.periods}
                                                            </span>
                                                        </div>
                                                        <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-brand-chart rounded-full transition-all duration-500"
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Co-teachers */}
                            <CoTeachersTable />
                        </div>
                    )}

                    {/* 6. Exam Schedule — Persistent Flat Bottom Banner */}
                    {hasExamData && (
                        <button
                            type="button"
                            onClick={() => navigate('/exam')}
                            className="w-full min-h-[44px] bg-surface p-4 rounded-container border border-border cursor-pointer transition-colors hover:border-border-strong active:scale-[0.99] flex items-center justify-between group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <CalendarCheck
                                    size={20}
                                    strokeWidth={1.5}
                                    className="text-brand shrink-0"
                                />
                                <div className="min-w-0">
                                    <p className="font-bold text-sm text-text-primary truncate">
                                        {t('exam.statsCard', 'Lịch coi thi học kỳ này')}
                                    </p>
                                    <p className="text-xs text-text-muted truncate">
                                        {examCount} {t('common.sessions', 'buổi')} • {examDateRange}
                                    </p>
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className="text-text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all shrink-0"
                            />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default React.memo(StatisticsView);
