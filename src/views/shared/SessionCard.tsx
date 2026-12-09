import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';
import { getPeriodTimes } from '@/core/constants';
import { formatRoom, formatClassDisplay } from '@/core/schedule/schedule.utils';
import type { CourseSession } from '@/core/schedule/schedule.types';
import type { FlatSession } from '@/core/schedule/schedule.index';
import { Badge } from '@/ui/primitives';
import EndingSoonBadge from './EndingSoonBadge';

export type SessionCardData = CourseSession | FlatSession;

export interface SessionCardProps {
    session: SessionCardData;
    status?: 'LIVE' | 'UPCOMING' | 'PENDING' | 'COMPLETED';
    variant?: 'today' | 'weekly';
    abbreviations?: Record<string, string>;
    showTeacher?: boolean;
    className?: string;
    startTimeStr?: string;
    endTimeStr?: string;
    remainingSessions?: number;
}

/** Determine whether a session is a Practice (TH) session after normalizing whitespace and case */
export const isPracticeSession = (type?: string): boolean =>
    typeof type === 'string' && type.trim().toUpperCase() === 'TH';

export interface InlinePracticeIndicatorProps {
    type?: string;
    withSeparator?: boolean;
    mutedSurface?: boolean;
}

/**
 * Unboxed inline metadata marker shown only for Practice (TH) sessions.
 * Theory (LT) sessions are intentionally hidden by default to reduce visual noise.
 */
export const InlinePracticeIndicator: React.FC<InlinePracticeIndicatorProps> = ({
    type,
    withSeparator = true,
    mutedSurface = false,
}) => {
    const { t } = useTranslation();

    if (!isPracticeSession(type)) {
        return null;
    }

    const practiceLabel = t('stats.practice', { defaultValue: 'Thực hành' });

    return (
        <span className="inline-flex items-center gap-1.5 shrink-0 font-sans">
            {withSeparator && (
                <span
                    aria-hidden="true"
                    className="text-slate-400 dark:text-slate-500 select-none"
                >
                    ·
                </span>
            )}
            <abbr
                title={practiceLabel}
                aria-label={practiceLabel}
                className={`no-underline font-bold tracking-wide uppercase ${
                    mutedSurface
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-amber-700 dark:text-amber-400'
                }`}
            >
                TH
            </abbr>
        </span>
    );
};

/** Legacy logic: Compute human-readable start/end time from period range if strings missing */
const getTimeStrings = (session: SessionCardData) => {
    const startP = parseInt(session.timeSlot.split('-')[0], 10);
    const endP = parseInt(session.timeSlot.split('-')[1] || String(startP), 10);
    const times = getPeriodTimes(session.type);
    const periodStart = times[startP];
    const periodEnd = times[endP] || periodStart;
    const fmt = (t: [number, number]) =>
        `${String(t[0]).padStart(2, '0')}:${String(t[1]).padStart(2, '0')}`;
    return {
        startTime: periodStart ? fmt(periodStart.start) : '07:00',
        endTime: periodEnd ? fmt(periodEnd.end) : '09:00',
    };
};

/** Shared helper to extract time strings from hybrid session types */
const resolveTimes = (
    session: SessionCardData,
    props: { startTimeStr?: string; endTimeStr?: string },
) => {
    if (props.startTimeStr && props.endTimeStr) {
        return {
            start: props.startTimeStr,
            end: props.endTimeStr,
        };
    }
    if ('startTimeStr' in session && 'endTimeStr' in session && session.startTimeStr && session.endTimeStr) {
        return {
            start: session.startTimeStr,
            end: session.endTimeStr,
        };
    }
    const legacyTimes = getTimeStrings(session);
    return {
        start: legacyTimes.startTime,
        end: legacyTimes.endTime,
    };
};

const WeeklyCard: React.FC<{
    session: SessionCardData;
    displayName: string;
    showTeacher: boolean;
    className?: string;
    startTimeStr?: string;
    endTimeStr?: string;
}> = ({ session, displayName, showTeacher, className = '', startTimeStr, endTimeStr }) => {
    const { start: startTime, end: endTime } = resolveTimes(session, {
        startTimeStr,
        endTimeStr,
    });
    const classDisplay = formatClassDisplay(session);

    return (
        <div
            className={`p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-[1px] hover:border-slate-300 dark:hover:border-slate-600 group flex flex-col min-w-0 w-full overflow-hidden ${className}`}
        >
            <div className="flex items-center justify-between text-[11px] mb-1 min-w-0">
                <div className="flex items-center font-bold shrink-0 font-num">
                    <span className="text-slate-700 dark:text-slate-200">{startTime}</span>
                    <span className="text-slate-400 dark:text-slate-500 font-light mx-0.5">-</span>
                    <span className="text-slate-600 dark:text-slate-300 font-medium">{endTime}</span>
                </div>
                <span
                    className="text-slate-600 dark:text-slate-400 font-black truncate ml-2 text-right flex-1 min-w-0"
                    title={session.room}
                >
                    {session.room}
                </span>
            </div>
            <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-100 leading-tight mb-1.5 line-clamp-2 min-h-[2.4em] overflow-hidden min-w-0">
                {displayName}
            </h3>
            <div className="mt-auto text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1.5 overflow-hidden min-w-0">
                {classDisplay && <span className="truncate min-w-0">{classDisplay}</span>}
                <InlinePracticeIndicator type={session.type} withSeparator={Boolean(classDisplay)} />
            </div>
            {showTeacher && (
                <div className="mt-2.5 -mx-2.5 -mb-2.5 px-2.5 py-1.5 bg-accent-50 dark:bg-accent-900/40 rounded-b-md text-[11px] font-bold border-t border-accent-100/50 dark:border-accent-800/30">
                    <span className="text-slate-900 dark:text-accent-100">{session.teacher}</span>
                </div>
            )}
        </div>
    );
};

