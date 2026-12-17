/**
 * WeekAccordion — Expandable week item for SemesterView.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { isCurrentWeek, isPastWeek } from '@/core/schedule/schedule.utils';
import { resolveKhdtWeekNumber } from '@/core/schedule/khdt';
import {
    getMilestonesForWeek,
    getLocalizedMilestoneShort,
    getLocalizedMilestoneTitle,
} from '@/core/calendar';
import WeekTableLayout from '../shared/WeekTableLayout';
import WeekCardLayout from '../shared/WeekCardLayout';
import type { FlatSession } from '@/core/schedule/schedule.index';
import type { ShiftType } from '../weekly/useWeeklyData';

const DATE_RANGE_REGEX = /\d{2}\/\d{2}\/\d{4}/g;

const formatDateRange = (range: string) => {
    if (!range) return '';
    const dates = range.match(DATE_RANGE_REGEX);
    if (dates && dates.length >= 2) return `${dates[0]} → ${dates[1]}`;
    return range;
};

export interface WeekAccordionProps {
    weekSessions: FlatSession[];
    weekIdx: number;
    weekNumber: number;
    weekRange: string;
    isExpanded: boolean;
    onToggle: () => void;
    showTeacher: boolean;
    viewMode: 'horizontal' | 'vertical';
    now: Date;
    abbreviations: Record<string, string>;
}

const WeekAccordion: React.FC<WeekAccordionProps> = ({
    weekSessions,
    weekIdx,
    weekNumber,
    weekRange,
    isExpanded,
    onToggle,
    showTeacher,
    viewMode,
    now,
    abbreviations,
}) => {
    const { t, i18n } = useTranslation();
    const isCurrent = weekRange ? isCurrentWeek(weekRange, now) : false;
    const isPast = weekRange ? isPastWeek(weekRange, now) : false;

    const milestoneChips = useMemo(() => {
        const khdtWeek = resolveKhdtWeekNumber(weekRange);
        const milestones = getMilestonesForWeek(khdtWeek);
        const seenLabels = new Set<string>();
        const unique: typeof milestones = [];
        for (const milestone of milestones) {
            const label = getLocalizedMilestoneShort(milestone, i18n.language);
            if (seenLabels.has(label)) continue;
            seenLabels.add(label);
            unique.push(milestone);
            if (unique.length === 2) break;
        }
        return unique;
    }, [weekRange, i18n.language]);

    const grouped = useMemo(() => {
        return weekSessions.reduce((acc, session) => {
            const { dayIdx, shift } = session;
            if (!acc[dayIdx]) {
                acc[dayIdx] = {
                    morning: [],
                    afternoon: [],
                    evening: [],
                    night: [],
                };
            }
            acc[dayIdx][shift].push(session);
            return acc;
        }, {} as Record<number, Record<ShiftType, FlatSession[]>>);
    }, [weekSessions]);

    const panelId = `week-accordion-panel-${weekIdx}`;

    return (
        <div
            className={`relative z-10 bg-surface rounded-container border transition-colors overflow-hidden ${
                isCurrent ? 'border-brand' : 'border-border'
            }`}
        >
            {viewMode === 'vertical' && (
                <div
                    className={`absolute left-4 md:left-[20px] top-6 w-2 h-2 rounded-full z-20 ${
                        isCurrent
                            ? 'bg-brand ring-4 ring-brand-subtle'
                            : isPast
                              ? 'bg-border-strong'
                              : 'bg-border'
                    }`}
                />
            )}
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isExpanded}
                aria-controls={isExpanded ? panelId : undefined}
                className={`w-full flex items-center text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus ${
                    isExpanded ? 'bg-surface-subtle/60' : 'hover:bg-surface-subtle/60'
                } ${viewMode === 'vertical' ? 'p-3 md:p-4' : 'pr-3 md:pr-4'}`}
            >
                <div
                    className={`flex items-center w-full min-w-0 ${
                        viewMode === 'vertical' ? 'gap-4 pl-6 md:pl-8' : ''
                    }`}
                >
                    {viewMode === 'horizontal' && (
                        <div className="w-[72px] flex-shrink-0 flex items-center justify-center">
                            <div
                                className={`rounded-full flex items-center justify-center font-bold font-num tabular-nums transition-colors shrink-0 w-8 h-8 text-sm ${
                                    isCurrent
                                        ? 'bg-brand-action text-brand-on-action'
                                        : 'bg-surface-subtle text-text-secondary border border-border'
                                }`}
                            >
                                {weekNumber}
                            </div>
                        </div>
                    )}
                    {viewMode === 'vertical' && (
                        <div
                            className={`rounded-full flex items-center justify-center font-bold font-num tabular-nums transition-colors shrink-0 w-10 h-10 md:w-11 md:h-11 text-base md:text-lg ${
                                isCurrent
                                    ? 'bg-brand-action text-brand-on-action'
                                    : 'bg-surface-subtle text-text-secondary border border-border'
                            }`}
                        >
                            {weekNumber}
                        </div>
                    )}
                    <div className={`min-w-0 ${viewMode === 'horizontal' ? 'pl-2 py-3 md:py-4' : ''}`}>
                        <div className="flex items-center flex-wrap gap-1.5 mb-0.5">
                            <h2
                                className={`font-bold uppercase tracking-tight leading-none ${
                                    viewMode === 'vertical' ? 'text-base md:text-lg' : 'text-sm'
                                } ${isCurrent ? 'text-brand' : 'text-text-primary'}`}
                            >
                                {t('weekly.week', { number: weekNumber })}
                            </h2>
                            {isCurrent && (
                                <span className="px-2 py-0.5 rounded-badge bg-brand-subtle text-brand border border-brand-200 dark:border-brand-800 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap">
                                    {t('common.current')}
                                </span>
                            )}
                            {milestoneChips.map((milestone) => (
                                <span
                                    key={milestone.id}
                                    title={getLocalizedMilestoneTitle(milestone, i18n.language)}
                                    className={`px-2 py-0.5 rounded-badge border text-[11px] font-semibold whitespace-nowrap ${
                                        milestone.type === 'tet'
                                            ? 'bg-[var(--status-warning-bg)] text-warning border-[var(--status-warning-border)]'
                                            : 'bg-surface-subtle text-text-secondary border-border'
                                    }`}
                                >
                                    {getLocalizedMilestoneShort(milestone, i18n.language)}
                                </span>
                            ))}
                        </div>
                        <p className="text-text-muted font-num tabular-nums font-medium tracking-tight text-xs">
                            {formatDateRange(weekRange)}
                        </p>
                    </div>
                </div>
                <div
                    className={`ml-auto transition-transform duration-200 pr-2 ${
                        isExpanded ? 'rotate-180' : ''
                    }`}
                >
                    <ChevronDown
                        size={viewMode === 'vertical' ? 20 : 18}
                        className="text-text-muted"
                        aria-hidden="true"
                    />
                </div>
            </button>
            {isExpanded && (
                <div
                    id={panelId}
                    className="animate-in fade-in duration-200 border-t border-border"
                >
                    {viewMode === 'vertical' ? (
                        <div className="p-3 md:p-4 bg-background">
                            <WeekCardLayout
                                grouped={grouped}
                                weekRange={weekRange}
                                now={now}
                                abbreviations={abbreviations}
                                showTeacher={showTeacher}
                                isCurrent={isCurrent}
                            />
                        </div>
                    ) : (
                        <WeekTableLayout
                            grouped={grouped}
                            weekRange={weekRange}
                            now={now}
                            abbreviations={abbreviations}
                            showTeacher={showTeacher}
                            isCurrent={isCurrent}
                            fullBleed={true}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

export default React.memo(WeekAccordion);
