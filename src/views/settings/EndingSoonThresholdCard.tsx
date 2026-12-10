/**
 * EndingSoonThresholdCard — TdyTime vNext
 * Segmented control allowing users to customize when the "Còn X buổi" / "X left"
 * warning badge appears on session cards (Off / ≤1 / ≤2 / ≤3 remaining sessions).
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    ENDING_SOON_THRESHOLD_OPTIONS,
    type EndingSoonThreshold,
} from '@/core/config/constants';
import { useUIStore } from '@/core/stores/ui.store';

export const EndingSoonThresholdCard: React.FC = () => {
    const { t } = useTranslation();
    const endingSoonThreshold = useUIStore((s) => s.endingSoonThreshold);
    const setEndingSoonThreshold = useUIStore((s) => s.setEndingSoonThreshold);

    const handleSelect = (value: EndingSoonThreshold) => {
        if (value === endingSoonThreshold) return;
        setEndingSoonThreshold(value);
    };

    const getOptionLabel = (value: EndingSoonThreshold): string => {
        if (value === 0) {
            return t('settings.endingSoon.off', 'Tắt');
        }
        return t('settings.endingSoon.sessionsOption', {
            count: value,
            defaultValue: `${value} buổi`,
        });
    };

    return (
        <div
            role="radiogroup"
            aria-label={t('settings.endingSoon.title')}
            className="grid grid-cols-4 gap-1.5 bg-surface-subtle p-1.5 rounded-control border border-border"
        >
            {ENDING_SOON_THRESHOLD_OPTIONS.map((value) => {
                const isSelected = endingSoonThreshold === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelect(value)}
                        className={`min-h-[38px] px-2 py-1.5 rounded-[8px] text-xs font-bold transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                            isSelected
                                ? 'bg-brand-action text-brand-on-action'
                                : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                        }`}
                    >
                        {getOptionLabel(value)}
                    </button>
                );
            })}
        </div>
    );
};

export default EndingSoonThresholdCard;
