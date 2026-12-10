import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary: 'bg-brand-action hover:bg-brand-action-hover text-brand-on-action',
    secondary: 'bg-surface-subtle hover:bg-surface-muted text-text-primary border border-border',
    ghost: 'hover:bg-surface-subtle text-text-secondary hover:text-text-primary',
    danger: 'bg-[var(--status-danger-bg)] hover:bg-red-100 dark:hover:bg-red-900/25 text-danger border border-[var(--status-danger-border)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'min-h-[32px] min-w-[32px] px-3 py-1.5 text-xs gap-1.5',
    md: 'min-h-[36px] min-w-[36px] px-4 py-2 text-sm gap-2',
    lg: 'min-h-[44px] min-w-[44px] px-5 py-2.5 text-base gap-2',
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ variant = 'primary', size = 'md', loading, icon, children, className = '', disabled, ...props }, ref) => (
        <button
            ref={ref}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center font-medium rounded-control cursor-pointer transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
            {...props}
        >
            {loading ? (
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
            ) : icon ? (
                <span className="shrink-0">{icon}</span>
            ) : null}
            {children}
        </button>
    ),
);

Button.displayName = 'Button';
export { Button };
export default Button;
