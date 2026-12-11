import React from 'react';
import { useTranslation } from 'react-i18next';
import SessionCard from '@/views/shared/SessionCard';
import { DAYS_OF_WEEK } from '@/core/constants';
import { getDayDateString, isDayToday as checkIsDayToday } from '@/core/schedule/schedule.utils';
import type { FlatSession } from '@/core/schedule/schedule.index';
import type { WeekTableLayoutProps } from './WeekTableLayout';

const WeekCardLayout: React.FC<WeekTableLayoutProps> = ({ grouped, weekRange, now, abbreviations, showTeacher }) => {
    const { t } = useTranslation();

    const isDayToday = (dayIdx: number) => {
        if (!weekRange) return false;
        return checkIsDayToday(weekRange, dayIdx, now);
    };

    const denseCardOverride =
        '[&_h3]:!min-h-0 [&_h3]:!mb-1 [&>div:last-child]:!mt-1.5 !mb-0 !rounded-none !border-0 hover:!border-0 hover:bg-surface-subtle/60';

    return (
        <div id="weekly-schedule-table" className="flex flex-col gap-4">
            {DAYS_OF_WEEK.map((day, idx) => {
                const dayGroup = grouped[idx];
                if (!dayGroup) return null;
                const sessions = [...dayGroup.morning, ...dayGroup.afternoon, ...dayGroup.evening, ...dayGroup.night];
                if (sessions.length === 0) return null;

                const isToday = isDayToday(idx);

                return (
                    <div
                        key={`${weekRange}-${day}`}
                        className={`rounded-container overflow-hidden border bg-surface ${
                            isToday ? 'border-brand' : 'border-border'
                        }`}
                    >
                        {/* Header Banner */}
                        <div
                            className={`px-3.5 py-2.5 flex items-center justify-between border-b border-border ${
                                isToday ? 'bg-brand-subtle' : 'bg-surface-subtle'
                            }`}
                        >
                            <div className="flex items-baseline gap-2">
                                <h2
                                    className={`text-xs font-bold uppercase tracking-wider ${
                                        isToday ? 'text-brand' : 'text-text-secondary'
                                    }`}
                                >
                                    {t(`days.${idx}`)}
                                </h2>
                                <span
                                    className={`text-xs font-medium font-num tabular-nums ${
                                        isToday ? 'text-brand' : 'text-text-secondary'
                                    }`}
                                >
                                    {weekRange ? getDayDateString(weekRange, idx) : ''}
                                </span>
                            </div>
                            {isToday && (
                                <span className="text-[11px] font-semibold text-brand-on-action bg-brand-action px-2 py-0.5 rounded-badge uppercase tracking-wide">
                                    {t('weekly.today')}
                                </span>
                            )}
                        </div>
                        {/* Sessions List — Clean hairline separators on flat surface */}
                        <div className="flex flex-col divide-y divide-border bg-surface">
                            {sessions.map((session: FlatSession) => (
                                <div key={session.id}>
                                    <SessionCard
                                        session={session}
                                        variant="weekly"
                                        abbreviations={abbreviations}
                                        showTeacher={showTeacher}
                                        className={`${denseCardOverride} !px-3.5 !py-2.5 !bg-transparent`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default React.memo(WeekCardLayout);
