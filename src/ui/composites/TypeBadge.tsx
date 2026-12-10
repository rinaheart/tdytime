import React from 'react';
import { FileText, FlaskConical, HelpCircle, LucideIcon } from 'lucide-react';
import Badge, { type BadgeVariant } from '../primitives/Badge';

interface TypeConfig {
    label: string;
    variant: BadgeVariant;
    Icon: LucideIcon;
}

const TYPE_CONFIG: Record<string, TypeConfig> = {
    LT: {
        label: 'LT',
        variant: 'theory',
        Icon: FileText,
    },
    TH: {
        label: 'TH',
        variant: 'practice',
        Icon: FlaskConical,
    },
};

const FALLBACK_CONFIG: TypeConfig = {
    label: '?',
    variant: 'default',
    Icon: HelpCircle,
};

interface TypeBadgeProps {
    type?: string;
    compact?: boolean;
}

export const TypeBadge: React.FC<TypeBadgeProps> = ({ type, compact }) => {
    const normalizedType = typeof type === 'string' ? type.trim().toUpperCase() : '';

    const config = TYPE_CONFIG[normalizedType] || FALLBACK_CONFIG;

    const sizeClass = compact ? 'text-[10px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5';
    const iconSize = compact ? 10 : 13;
    const gapClass = compact ? 'gap-0.5' : 'gap-1';

    return (
        <Badge variant={config.variant} showDot={false} className={sizeClass}>
            <span className={`inline-flex items-center ${gapClass}`}>
                <config.Icon size={iconSize} aria-hidden="true" />
                <span>{config.label}</span>
            </span>
        </Badge>
    );
};

export default TypeBadge;
