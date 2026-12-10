/**
 * InsightCard — Flat metric cell designed for grouped analytical insight strips.
 * Prioritizes >=12px secondary label readability and zero border clutter on mobile.
 */

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface InsightCardProps {
    icon: LucideIcon;
    title: string;
    value: string | React.ReactNode;
    isAlert?: boolean;
}

const InsightCard: React.FC<InsightCardProps> = ({ icon: Icon, title, value, isAlert = false }) => {
    return (
        <div className="p-3.5 md:p-4 flex items-center gap-3 min-w-0 transition-colors relative bg-surface">
            {/* Icon Badge */}
            <div
                className={`w-9 h-9 rounded-control flex items-center justify-center shrink-0 ${
                    isAlert
                        ? 'bg-brand-subtle text-brand'
                        : 'bg-surface-subtle text-text-secondary'
                }`}
            >
                <Icon className="w-4 h-4" strokeWidth={2} />
            </div>

            {/* Label & Value */}
            <div className="min-w-0 flex-1">
                <p
                    className="text-xs font-medium text-text-secondary leading-snug truncate"
                    title={title}
                >
                    {title}
                </p>
                <p
                    className={`text-sm font-bold font-num tabular-nums tracking-tight leading-tight mt-0.5 truncate ${
                        isAlert ? 'text-brand' : 'text-text-primary'
                    }`}
                >
                    {value}
                </p>
            </div>
        </div>
    );
};

export default React.memo(InsightCard);
