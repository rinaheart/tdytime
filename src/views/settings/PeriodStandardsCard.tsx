/**
 * PeriodStandardsCard — Settings sub-component
 * Displays the standardized period times for morning, afternoon, and evening grids.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';
import { PERIOD_TIMES } from '@/core/config/constants';

interface PeriodStandardsCardProps {
    hideHeader?: boolean;
}

const pad2 = (value: number): string => String(value).padStart(2, '0');

const formatPeriodRange = (slot: { start: [number, number]; end: [number, number] }): string =>
    `${pad2(slot.start[0])}:${pad2(slot.start[1])} - ${pad2(slot.end[0])}:${pad2(slot.end[1])}`;

const getShiftPeriods = (minPeriod: number, maxPeriod: number): Array<[number, string]> =>
    Object.entries(PERIOD_TIMES)
        .map(([num, slot]) => [Number(num), slot] as const)
        .filter(([num]) => num >= minPeriod && num <= maxPeriod)
        .sort(([a], [b]) => a - b)
        .map(([num, slot]) => [num, formatPeriodRange(slot)]);

const SHIFT_SECTIONS = [
    {
        key: 'morning',
        headingClass: 'text-blue-700 dark:text-blue-400 border-blue-600 dark:border-blue-400',
        periods: getShiftPeriods(1, 5),
    },
    {
        key: 'afternoon',
        headingClass: 'text-sky-700 dark:text-sky-400 border-sky-600 dark:border-sky-400',
        periods: getShiftPeriods(6, 9),
    },
    {
        key: 'evening',
        headingClass: 'text-indigo-700 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400',
        periods: getShiftPeriods(11, 13),
    },
] as const;

const PeriodStandardsCard: React.FC<PeriodStandardsCardProps> = ({ hideHeader = false }) => {
    const { t } = useTranslation();

    return (
        <div
            className={
                hideHeader
                    ? ''
                    : 'bg-white dark:bg-slate-900 p-4 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm'
            }
        >
            {!hideHeader && (
                <h2 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Clock size={16} className="text-accent-500" /> {t('about.periodStandards')}
                </h2>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {SHIFT_SECTIONS.map(({ key, headingClass, periods }) => (
                    <div key={key} className="space-y-3 bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                        <h3 className={`text-xs font-black uppercase tracking-widest border-l-2 pl-2 ${headingClass}`}>
                            {t(`about.${key}`)}
                        </h3>
                        <ul className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300 font-semibold font-num">
                            {periods.map(([num, time]) => (
                                <li key={num} className="flex justify-between">
                                    <span>{t('weekly.period', { number: num })}:</span> <span>{time}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs italic text-slate-600 dark:text-slate-400">
                {t('about.note')}
            </div>
        </div>
    );
};

export default PeriodStandardsCard;
