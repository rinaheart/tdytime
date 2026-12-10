import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useUIStore } from '@/core/stores';

export const Toast: React.FC = () => {
    const message = useUIStore((s) => s.toast.message);
    const type = useUIStore((s) => s.toast.type);
    const clearToast = useUIStore((s) => s.clearToast);
    const [isVisible, setIsVisible] = useState(false);
    const [displayMessage, setDisplayMessage] = useState('');
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (hideTimerRef.current) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }
        if (clearTimerRef.current) {
            clearTimeout(clearTimerRef.current);
            clearTimerRef.current = null;
        }

        if (message) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setDisplayMessage(message);
            setIsVisible(true);
            hideTimerRef.current = setTimeout(() => {
                setIsVisible(false);
                clearTimerRef.current = setTimeout(() => {
                    clearToast();
                }, 300);
            }, 3000);
        } else {
            setIsVisible(false);
        }

        return () => {
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }
            if (clearTimerRef.current) {
                clearTimeout(clearTimerRef.current);
                clearTimerRef.current = null;
            }
        };
    }, [message, clearToast]);

    const handleClose = () => {
        if (hideTimerRef.current) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }
        if (clearTimerRef.current) {
            clearTimeout(clearTimerRef.current);
            clearTimerRef.current = null;
        }
        setIsVisible(false);
        clearToast();
    };

    if (!isVisible) return null;

    const isError = type === 'error';
    const isInfo = type === 'info';

    return (
        <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-container bg-slate-900 dark:bg-slate-800 text-white shadow-dropdown border border-slate-700/60 transition-all duration-200 ${
                isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-4 opacity-0 scale-95 pointer-events-none'
            }`}
        >
            {isError ? (
                <AlertCircle size={18} className="text-red-400 shrink-0" />
            ) : isInfo ? (
                <Info size={18} className="text-brand-400 shrink-0" />
            ) : (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            )}
            <span className="text-sm font-medium">{displayMessage}</span>
            <button
                type="button"
                onClick={handleClose}
                className="min-w-[32px] min-h-[32px] p-1.5 flex items-center justify-center cursor-pointer hover:bg-slate-800 dark:hover:bg-slate-700 rounded-control transition-colors ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                aria-label="Đóng thông báo"
            >
                <X size={14} className="text-slate-300" />
            </button>
        </div>
    );
};
