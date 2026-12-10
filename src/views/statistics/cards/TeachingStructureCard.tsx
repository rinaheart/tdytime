/**
 * TeachingStructureCard — Compact mobile-first stacked bars for LT/TH and Shift distribution.
 * Replaces the heavy 320px SVG donut chart with lightweight horizontal stacked bars & tabular metrics.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { PieChart as PieChartIcon } from 'lucide-react';
import { useScheduleStore } from '@/core/stores';
import { CourseType } from '@/core/schedule/schedule.types';

/** Monochrome brand-chart + distinct neutral tones (zero legacy S/C/T shift colors) */
const SHIFT_SERIES_CLASSES = [
    'bg-brand-chart',
    'bg-text-muted',
    'bg-border-strong',
] as const;

const TeachingStructureCard: React.FC = () => {
    const { t } = useTranslation();
    const metrics = useScheduleStore((s) => s.metrics);
    if (!metrics) return null;

    const ltHours = metrics.typeDistribution[CourseType.LT] || 0;
    const thHours = metrics.typeDistribution[CourseType.TH] || 0;
    const rawLt = metrics.totalHours > 0 ? (ltHours / metrics.totalHours) * 100 : 0;
    const ltPercentLabel = rawLt.toFixed(1);
    const thPercentLabel = metrics.totalHours > 0 ? (100 - parseFloat(ltPercentLabel)).toFixed(1) : '0.0';

    const shiftData = [
        { name: t('common.morning'), value: metrics.shiftStats.morning.sessions, hours: metrics.shiftStats.morning.hours },
        { name: t('common.afternoon'), value: metrics.shiftStats.afternoon.sessions, hours: metrics.shiftStats.afternoon.hours },
        { name: t('common.evening'), value: metrics.shiftStats.evening.sessions, hours: metrics.shiftStats.evening.hours },
    ];

    const totalSessions = shiftData.reduce((acc, d) => acc + d.value, 0);

    const shiftPercentages = (() => {
        if (totalSessions <= 0) return shiftData.map(() => '0.0');
        const percs = shiftData.map((d) => (d.value / totalSessions) * 100);
        const formatted = percs.map((p) => parseFloat(p.toFixed(1)));
        const currentSum = formatted.reduce((a, b) => a + b, 0);
        const diff = parseFloat((100 - currentSum).toFixed(1));
        if (diff !== 0) {
            let targetIdx = -1;
            let maxVal = -1;
            for (let i = 0; i < shiftData.length; i++) {
                if (shiftData[i].value > 0 && formatted[i] + diff >= 0 && shiftData[i].value > maxVal) {
                    maxVal = shiftData[i].value;
                    targetIdx = i;
                }
            }
            if (targetIdx !== -1) {
                formatted[targetIdx] = parseFloat((formatted[targetIdx] + diff).toFixed(1));
            }
        }
        return formatted.map((p) => p.toFixed(1));
    })();

    return (
        <div className="bg-surface rounded-container border border-border p-4 md:p-5 flex flex-col justify-between gap-5 h-full">
            <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                <PieChartIcon size={16} className="text-brand shrink-0" /> {t('stats.structure.title')}
            </h2>

            {/* 1. LT / TH Stacked Bar */}
            <div className="space-y-2">
                <div className="flex justify-between items-baseline gap-2 text-xs font-semibold text-text-secondary">
                    <span className="truncate">{t('stats.structure.typeLabel')}</span>
                    <span className="font-num tabular-nums text-xs font-bold text-text-primary shrink-0">
                        {ltPercentLabel}% / {thPercentLabel}%
                    </span>
                </div>
                <div className="h-2 w-full flex rounded-full overflow-hidden bg-surface-subtle gap-0.5">
                    {parseFloat(ltPercentLabel) > 0 && (
                        <div
                            className="bg-brand-chart transition-all duration-500"
                            style={{ width: `${ltPercentLabel}%` }}
                            title={`${t('stats.theory')}: ${ltHours} (${ltPercentLabel}%)`}
                        />
                    )}
                    {parseFloat(thPercentLabel) > 0 && (
                        <div
                            className="bg-border-strong transition-all duration-500"
                            style={{ width: `${thPercentLabel}%` }}
                            title={`${t('stats.practice')}: ${thHours} (${thPercentLabel}%)`}
                        />
                    )}
                </div>
                <div className="flex justify-between gap-2 text-xs text-text-muted font-num tabular-nums pt-0.5">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="w-2 h-2 rounded-full bg-brand-chart shrink-0" />
                        <span className="truncate">{t('stats.theory')}:</span>{' '}
                        <strong className="text-text-primary font-semibold">{ltHours}</strong>
                    </span>
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="w-2 h-2 rounded-full bg-border-strong shrink-0" />
                        <span className="truncate">{t('stats.practice')}:</span>{' '}
                        <strong className="text-text-primary font-semibold">{thHours}</strong>
                    </span>
                </div>
            </div>

            <div className="border-t border-border" />

            {/* 2. Shift Distribution Stacked Bar + 3-Column Summary */}
            <div className="space-y-2.5">
                <div className="flex justify-between items-baseline gap-2 text-xs font-semibold text-text-secondary">
                    <span className="truncate">{t('stats.structure.shiftLabel')}</span>
                    <span className="font-num tabular-nums text-xs text-text-muted shrink-0">
                        {metrics.totalSessions} {t('common.sessions').toLowerCase()}
                    </span>
                </div>

                <div className="h-2 w-full flex rounded-full overflow-hidden bg-surface-subtle gap-0.5">
                    {shiftData.map((d, i) => {
                        const pct = parseFloat(shiftPercentages[i]);
                        if (pct <= 0) return null;
                        return (
                            <div
                                key={i}
                                className={`${SHIFT_SERIES_CLASSES[i]} transition-all duration-500`}
                                style={{ width: `${pct}%` }}
                                title={`${d.name}: ${d.value} (${shiftPercentages[i]}%)`}
                            />
                        );
                    })}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                    {shiftData.map((d, i) => (
                        <div key={i} className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                                <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${SHIFT_SERIES_CLASSES[i]}`}
                                />
                                <span className="truncate font-medium">{d.name}</span>
                            </div>
                            <div className="font-num tabular-nums pl-3.5 mt-0.5 truncate">
                                <span className="text-xs font-bold text-text-primary">
                                    {shiftPercentages[i]}%
                                </span>
                                <span className="text-xs text-text-muted font-medium ml-1">
                                    ({d.value})
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default React.memo(TeachingStructureCard);
