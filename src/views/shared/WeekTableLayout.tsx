import React from 'react';
import { useTranslation } from 'react-i18next';
import SessionCard from '@/views/shared/SessionCard';
import { DAYS_OF_WEEK } from '@/core/constants';
import { getDayDateString, isDayToday as checkIsDayToday } from '@/core/schedule/schedule.utils';
import {
    getHolidayForDate,
    getLocalizedHolidayName,
    getLocalizedHolidayShort,
} from '@/core/calendar';
import type { FlatSession } from '@/core/schedule/schedule.index';
import type { ShiftType } from '@/views/weekly/useWeeklyData';

export interface WeekTableLayoutProps {
    grouped: Record<number, Record<ShiftType, FlatSession[]>>;
    weekRange: string;
    now: Date;
    abbreviations?: Record<string, string>;
    showTeacher?: boolean;
    isCurrent?: boolean;
    fullBleed?: boolean;
}

const WeekTableLayout: React.FC<WeekTableLayoutProps> = ({ 
    grouped, weekRange, now, abbreviations, showTeacher, isCurrent = true, fullBleed = false 
}) => {
    const { t, i18n } = useTranslation();

    const isDayToday = (dayIdx: number) => {
        if (!weekRange) return false;
        return checkIsDayToday(weekRange, dayIdx, now);
    };

    // Filter Sunday sessions to check if empty (dayIdx 6 = Sunday)
    const sundayGroup = grouped[6] || { morning: [], afternoon: [], evening: [], night: [] };
    const hasSundaySessions = Object.values(sundayGroup).some(
        (sessions) => sessions.length > 0
    );

    // Helper: Width calculation for columns (Mon-Sun)
    const getColStyle = (idx: number) => {
        const isSunday = idx === 6;
        const sunWidth = hasSundaySessions ? '14.28%' : '80px';
        const othersWidth = hasSundaySessions ? '14.28%' : 'calc((100% - 152px) / 6)';

        return {
            width: isSunday ? sunWidth : othersWidth,
            minWidth: isSunday && !hasSundaySessions ? '80px' : '130px',
        };
    };

    const shifts: ReadonlyArray<{ key: 'morning' | 'afternoon' | 'evening'; fullLabel: string }> = [
        { key: 'morning', fullLabel: t('weekly.morning') },
        { key: 'afternoon', fullLabel: t('weekly.afternoon') },
        { key: 'evening', fullLabel: t('weekly.evening') },
    ];

    return (
        <div
            id="weekly-schedule-table"
            className={`bg-surface overflow-hidden transition-colors ${
                fullBleed
                    ? 'border-0 rounded-none'
                    : `rounded-container border ${isCurrent ? 'border-brand' : 'border-border'}`
            }`}
        >
            <div
                tabIndex={0}
                role="region"
                aria-label={t('weekly.scheduleTable', 'Bảng thời khóa biểu theo tuần')}
                className="overflow-x-auto w-full custom-scrollbar touch-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                style={{ WebkitOverflowScrolling: 'touch' }}
            >
                <div className="min-w-[1000px]">
                    <table className="w-full border-collapse border-hidden table-fixed">
                        <thead>
                            <tr className="bg-surface-subtle">
                                <th scope="col" className="w-[72px] p-2 border-b border-r border-border text-[11px] font-semibold text-text-secondary uppercase tracking-wider bg-surface-subtle sticky left-0 z-20">
                                    <span className="sr-only">Buổi</span>
                                </th>
                                {DAYS_OF_WEEK.map((day, idx) => {
                                    const isToday = isDayToday(idx);
                                    const colStyle = getColStyle(idx);
                                    const dayDateStr = weekRange ? getDayDateString(weekRange, idx) : '';
                                    const holiday = dayDateStr ? getHolidayForDate(dayDateStr) : null;

                                    return (
                                        <th
                                            key={`${weekRange}-${day}`}
                                            scope="col"
                                            style={colStyle}
                                            className={`p-2.5 border border-border text-center transition-colors ${
                                                isToday ? 'bg-brand-action text-brand-on-action' : ''
                                            }`}
                                        >
                                            <div className="flex flex-col items-center gap-0.5 min-w-0">
                                                {isToday && (
                                                    <span className="text-[11px] font-semibold text-brand-on-action/90 uppercase tracking-wide">
                                                        {t('weekly.today')}
                                                    </span>
                                                )}
                                                <h2
                                                    className={`text-xs font-bold uppercase tracking-wide ${
                                                        isToday ? 'text-brand-on-action' : 'text-text-secondary'
                                                    }`}
                                                >
                                                    {t(`days.${idx}`)}
                                                </h2>
                                                <p
                                                    className={`text-xs font-num font-semibold tabular-nums ${
                                                        isToday ? 'text-brand-on-action' : 'text-text-secondary'
                                                    }`}
                                                >
                                                    {dayDateStr || '—'}
                                                </p>
                                                {holiday && (
                                                    <span
                                                        title={getLocalizedHolidayName(holiday, i18n.language)}
                                                        className={`text-[11px] font-semibold max-w-full truncate px-1.5 py-0.5 rounded-badge ${
                                                            isToday
                                                                ? 'text-brand-on-action'
                                                                : 'bg-[var(--status-warning-bg)] text-warning border border-[var(--status-warning-border)]'
                                                        }`}
                                                    >
                                                        {getLocalizedHolidayShort(holiday, i18n.language)}
                                                    </span>
                                                )}
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {shifts.map((shift) => (
                                <tr key={shift.key} className="hover:bg-surface-subtle/40 transition-colors">
                                    <th scope="row" className="w-[72px] p-2 border-b border-r border-border text-center bg-surface-subtle align-middle sticky left-0 z-20 font-normal">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                                            {shift.fullLabel}
                                        </span>
                                    </th>
                                    {DAYS_OF_WEEK.map((day, dayIdx) => {
                                        const isToday = isDayToday(dayIdx);
                                        const shiftSessions = grouped[dayIdx]?.[shift.key] || [];
                                        const colStyle = getColStyle(dayIdx);

                                        return (
                                            <td
                                                key={`${weekRange}-${day}-${shift.key}`}
                                                style={colStyle}
                                                className={`p-2 border border-border align-top min-h-[160px] min-w-0 w-0 relative overflow-hidden transition-colors ${
                                                    isToday ? 'bg-brand-subtle/60' : ''
                                                }`}
                                            >
                                                <div className="h-full flex flex-col gap-1.5 w-full min-w-0">
                                                    {shiftSessions.map((session: FlatSession) => (
                                                        <div key={session.id} className="flex-1 flex min-w-0">
                                                            <SessionCard
                                                                session={session}
                                                                variant="weekly"
                                                                abbreviations={abbreviations}
                                                                showTeacher={showTeacher}
                                                                className="flex-1"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default React.memo(WeekTableLayout);
