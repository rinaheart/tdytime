/**
 * NextTeachingSection — Preview of the next teaching day.
 * Displays date, session count, and preview of first 2 sessions.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useScheduleStore, useUIStore } from '@/core/stores';
import { getPeriodTimes } from '@/core/constants';
import { formatRoom, formatClassDisplay } from '@/core/schedule/schedule.utils';
import type { CourseSession } from '@/core/schedule/schedule.types';
import { InlinePracticeIndicator } from '@/views/shared/SessionCard';
import EndingSoonBadge from '@/views/shared/EndingSoonBadge';
import { remainingFromThisSession } from '@/views/statistics/stats.utils';
import type { NextTeachingInfo, DisplayState } from './today.types';

interface NextTeachingSectionProps {
    nextTeaching: NextTeachingInfo;
    displayState: DisplayState;
    isTodayFinished: boolean;
    isWeekEmpty?: boolean;
    now: Date;
}

const getTimeStr = (session: CourseSession) => {
    const startP = parseInt(session.timeSlot.split('-')[0]);
    const times = getPeriodTimes(session.type);
    const periodStart = times[startP];
    return periodStart ? `${String(periodStart.start[0]).padStart(2, '0')}:${String(periodStart.start[1]).padStart(2, '0')}` : '07:00';
};

const NextTeachingSection: React.FC<NextTeachingSectionProps> = ({ nextTeaching, displayState, isTodayFinished, isWeekEmpty, now }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    const setCurrentWeekIndex = useScheduleStore((s) => s.setCurrentWeekIndex);
    const sessionsIndex = useScheduleStore((s) => s.sessionsIndex);
    const teacherName = useScheduleStore((s) => s.data?.metadata?.teacher || '');
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);

    const firstSessionRemaining = useMemo(() => {
        if (endingSoonThreshold <= 0 || !nextTeaching.sessions[0]) return undefined;
        return remainingFromThisSession(nextTeaching.sessions[0], sessionsIndex, teacherName);
    }, [endingSoonThreshold, nextTeaching.sessions, sessionsIndex, teacherName]);

    const dayNames = [t('days.6'), t('days.0'), t('days.1'), t('days.2'), t('days.3'), t('days.4'), t('days.5')];
    const dayName = dayNames[nextTeaching.date.getDay()];
    const dateStr = `${String(nextTeaching.date.getDate()).padStart(2, '0')}/${String(nextTeaching.date.getMonth() + 1).padStart(2, '0')}/${nextTeaching.date.getFullYear()}`;

    // Relative time calculation (uses mock-aware `now`)
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const target = new Date(nextTeaching.date); target.setHours(0, 0, 0, 0);
    const daysUntil = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const relativeLabel = daysUntil === 1 ? t('stats.today.tomorrow', { defaultValue: 'Ngày mai' })
        : daysUntil >= 2 && daysUntil <= 3 ? t('stats.today.inDays', { defaultValue: 'Sau {{count}} ngày', count: daysUntil })
        : null;

    const isBeforeSemester = displayState === 'BEFORE_SEMESTER';
    const isNoSessions = displayState === 'NO_SESSIONS';
    const showHighlight = isTodayFinished || isBeforeSemester || isNoSessions;

    const handleClick = () => {
        setCurrentWeekIndex(nextTeaching.weekIdx);
        if (isWeekEmpty) {
            navigate('/semester', { state: { autoExpandWeek: nextTeaching.weekIdx } });
        } else {
            navigate('/week');
        }
    };

    return (
        <div className="px-2 mt-8">
            <div className="flex items-center gap-2 mb-3">
                <Play
                    size={12}
                    fill="currentColor"
                    aria-hidden="true"
                    className={showHighlight ? 'text-brand shrink-0' : 'text-text-muted shrink-0'}
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    {isBeforeSemester ? t('stats.today.firstOfSemester') : t('stats.today.next')}
                </h2>
            </div>

            <button
                type="button"
                onClick={handleClick}
                className={`w-full text-left rounded-container p-4 md:p-5 bg-surface border border-border border-l-[3px] transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                    showHighlight
                        ? 'border-l-brand hover:border-border-strong hover:border-l-brand'
                        : 'border-l-brand/70 hover:border-border-strong hover:border-l-brand'
                }`}
            >
                <div className="mb-3.5">
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                        <p className="flex flex-wrap items-center gap-1.5 text-xs leading-tight pt-1">
                            {relativeLabel && (
                                <>
                                    <span
                                        className={`normal-case font-semibold ${
                                            daysUntil === 1 ? 'text-brand' : 'text-text-secondary'
                                        }`}
                                    >
                                        {relativeLabel}
                                    </span>
                                    <span aria-hidden="true" className="text-text-muted select-none">
                                        ·
                                    </span>
                                </>
                            )}
                            <span className="font-num tabular-nums font-bold text-text-primary">
                                {getTimeStr(nextTeaching.sessions[0])}
                            </span>
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0 -mt-0.5 -mr-1">
                            <EndingSoonBadge remainingSessions={firstSessionRemaining} />
                            <div
                                className={`shrink-0 w-8 h-8 rounded-control flex items-center justify-center transition-colors ${
                                    showHighlight
                                        ? 'text-brand bg-brand-subtle group-hover:bg-brand-100 dark:group-hover:bg-brand-900/50'
                                        : 'text-text-muted bg-transparent group-hover:bg-surface-subtle'
                                }`}
                            >
                                <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
                            </div>
                        </div>
                    </div>

                    {(() => {
                        const firstSession = nextTeaching.sessions[0];
                        const firstRoom = formatRoom(firstSession.room);
                        const firstClass = formatClassDisplay(firstSession);
                        const hasPrecedingMeta = Boolean(firstRoom || firstClass);

                        return (
                            <div className="flex-1 min-w-0 pr-2">
                                <h3
                                    title={firstSession.courseName}
                                    className="text-[15px] leading-snug line-clamp-2 mb-1 font-semibold text-text-primary"
                                >
                                    {abbreviations[firstSession.courseName] || firstSession.courseName}
                                </h3>
                                <div className="flex items-center gap-1.5 text-xs font-medium mt-1.5 min-w-0">
                                    {firstRoom && (
                                        <span
                                            title={firstRoom}
                                            className="truncate max-w-[50%] shrink-0 font-semibold text-text-primary"
                                        >
                                            {firstRoom}
                                        </span>
                                    )}
                                    {firstRoom && firstClass && (
                                        <span aria-hidden="true" className="text-text-muted select-none shrink-0">
                                            ·
                                        </span>
                                    )}
                                    {firstClass && (
                                        <span title={firstClass} className="truncate min-w-0 text-text-secondary">
                                            {firstClass}
                                        </span>
                                    )}
                                    <InlinePracticeIndicator type={firstSession.type} withSeparator={hasPrecedingMeta} />
                                </div>
                            </div>
                        );
                    })()}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-border">
                    <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-num tabular-nums">
                        {dayName}, {dateStr}
                    </span>
                    <span aria-hidden="true" className="h-1 w-1 rounded-full bg-border-strong shrink-0" />
                    <p className="text-xs font-semibold text-text-muted uppercase tracking-wider font-num tabular-nums">
                        {nextTeaching.sessions.length === 1
                            ? t('common.oneSession', { defaultValue: '1 BUỔI DẠY' })
                            : t('stats.today.sessionsCount', { count: nextTeaching.sessions.length })}
                    </p>
                </div>
            </button>
        </div>
    );
};

export default React.memo(NextTeachingSection);
