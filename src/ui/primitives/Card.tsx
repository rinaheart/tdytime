import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    /** Optional title displayed as section header */
    title?: string;
    /** Optional description below title */
    description?: string;
    /** Right-side header action (button, badge, etc.) */
    headerAction?: React.ReactNode;
    /** Remove padding — useful for tables or full-bleed content */
    noPadding?: boolean;
    /** Enable subtle flat border emphasis on hover */
    interactive?: boolean;
}

const Card: React.FC<CardProps> = ({ children, className = '', title, description, headerAction, noPadding, interactive }) => (
    <div
        className={`bg-surface border border-border rounded-container transition-colors duration-150 ${
            interactive ? 'hover:border-border-strong cursor-pointer' : ''
        } ${noPadding ? '' : 'p-4 md:p-5'} ${className}`}
    >
        {title && (
            <div className={`flex items-start justify-between gap-3 ${noPadding ? 'px-4 pt-4 md:px-5 md:pt-5' : ''} mb-3`}>
                <div>
                    <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
                    {description && <p className="text-xs text-text-muted mt-0.5">{description}</p>}
                </div>
                {headerAction}
            </div>
        )}
        {children}
    </div>
);

export { Card };
export default Card;
