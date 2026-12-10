/**
 * SessionList — Today's session cards with status grouping.
 * Active sessions (LIVE/PENDING) shown as full cards,
 * completed sessions consolidated into a compact list.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Play } from 'lucide-react';
import SessionCard from '@/views/shared/SessionCard';
import { useScheduleStore, useUIStore } from '@/core/stores';
import { formatClassDisplay } from '@/core/schedule/schedule.utils';
import { remainingFromThisSession } from '@/views/statistics/stats.utils';
import type { SessionWithStatus } from './today.types';

interface SessionListProps {
    sessions: SessionWithStatus[];
}

const SessionList: React.FC<SessionListProps> = ({ sessions }) => {
    const { t } = useTranslation();
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    const sessionsIndex = useScheduleStore((s) => s.sessionsIndex);
    const teacherName = useScheduleStore((s) => s.data?.metadata?.teacher || '');
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);

    const { completedSessions, activeSessions, pendingCount, totalPeriods } = useMemo(
        () =>
            sessions.reduce(
                (acc, s) => {
                    if (s.status === 'COMPLETED') {
                        acc.completedSessions.push(s);
                    } else {
                        acc.activeSessions.push(s);
                        if (s.status === 'PENDING') {
                            acc.pendingCount++;
                        }
                    }
                    acc.totalPeriods += s.periodCount;
                    return acc;
                },
                {
                    completedSessions: [] as SessionWithStatus[],
                    activeSessions: [] as SessionWithStatus[],
                    pendingCount: 0,
                    totalPeriods: 0,
                }
            ),
        [sessions]
    );

    const activeRemainingList = useMemo(() => {
        if (endingSoonThreshold <= 0 || activeSessions.length === 0) return [];
        return activeSessions.map((session) =>
            remainingFromThisSession(session, sessionsIndex, teacherName)
        );
    }, [endingSoonThreshold, activeSessions, sessionsIndex, teacherName]);

    const isTodayFinished = sessions.length > 0 && activeSessions.length === 0;

    return (
        <div className="px-2">
            {/* Section Header */}
            <div className="flex flex-wrap items-center justify-between gap-y-1 mb-3">
                <div className="flex items-center gap-2">
                    <Play
                        size={12}
                        fill="currentColor"
                        aria-hidden="true"
                        className={!isTodayFinished ? 'text-brand shrink-0' : 'text-text-muted shrink-0'}
                    />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                        {isTodayFinished
                            ? t('stats.today.summaryCompleted', { sessions: sessions.length, periods: totalPeriods })
                            : t('stats.today.summaryTotal', { sessions: sessions.length, periods: totalPeriods })}
                    </h2>
                </div>
                {!isTodayFinished && pendingCount > 0 && (
                    <div className="flex items-center gap-2 text-xs ml-auto">
                        <span className="text-text-muted font-medium whitespace-nowrap">
                            {t('stats.today.upcomingCount', { count: pendingCount })}
                        </span>
                    </div>
                )}
            </div>

            {/* Cards */}
            <div className="space-y-3">
                {activeSessions.map((session, idx) => (
                    <SessionCard
                        key={`${session.courseCode}-${idx}`}
                        session={session}
                        status={session.status}
                        abbreviations={abbreviations}
                        startTimeStr={session.startTimeStr}
                        endTimeStr={session.endTimeStr}
                        remainingSessions={activeRemainingList[idx]}
                    />
                ))}

                {completedSessions.length > 0 && (
                    <div className="bg-surface-subtle border border-border rounded-container p-4 mt-5">
                        {!isTodayFinished && (
                            <h3 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-3">
                                {t('common.completedItem')}
                            </h3>
                        )}
                        <div className="space-y-3">
                            {completedSessions.map((s, idx) => (
                                <div key={idx} className="flex items-start gap-2.5 text-sm">
                                    <div className="flex items-center gap-1 font-semibold shrink-0 min-w-[82px] text-xs font-num tabular-nums pt-0.5">
                                        <span className="text-text-muted">{s.startTimeStr}</span>
                                        <span className="text-text-disabled font-normal">/</span>
                                        <span className="text-text-muted font-medium">{s.endTimeStr}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span
                                            title={s.courseName}
                                            className="font-medium text-text-secondary line-clamp-2 block"
                                        >
                                            {abbreviations[s.courseName] || s.courseName}
                                        </span>
                                    </div>
                                    <div className="hidden md:block shrink-0 text-right ml-2 min-w-0 max-w-[130px] pt-0.5">
                                        <span className="text-xs text-text-muted font-medium truncate block">
                                            {formatClassDisplay(s)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(SessionList);
