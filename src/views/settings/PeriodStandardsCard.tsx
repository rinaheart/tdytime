import React from 'react';
import { useTranslation } from 'react-i18next';
import { PERIOD_TIMES } from '@/core/config/constants';

/** Official period groupings for settings display: Morning (1–5), Afternoon (6–9), Evening (11–13) */
const PERIOD_GROUPS = [
    {
        sessionKey: 'morning' as const,
        periods: [1, 2, 3, 4, 5],
    },
    {
        sessionKey: 'afternoon' as const,
        periods: [6, 7, 8, 9],
    },
    {
        sessionKey: 'evening' as const,
        periods: [11, 12, 13],
    },
];

function formatTupleTime([h, m]: [number, number]): string {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const PeriodStandardsCard: React.FC = () => {
    const { t } = useTranslation();

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {PERIOD_GROUPS.map((group) => (
                    <div
                        key={group.sessionKey}
                        className="p-3.5 rounded-control bg-surface-subtle border border-border"
                    >
                        <div className="text-xs font-bold uppercase tracking-wider mb-2.5 pb-1.5 border-b border-border text-text-primary flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" aria-hidden="true" />
                            <span>{t(`shifts.${group.sessionKey}`)}</span>
                        </div>
                        <div className="space-y-1.5">
                            {group.periods.map((period) => {
                                const time = PERIOD_TIMES[period];
                                if (!time) return null;
                                return (
                                    <div key={period} className="flex items-center justify-between text-xs py-0.5">
                                        <span className="font-semibold text-text-secondary">
                                            {t('common.periodLabel', 'Tiết')} {period}
                                        </span>
                                        <span className="font-mono font-bold text-text-primary text-[11px] bg-surface px-2 py-0.5 rounded-badge border border-border">
                                            {formatTupleTime(time.start)} - {formatTupleTime(time.end)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
            <p className="text-[11px] text-text-muted leading-relaxed">
                {t('about.note')}
            </p>
        </div>
    );
};

export default React.memo(PeriodStandardsCard);
