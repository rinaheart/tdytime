/**
 * TodayView — Main Today Dashboard
 * Orchestrates header, session list, empty states, and next teaching preview.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ChevronRight, PartyPopper } from 'lucide-react';
import { useScheduleStore, useUIStore } from '@/core/stores';
import { calculateScheduleProgress } from '@/views/statistics/stats.utils';
import { useTodayData } from './useTodayData';
import TodayHeader from './TodayHeader';
import SessionList from './SessionList';
import { EmptyState } from '@/ui';
import NextTeachingSection from './NextTeachingSection';

const TodayView: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const data = useScheduleStore((s) => s.data);
    const sessionsIndex = useScheduleStore((s) => s.sessionsIndex);
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);
    const { 
        now, dateInfo, dayOfWeekIdx, displayState, todaySessions, 
        nextTeaching, greeting, daysUntilSemester, isWeekEmpty, 
        currentWeekRange, isSemesterOver 
    } = useTodayData();

    const isFinished = todaySessions.length > 0 && todaySessions.every((s) => s.status === 'COMPLETED');
    const teacherName = data?.metadata?.teacher || '';

    const endingSoonGroups = useMemo(() => {
        if (
            endingSoonThreshold <= 0 ||
            !data ||
            sessionsIndex.length === 0 ||
            isSemesterOver ||
            displayState === 'BEFORE_SEMESTER' ||
            displayState === 'AFTER_SEMESTER'
        ) {
            return [];
        }
        const { groupProgress } = calculateScheduleProgress(data, sessionsIndex, now, teacherName);
        return groupProgress.filter(
            (g) => g.remainingSessions >= 1 && g.remainingSessions <= endingSoonThreshold
        );
    }, [endingSoonThreshold, data, sessionsIndex, now, teacherName, isSemesterOver, displayState]);

    const showEndingSoonBanner =
        endingSoonThreshold > 0 &&
        endingSoonGroups.length > 0 &&
        !isSemesterOver &&
        displayState !== 'BEFORE_SEMESTER' &&
        displayState !== 'AFTER_SEMESTER';

    return (
        <div className="max-w-3xl mx-auto pb-6 animate-in fade-in duration-300">
            <TodayHeader dayOfWeekIdx={dayOfWeekIdx} dateInfo={dateInfo} greeting={greeting} nowTs={now.getTime()} />

            <section aria-label="Lịch hôm nay" className="mt-0">
                {/* Semester Completion Banner (Unified Style) */}
                <div 
                    className={`
                        px-2 overflow-hidden transition-all duration-500 ease-in-out
                        ${isSemesterOver && displayState === 'HAS_SESSIONS' 
                            ? 'max-h-[400px] opacity-100 mb-8' 
                            : 'max-h-0 opacity-0 mb-0'
                        }
                    `}
                    aria-live="polite"
                >
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border-2 border-accent-600 dark:border-accent-500 shadow-xl shadow-accent-500/10 ring-1 ring-accent-500/10 flex flex-col items-center justify-center transition-all">
                        <div className="mb-4">
                            <PartyPopper size={48} className="text-accent-600 dark:text-accent-400" />
                        </div>

                        <h2 className="text-base font-bold mb-1 text-slate-800 dark:text-slate-200">
                            {t('stats.today.emptyStates.afterSemester')}
                        </h2>

                        <div className="mb-4 text-slate-500 dark:text-slate-400 text-sm max-w-xs mx-auto">
                            {t('stats.today.emptyStates.afterSemesterHint')}
                        </div>

                        <button
                            onClick={() => navigate('/stats')}
                            className="text-xs font-bold text-accent-600 dark:text-accent-400 hover:text-accent-700 dark:hover:text-accent-300 transition-colors cursor-pointer bg-white dark:bg-slate-800 px-4 py-2 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 hover:border-accent-200 dark:hover:border-accent-800"
                        >
                            {t('stats.today.afterSemester.action', { defaultValue: 'Xem thống kê' })}
                        </button>
                    </div>
                </div>

                {displayState === 'HAS_SESSIONS' ? (
                    <SessionList sessions={todaySessions} />
                ) : (
                    <EmptyState type={displayState} daysUntilStart={daysUntilSemester} isWeekEmpty={isWeekEmpty} currentWeekRange={currentWeekRange} />
                )}

                {showEndingSoonBanner && (
                    <div className="px-2 mt-4">
                        <div
                            role="status"
                            className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 px-3.5 py-2 flex items-center justify-between gap-2.5"
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <AlertTriangle
                                    size={16}
                                    strokeWidth={2.2}
                                    className="text-amber-600 dark:text-amber-400 shrink-0"
                                    aria-hidden="true"
                                />
                                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 font-num leading-snug truncate">
                                    {t('endingSoon.bannerText', {
                                        count: endingSoonGroups.length,
                                        threshold: endingSoonThreshold,
                                        defaultValue: `Có ${endingSoonGroups.length} lớp sắp kết thúc (≤ ${endingSoonThreshold} buổi)`,
                                    })}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    navigate('/stats', {
                                        state: {
                                            autoExpandGroupProgress: true,
                                            sortBy: 'sessions',
                                            sortDir: 'desc',
                                        },
                                    })
                                }
                                className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 transition-colors cursor-pointer shrink-0 inline-flex items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                            >
                                <span>{t('endingSoon.viewAction', { defaultValue: 'Xem' })}</span>
                                <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                )}

                {nextTeaching && displayState !== 'AFTER_SEMESTER' && (
                    <NextTeachingSection nextTeaching={nextTeaching} displayState={displayState} isTodayFinished={isFinished} isWeekEmpty={isWeekEmpty} now={now} />
                )}
            </section>
        </div>
    );
};

export default React.memo(TodayView);
