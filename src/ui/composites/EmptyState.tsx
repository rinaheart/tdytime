/**
 * EmptyState — Contextual empty states used across Today and Weekly views.
 * Design System vNext: flat surface container, restrained academic icons, no infinite animations.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Zap, Coffee, PartyPopper } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type EmptyStateType = 'NO_DATA' | 'BEFORE_SEMESTER' | 'AFTER_SEMESTER' | 'NO_SESSIONS';

interface EmptyStateProps {
    type: EmptyStateType;
    daysUntilStart?: number | null;
    isWeekEmpty?: boolean;
    currentWeekRange?: string;
    variant?: 'today' | 'weekly';
}

const EmptyState: React.FC<EmptyStateProps> = ({ type, daysUntilStart, isWeekEmpty, currentWeekRange, variant = 'today' }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const configs: Record<EmptyStateType, {
        icon: React.ReactNode;
        title: React.ReactNode;
        desc: React.ReactNode;
        action?: { label: string; path: string };
    }> = {
        BEFORE_SEMESTER: {
            icon: null,
            title: daysUntilStart != null && daysUntilStart <= 10
                ? t('stats.today.emptyStates.beforeSemesterSoon')
                : t('stats.today.emptyStates.beforeSemester'),
            desc: (
                <div className="flex flex-col items-center">
                    <span className="text-sm text-text-secondary font-medium">
                        {t('stats.today.emptyStates.beforeSemesterPreDesc')}
                    </span>
                    <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-4xl md:text-5xl font-bold font-num text-brand">
                            {daysUntilStart != null ? String(daysUntilStart).padStart(2, '0') : '--'}
                        </span>
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            {t('common.days')}
                        </span>
                    </div>
                </div>
            ),
        },
        AFTER_SEMESTER: {
            icon: <PartyPopper size={24} className="text-brand" strokeWidth={1.75} />,
            title: t('stats.today.emptyStates.afterSemester'),
            desc: t('stats.today.emptyStates.afterSemesterHint'),
            action: { label: t('stats.today.afterSemester.action', { defaultValue: 'Xem thống kê' }), path: '/stats' },
        },
        NO_DATA: {
            icon: <Zap size={22} className="text-text-muted" strokeWidth={1.75} />,
            title: t('stats.today.emptyStates.noDataTitle', { defaultValue: 'Chưa có dữ liệu' }),
            desc: t('stats.today.emptyStates.noDataHint'),
            action: { label: t('nav.loadData'), path: '/' },
        },
        NO_SESSIONS: {
            icon: <Coffee size={24} className="text-brand" strokeWidth={1.75} />,
            title: isWeekEmpty
                ? t('stats.today.emptyStates.noSchedule', { range: currentWeekRange })
                : t('stats.today.emptyStates.dayOff'),
            desc: '',
        },
    };

    const config = configs[type];

    return (
        <div className={variant === 'today' ? 'px-1' : ''}>
            <div className="bg-surface rounded-container p-6 md:p-8 text-center border border-border flex flex-col items-center justify-center min-h-[160px] transition-colors duration-150">
                {config.icon && (
                    <div
                        className="w-11 h-11 mb-3 bg-surface-subtle border border-border rounded-container flex items-center justify-center"
                        aria-hidden="true"
                    >
                        {config.icon}
                    </div>
                )}

                <h3
                    className={`text-base font-semibold mb-0.5 ${
                        type === 'BEFORE_SEMESTER' && daysUntilStart != null && daysUntilStart <= 10
                            ? 'text-brand'
                            : 'text-text-primary'
                    }`}
                >
                    <span>{config.title}</span>
                </h3>

                {config.desc && (
                    <div className="mb-3 text-sm text-text-secondary mt-1 max-w-md">
                        {typeof config.desc === 'string' ? <span>{config.desc}</span> : config.desc}
                    </div>
                )}

                {config.action && (
                    <button
                        type="button"
                        onClick={() => navigate(config.action!.path)}
                        className="min-h-[40px] px-4 py-2 text-xs font-semibold text-brand hover:bg-brand-subtle rounded-control border border-border transition-colors duration-150 cursor-pointer mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        {config.action.label}
                    </button>
                )}
            </div>
        </div>
    );
};

export default React.memo(EmptyState);
