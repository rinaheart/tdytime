import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUIStore } from '@/core/stores';
import { Badge } from '@/ui/primitives';
import type { EndingSoonThreshold } from '@/core/config/constants';

export interface EndingSoonBadgeProps {
    remainingSessions?: number;
    className?: string;
    /** Optional threshold override (defaults to useUIStore endingSoonThreshold) */
    threshold?: EndingSoonThreshold;
}

/**
 * Shared Ending-Soon Session Badge — Compact Academic Utility
 * Renders only when `threshold > 0` and `1 <= remainingSessions <= threshold`:
 * - `remainingSessions === 1`: danger variant ("Buổi cuối")
 * - `remainingSessions >= 2`: warning variant ("Còn {{count}} buổi")
 */
const EndingSoonBadge: React.FC<EndingSoonBadgeProps> = ({
    remainingSessions,
    className = '',
    threshold: thresholdOverride,
}) => {
    const { t } = useTranslation();
    const storeThreshold = useUIStore((s) => s.endingSoonThreshold);
    const threshold = thresholdOverride ?? storeThreshold;

    if (
        threshold <= 0 ||
        typeof remainingSessions !== 'number' ||
        remainingSessions < 1 ||
        remainingSessions > threshold
    ) {
        return null;
    }

    const isLastSession = remainingSessions === 1;
    const label = isLastSession
        ? t('endingSoon.lastSession', { defaultValue: 'Buổi cuối' })
        : t('endingSoon.remainingSessions', {
              count: remainingSessions,
              defaultValue: `Còn ${remainingSessions} buổi`,
          });

    return (
        <Badge
            variant={isLastSession ? 'danger' : 'warning'}
            className={`font-num tabular-nums whitespace-nowrap shrink-0 ${className}`}
        >
            {label}
        </Badge>
    );
};

export default React.memo(EndingSoonBadge);
