import { useEffect, useRef, useState, ReactNode } from 'react';

interface LazyRenderProps {
    children: ReactNode;
    placeholderHeight?: number;
    rootMargin?: string;
    forceRender?: boolean;
}

export function LazyRender({ children, placeholderHeight = 200, rootMargin = '500px', forceRender = false }: LazyRenderProps) {
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (forceRender || isVisible) return;
        const node = ref.current;
        if (!node || typeof IntersectionObserver === 'undefined') {
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(node);
                }
            },
            { rootMargin }
        );

        observer.observe(node);

        return () => {
            observer.unobserve(node);
            observer.disconnect();
        };
    }, [rootMargin, forceRender, isVisible]);

    if (isVisible || forceRender) {
        return <>{children}</>;
    }

    return (
        <div ref={ref} style={{ height: placeholderHeight, width: '100%' }} aria-hidden="true" />
    );
}
