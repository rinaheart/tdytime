/**
 * ProgressCard — Today/Week/Month/Semester progress bars.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingUp } from 'lucide-react';

interface ProgressStat {
    percent: number;
    done: number;
    total: number;
}

interface ProgressCardProps {
    progress: { today: ProgressStat; week: ProgressStat; month: ProgressStat; semester: ProgressStat };
    currentDate: string;
}

const ProgressCard: React.FC<ProgressCardProps> = ({ progress, currentDate }) => {
    const { t } = useTranslation();
    const stats = [
        { label: t('stats.today.progressDay'), val: progress.today },
        { label: t('stats.today.progressWeek'), val: progress.week },
        { label: t('stats.today.progressMonth'), val: progress.month },
        { label: t('stats.today.progressSemester'), val: progress.semester },
    ];

    return (
        <div className="bg-surface rounded-container p-4 md:p-5 border border-border transition-colors duration-200 space-y-4 flex flex-col justify-between h-full relative overflow-hidden">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <TrendingUp size={15} className="text-brand shrink-0" />
                    <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider truncate">
                        {t('stats.today.progress')}
                    </h2>
                </div>
                <span className="text-xs font-semibold text-text-muted font-num shrink-0">{currentDate}</span>
            </div>
            <div className="space-y-3.5 flex-1 flex flex-col justify-around">
                {stats.map((p, i) => {
                    const hasSchedule = p.val.total > 0;
                    const clampedPercent = Math.min(100, Math.max(0, p.val.percent));
                    return (
                        <div key={i} className="space-y-1.5">
                            <div className="flex justify-between items-baseline gap-2">
                                <span
                                    className={`text-xs font-semibold uppercase tracking-wider truncate ${
                                        hasSchedule ? 'text-text-secondary' : 'text-text-muted'
                                    }`}
                                >
                                    {p.label}
                                </span>
                                <span
                                    className={`text-xs font-bold font-num tabular-nums shrink-0 ${
                                        hasSchedule ? 'text-text-primary' : 'text-text-muted'
                                    }`}
                                >
                                    {hasSchedule ? (
                                        <>
                                            {p.val.percent}%
                                            <span className="text-xs text-text-muted font-medium ml-1.5">
                                                ({p.val.done}/{p.val.total})
                                            </span>
                                        </>
                                    ) : (
                                        '—'
                                    )}
                                </span>
                            </div>
                            <div
                                role="progressbar"
                                aria-label={p.label}
                                aria-valuenow={hasSchedule ? clampedPercent : 0}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                className="h-1.5 w-full bg-surface-subtle rounded-full overflow-hidden"
                            >
                                {hasSchedule && (
                                    <div
                                        className="h-full bg-brand-chart transition-all duration-700 rounded-full"
                                        style={{ width: `${clampedPercent}%` }}
                                    />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default React.memo(ProgressCard);
