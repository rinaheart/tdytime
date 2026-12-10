/**
 * TopSubjectsCard — Top 5 subjects by period count with progress bars.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react';
import { useScheduleStore } from '@/core/stores';

const TopSubjectsCard: React.FC = () => {
    const { t } = useTranslation();
    const metrics = useScheduleStore((s) => s.metrics);
    const abbreviations = useScheduleStore((s) => s.abbreviations);
    if (!metrics) return null;

    const subjects = metrics.subjectDistribution.map((s) => ({ name: s.name, value: s.periods }));

    return (
        <div className="bg-surface rounded-container p-4 md:p-5 border border-border flex flex-col h-full">
            <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-5 flex items-center gap-2">
                <Layers size={15} className="text-brand shrink-0" /> {t('stats.topSubjects')}
            </h2>
            {subjects.length === 0 ? (
                <p className="text-xs text-text-muted py-4 text-center">
                    {t('common.noData', 'Không có dữ liệu')}
                </p>
            ) : (
                <div className="flex-1 flex flex-col justify-between divide-y divide-border">
                    {subjects.slice(0, 5).map((s, i) => {
                        const maxVal = subjects[0]?.value || 1;
                        const percent = Math.min(100, Math.max(0, Math.round((s.value / maxVal) * 100)));
                        const rankColor =
                            i === 0
                                ? 'bg-brand-subtle text-brand'
                                : 'bg-surface-subtle text-text-secondary';

                        return (
                            <div key={`${s.name}-${i}`} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5 w-full">
                                <div className="flex items-center justify-between gap-2 w-full">
                                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                        <span
                                            className={`text-xs font-bold w-6 h-6 shrink-0 flex items-center justify-center rounded-full font-num ${rankColor}`}
                                        >
                                            {i + 1}
                                        </span>
                                        <span
                                            className="text-xs font-semibold text-text-primary truncate"
                                            title={s.name}
                                        >
                                            {abbreviations[s.name] || s.name}
                                        </span>
                                    </div>
                                    <span className="text-xs font-bold font-num tabular-nums text-text-primary shrink-0">
                                        {s.value}
                                    </span>
                                </div>
                                <div className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-500 bg-brand-chart"
                                        style={{ width: `${percent}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default React.memo(TopSubjectsCard);
