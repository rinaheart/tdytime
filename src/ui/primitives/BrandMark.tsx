/**
 * BrandMark — Compact TdyTime Royal Cobalt (#0A3EC9) calendar monogram SVG.
 *
 * Kept as a zero-dependency leaf module so critical startup files (AppLayout.tsx)
 * can import it directly without pulling in barrel bundles.
 */

import React from 'react';

export interface BrandMarkProps {
    size?: number;
    className?: string;
    decorative?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
    size = 22,
    className = '',
    decorative = true,
}) => (
    <svg
        width={size}
        height={size}
        viewBox="84 84 344 344"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden={decorative ? 'true' : undefined}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : 'TdyTime'}
        className={`shrink-0 ${className}`.trim()}
    >
        <rect
            x="96"
            y="108"
            width="320"
            height="308"
            rx="48"
            fill="#fff"
            stroke="#0A3EC9"
            strokeWidth="24"
        />
        <path
            d="M96 168h320M190 96v25m132-25v25"
            stroke="#0A3EC9"
            strokeWidth="24"
            strokeLinecap="round"
        />
        <path
            d="M203 246h106m-53 0v100"
            stroke="#0A3EC9"
            strokeWidth="40"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <rect x="294" y="326" width="40" height="40" rx="10" fill="#ba1a1a" />
    </svg>
);

export default BrandMark;