const CompletedCard: React.FC<{
    session: SessionCardData;
    displayName: string;
    className?: string;
    startTimeStr?: string;
    endTimeStr?: string;
}> = ({ session, displayName, className = '', startTimeStr, endTimeStr }) => {
    const { start: startTime, end: endTime } = resolveTimes(session, {
        startTimeStr,
        endTimeStr,
    });
    return (
        <div
            className={`bg-slate-100 dark:bg-slate-800/80 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 opacity-75 transition-all ${className}`}
        >
            <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-num">
                        <Clock size={12} strokeWidth={1.75} />
                        <span>{startTime}</span>
                        <span className="text-slate-400 dark:text-slate-500 font-light mx-px">-</span>
                        <span>{endTime}</span>
                    </span>
                    <InlinePracticeIndicator type={session.type} withSeparator={true} mutedSurface={true} />
                </div>
                <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">
                    {displayName} — {session.className}
                </div>
            </div>
        </div>
    );
};

const TodayCard: React.FC<{
    session: SessionCardData;
    displayName: string;
    isLive: boolean;
    className?: string;
    startTimeStr?: string;
    endTimeStr?: string;
    remainingSessions?: number;
}> = ({ session, displayName, isLive, className = '', startTimeStr, endTimeStr, remainingSessions }) => {
    const { start: startTime, end: endTime } = resolveTimes(session, {
        startTimeStr,
        endTimeStr,
    });
    const roomDisplay = formatRoom(session.room);
    const classDisplay = formatClassDisplay(session);
    const hasPrecedingMeta = Boolean(roomDisplay || classDisplay);

    return (
        <div
            className={`p-3.5 bg-white dark:bg-slate-900 border ${
                isLive
                    ? 'border-accent-500 shadow-sm ring-1 ring-accent-500/20'
                    : 'border-slate-200 dark:border-slate-700 shadow-sm'
            } rounded-2xl transition-all mb-3 ${className}`}
        >
            <div className="flex justify-between items-center gap-2 mb-1">
                <div
                    className={`text-sm font-black font-num shrink-0 ${
                        isLive
                            ? 'text-accent-600 dark:text-accent-400'
                            : 'text-slate-800 dark:text-slate-100'
                    }`}
                >
                    {startTime} - {endTime}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    <EndingSoonBadge remainingSessions={remainingSessions} />
                    {isLive && (
                        <Badge variant="live" dot={true} className="whitespace-nowrap shrink-0">
                            Live
                        </Badge>
                    )}
                </div>
            </div>
            <h3
                className={`text-[14px] font-bold leading-snug mb-2 ${
                    isLive ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'
                }`}
            >
                {displayName}
            </h3>
            <div className="border-t border-slate-100 dark:border-slate-800 pt-2 mt-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 min-w-0">
                {roomDisplay && <span className="font-semibold shrink-0 max-w-[50%] truncate">{roomDisplay}</span>}
                {roomDisplay && classDisplay && (
                    <span
                        aria-hidden="true"
                        className="text-slate-400 dark:text-slate-500 select-none shrink-0"
                    >
                        ·
                    </span>
                )}
                {classDisplay && <span className="truncate min-w-0">{classDisplay}</span>}
                <InlinePracticeIndicator type={session.type} withSeparator={hasPrecedingMeta} />
            </div>
        </div>
    );
};

/**
 * SessionCard — Core UI Composite
 * Refactored to support FlatSession index precomputed strings.
 */
const SessionCard: React.FC<SessionCardProps> = ({
    session,
    status = 'PENDING',
    variant = 'today',
    abbreviations = {},
    showTeacher = false,
    className = '',
    startTimeStr,
    endTimeStr,
    remainingSessions,
}) => {
    const displayName = abbreviations[session.courseName] || session.courseName;

    if (variant === 'weekly') {
        return (
            <WeeklyCard
                session={session}
                displayName={displayName}
                showTeacher={showTeacher}
                className={className}
                startTimeStr={startTimeStr}
                endTimeStr={endTimeStr}
            />
        );
    }

    if (status === 'COMPLETED') {
        return (
            <CompletedCard
                session={session}
                displayName={displayName}
                className={className}
                startTimeStr={startTimeStr}
                endTimeStr={endTimeStr}
            />
        );
    }

    return (
        <TodayCard
            session={session}
            displayName={displayName}
            isLive={status === 'LIVE'}
            className={className}
            startTimeStr={startTimeStr}
            endTimeStr={endTimeStr}
            remainingSessions={remainingSessions}
        />
    );
};

export default React.memo(SessionCard);
