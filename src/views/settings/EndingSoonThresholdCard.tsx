/**
 * EndingSoonThresholdCard — Settings sub-component (Courses tab)
 * Compact segmented control to configure the ending-soon session alert threshold (0 | 1 | 2 | 3).
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { BellRing } from 'lucide-react';
import { useUIStore } from '@/core/stores';
import {
    ENDING_SOON_THRESHOLD_OPTIONS,
    type EndingSoonThreshold,
} from '@/core/config/constants';

const EndingSoonThresholdCard: React.FC = () => {
    const { t } = useTranslation();
    const threshold = useUIStore((s) => s.endingSoonThreshold);
    const setThreshold = useUIStore((s) => s.setEndingSoonThreshold);

    const getOptionLabel = (val: EndingSoonThreshold): string => {
        if (val === 0) {
            return t('settings.endingSoon.off', { defaultValue: 'Tắt' });
        }
        return t('settings.endingSoon.sessionsOption', {
            count: val,
            defaultValue: `${val} buổi`,
        });
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-sm md:text-base">
                        <BellRing size={20} className="text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>
                            {t('settings.endingSoon.title', {
                                defaultValue: 'Cảnh báo lớp sắp kết thúc',
                            })}
                        </span>
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {t('settings.endingSoon.description', {
                            defaultValue:
                                'Hiển thị nhãn nhắc khi nhóm lớp chỉ còn tối đa số buổi đã chọn.',
                        })}
                    </p>
                </div>

                <div
                    role="group"
                    aria-label={t('settings.endingSoon.title', {
                        defaultValue: 'Cảnh báo lớp sắp kết thúc',
                    })}
                    className="grid grid-cols-4 p-1 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200/70 dark:border-slate-700/60 w-full md:w-auto md:min-w-[280px] shrink-0 gap-1"
                >
                    {ENDING_SOON_THRESHOLD_OPTIONS.map((option) => {
                        const isSelected = threshold === option;
                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setThreshold(option)}
                                className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold font-num tabular-nums flex items-center justify-center whitespace-nowrap transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                    isSelected
                                        ? 'bg-accent-action text-accent-on-action shadow-xs'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-slate-700'
                                }`}
                            >
                                {getOptionLabel(option)}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default React.memo(EndingSoonThresholdCard);
