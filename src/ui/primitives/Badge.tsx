import React from 'react';

/**
 * BadgeVariant categories (Design System vNext):
 * - Session Status: 'live' | 'pending' | 'completed'
 * - System Status: 'warning' | 'danger' | 'info' | 'default'
 */
export type BadgeVariant =
    | 'live'
    | 'pending'
    | 'completed'
    | 'warning'
    | 'danger'
    | 'info'
    | 'default';

export interface BadgeProps {
    variant?: BadgeVariant;
    children?: React.ReactNode;
    className?: string;
    /** Explicitly show or hide the flat semantic dot indicator (overrides default variant behavior when false) */
    showDot?: boolean;
    /** Legacy alias for showDot (supports dot={false} to suppress automatic semantic dot) */
    dot?: boolean;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
    live: 'bg-[var(--status-success-bg)] text-success border-[var(--status-success-border)]',
    pending: 'bg-brand-subtle text-brand border-brand-200 dark:border-brand-800',
    completed: 'bg-surface-subtle text-text-muted border-border',
    warning: 'bg-[var(--status-warning-bg)] text-warning border-[var(--status-warning-border)]',
    danger: 'bg-[var(--status-danger-bg)] text-danger border-[var(--status-danger-border)]',
    info: 'bg-[var(--status-info-bg)] text-info border-[var(--status-info-border)]',
    default: 'bg-surface-subtle text-text-secondary border-border',
};

const DEFAULT_DOT_VARIANTS = new Set<BadgeVariant>([
    'live',
    'warning',
    'danger',
]);

const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '', showDot, dot }) => {
    const hasDefaultDot = DEFAULT_DOT_VARIANTS.has(variant);
    const hasDot = showDot ?? dot ?? hasDefaultDot;

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider border rounded-badge ${VARIANT_CLASSES[variant]} ${className}`}
        >
            {hasDot && <span className="h-1.5 w-1.5 rounded-full shrink-0 bg-current" aria-hidden="true" />}
            {children}
        </span>
    );
};

export { Badge };
export default Badge;
