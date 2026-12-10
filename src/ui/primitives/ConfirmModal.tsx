import React, { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, X } from 'lucide-react';

export interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message?: string;
    description?: string;
    confirmLabel?: string;
    confirmText?: string;
    cancelLabel?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
    onClose?: () => void;
    isDanger?: boolean;
    type?: 'danger' | 'warning' | 'info';
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    message,
    description,
    confirmLabel,
    confirmText,
    cancelLabel,
    cancelText,
    onConfirm,
    onCancel,
    onClose,
    isDanger,
    type,
}) => {
    const { t } = useTranslation();
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelBtnRef = useRef<HTMLButtonElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    const handleCancel = useCallback(() => {
        if (onCancel) onCancel();
        else if (onClose) onClose();
    }, [onCancel, onClose]);
    const resolvedIsDanger = isDanger ?? type === 'danger';

    useEffect(() => {
        if (!isOpen) return;
        previousFocusRef.current = document.activeElement as HTMLElement;
        const timer = setTimeout(() => {
            cancelBtnRef.current?.focus();
        }, 10);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                handleCancel();
                return;
            }
            if (e.key === 'Tab' && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
                );
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (e.shiftKey) {
                    if (
                        document.activeElement === first ||
                        !dialogRef.current.contains(document.activeElement)
                    ) {
                        e.preventDefault();
                        last.focus();
                    }
                } else if (
                    document.activeElement === last ||
                    !dialogRef.current.contains(document.activeElement)
                ) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('keydown', handleKeyDown, true);
            if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
                previousFocusRef.current.focus();
            }
        };
    }, [isOpen, handleCancel]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-slate-950/50 dark:bg-black/75 backdrop-blur-[2px] animate-in fade-in duration-150"
                onClick={handleCancel}
            />
            <div
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="primitive-confirm-title"
                aria-describedby="primitive-confirm-desc"
                className="relative w-full max-w-[340px] bg-surface rounded-dialog shadow-modal border border-border p-6 animate-in zoom-in-95 fade-in duration-150"
            >
                <div className="flex flex-col items-center text-center">
                    <div
                        className={`w-11 h-11 rounded-container flex items-center justify-center mb-4 border ${
                            resolvedIsDanger
                                ? 'bg-[var(--status-danger-bg)] text-danger border-[var(--status-danger-border)]'
                                : 'bg-brand-subtle text-brand border-border'
                        }`}
                    >
                        <AlertCircle size={22} strokeWidth={2} />
                    </div>
                    <h2
                        id="primitive-confirm-title"
                        className="text-base font-bold text-text-primary mb-2"
                    >
                        {title}
                    </h2>
                    <p
                        id="primitive-confirm-desc"
                        className="text-sm text-text-secondary mb-6 leading-relaxed"
                    >
                        {message || description}
                    </p>
                    <div className="flex flex-col w-full gap-2">
                        <button
                            type="button"
                            onClick={onConfirm}
                            className={`w-full h-11 rounded-control font-semibold text-sm cursor-pointer transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                                resolvedIsDanger
                                    ? 'bg-red-600 hover:bg-red-700 text-white focus-visible:ring-red-500'
                                    : 'bg-brand-action hover:bg-brand-action-hover text-brand-on-action focus-visible:ring-focus'
                            }`}
                        >
                            {confirmLabel || confirmText || t('common.confirm') || 'Xác nhận'}
                        </button>
                        <button
                            ref={cancelBtnRef}
                            type="button"
                            onClick={handleCancel}
                            className="w-full h-11 rounded-control font-semibold text-sm text-text-secondary hover:text-text-primary bg-surface-subtle hover:bg-surface-muted border border-border cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {cancelLabel || cancelText || t('common.cancel') || 'Hủy'}
                        </button>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleCancel}
                    aria-label={t('common.close', 'Đóng hộp thoại xác nhận')}
                    title={t('common.close', 'Đóng')}
                    className="absolute top-2.5 right-2.5 w-11 h-11 flex items-center justify-center rounded-control text-text-muted hover:text-text-primary hover:bg-surface-subtle cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                    <X size={18} />
                </button>
            </div>
        </div>,
        document.body,
    );
};

export { ConfirmModal };
export default ConfirmModal;
