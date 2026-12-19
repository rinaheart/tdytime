/**
 * CreateBookmarkModal — Desktop 1-Click Bookmark Creation Dialog
 *
 * Because modern Chromium browsers intentionally block web JavaScript from
 * programmatically opening the native Ctrl+D / Cmd+D Bookmark dialog, this modal
 * provides the fastest real alternatives in one clean Cobalt Contrast v2.0.0 dialog:
 * 1. 1-second Drag-and-Drop button pre-named `📅 Cập nhật Lịch giảng TdyTime`
 * 2. 1-click Chrome Netscape Bookmark `.html` download (`TdyTime-Bookmark.html`) for instant import
 * 3. 1-click Copy buttons for Bookmark Name (`📅 Cập nhật Lịch giảng TdyTime`) and `javascript:` URL
 */

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { BookmarkPlus, Check, Copy, Download, GripVertical, Info, X } from 'lucide-react';
import {
    BOOKMARK_EXPORT_FILENAME,
    buildNetscapeBookmarkHtml,
    copyTextToClipboard,
} from '@/core/pwa/shareTarget.service';

export interface CreateBookmarkModalProps {
    isOpen: boolean;
    onClose: () => void;
    bookmarkName: string;
    bookmarkletCode: string;
}

export const CreateBookmarkModal: React.FC<CreateBookmarkModalProps> = ({
    isOpen,
    onClose,
    bookmarkName,
    bookmarkletCode,
}) => {
    const { t } = useTranslation();
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeBtnRef = useRef<HTMLButtonElement>(null);
    const dragLinkRef = useRef<HTMLAnchorElement>(null);

    const [copiedField, setCopiedField] = useState<'name' | 'url' | null>(null);
    const [downloaded, setDownloaded] = useState(false);

    // Attach javascript: href imperatively to avoid React 19 JSX javascript: URL warning
    useEffect(() => {
        if (!isOpen) return;
        const anchor = dragLinkRef.current;
        if (!anchor) return;
        anchor.setAttribute('href', bookmarkletCode);
    }, [isOpen, bookmarkletCode]);

    useEffect(() => {
        if (!isOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const focusTimer = window.setTimeout(() => {
            closeBtnRef.current?.focus();
        }, 10);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
                return;
            }
            if (e.key === 'Tab' && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
            window.clearTimeout(focusTimer);
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleCopy = async (field: 'name' | 'url', value: string) => {
        const ok = await copyTextToClipboard(value);
        if (ok) {
            setCopiedField(field);
            window.setTimeout(() => {
                setCopiedField((prev) => (prev === field ? null : prev));
            }, 2200);
        }
    };

    const handleDownloadHtml = () => {
        const html = buildNetscapeBookmarkHtml(bookmarkletCode, bookmarkName);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = BOOKMARK_EXPORT_FILENAME;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => {
            a.remove();
            URL.revokeObjectURL(url);
        }, 1200);
        setDownloaded(true);
        window.setTimeout(() => setDownloaded(false), 3000);
    };

    return createPortal(
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div
                className="absolute inset-0 bg-slate-950/50 dark:bg-black/75 backdrop-blur-[2px] animate-in fade-in duration-150"
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative w-full sm:max-w-lg max-h-[88vh] bg-surface rounded-t-dialog sm:rounded-dialog shadow-modal border border-border flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-150"
            >
                {/* Header */}
                <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="text-sm font-bold text-text-primary flex items-center gap-2 truncate"
                        >
                            <BookmarkPlus
                                size={16}
                                className="text-brand shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">
                                {t('mobileImport.bookmarkDialog.title', 'Tạo Bookmark TdyTime trên Chrome')}
                            </span>
                        </h2>
                        <p className="text-xs text-text-muted mt-0.5 leading-snug">
                            {t(
                                'mobileImport.bookmarkDialog.subtitle',
                                'Cài 1 lần — bấm ngay trên trang UMS để mở TdyTime hoặc lưu tệp HTML.',
                            )}
                        </p>
                    </div>

                    <button
                        ref={closeBtnRef}
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        title={t('common.close')}
                        className="w-11 h-11 -mr-1.5 flex items-center justify-center rounded-control text-text-muted hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar text-xs">
                    {/* Option 1: Fastest 1-Second Drag to Chrome Bookmarks Bar */}
                    <div className="p-3.5 rounded-container bg-brand-subtle border border-brand/30 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-text-primary">
                                {t('mobileImport.bookmarkDialog.dragTitle', 'Cách 1 (Nhanh nhất — 1 giây): Kéo lên Thanh Dấu trang')}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <a
                                ref={dragLinkRef}
                                draggable={true}
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('text/uri-list', bookmarkletCode);
                                    e.dataTransfer.setData('text/plain', bookmarkletCode);
                                    e.dataTransfer.effectAllowed = 'copyLink';
                                }}
                                onClick={(e) => e.preventDefault()}
                                className="inline-flex min-h-[40px] px-3.5 py-2 rounded-control bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-semibold items-center gap-1.5 cursor-grab active:cursor-grabbing select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                <GripVertical size={14} className="opacity-80 shrink-0" aria-hidden="true" />
                                <span>{bookmarkName}</span>
                            </a>
                        </div>
                        <p className="text-[11px] text-text-secondary leading-relaxed">
                            {t(
                                'mobileImport.bookmarkDialog.dragHint',
                                'Nhấn Ctrl+Shift+B (hoặc ⌘⇧B trên Mac) để hiện Thanh Dấu trang, rồi giữ chuột kéo nút xanh ở trên thả lên thanh.',
                            )}
                        </p>
                    </div>

                    {/* Option 2: Download Chrome Bookmark Import File (.html) */}
                    <div className="p-3.5 rounded-container bg-surface-subtle border border-border space-y-2">
                        <p className="text-xs font-bold text-text-primary">
                            {t('mobileImport.bookmarkDialog.importFileTitle', 'Cách 2: Tải tệp Bookmark để nhập vào Chrome')}
                        </p>
                        <button
                            type="button"
                            onClick={handleDownloadHtml}
                            className="w-full min-h-[40px] px-3.5 py-2 rounded-control bg-surface hover:bg-border/30 border border-border text-text-primary text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {downloaded ? (
                                <Check size={15} className="text-success shrink-0" />
                            ) : (
                                <Download size={15} className="text-brand shrink-0" />
                            )}
                            <span>
                                {downloaded
                                    ? t('mobileImport.bookmarkDialog.importFileDone', 'Đã tải tệp TdyTime-Bookmark.html!')
                                    : t('mobileImport.bookmarkDialog.importFileBtn', 'Tải tệp TdyTime-Bookmark.html')}
                            </span>
                        </button>
                        <p className="text-[11px] text-text-muted leading-relaxed">
                            {t(
                                'mobileImport.bookmarkDialog.importFileHint',
                                'Mở Trình quản lý Dấu trang Chrome (Ctrl+Shift+O / ⌥⌘B) → bấm nút ⋮ góc phải → Nhập dấu trang → chọn tệp vừa tải.',
                            )}
                        </p>
                    </div>

                    {/* Option 3: Manual Ctrl+D / Cmd+D Copy Fields */}
                    <div className="space-y-2.5 pt-1">
                        <p className="text-xs font-bold text-text-primary">
                            {t('mobileImport.bookmarkDialog.manualTitle', 'Cách 3: Tạo thủ công (Ctrl+D / ⌘+D → Thêm/Chỉnh sửa)')}
                        </p>

                        {/* Name field */}
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold text-text-secondary">
                                {t('mobileImport.bookmarkDialog.nameLabel', 'Tên dấu trang (Name)')}
                            </span>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    readOnly
                                    value={bookmarkName}
                                    aria-label={t('mobileImport.bookmarkDialog.nameLabel', 'Tên dấu trang (Name)')}
                                    onFocus={(e) => e.currentTarget.select()}
                                    className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium bg-surface-subtle border border-border rounded-control text-text-primary outline-none focus:ring-2 focus:ring-focus"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCopy('name', bookmarkName)}
                                    className="min-h-[40px] px-3 rounded-control bg-surface hover:bg-surface-subtle border border-border text-text-primary text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    {copiedField === 'name' ? (
                                        <Check size={14} className="text-success shrink-0" />
                                    ) : (
                                        <Copy size={14} className="text-text-secondary shrink-0" />
                                    )}
                                    <span>
                                        {copiedField === 'name'
                                            ? t('mobileImport.copied', 'Đã chép')
                                            : t('mobileImport.bookmarkDialog.copyName', 'Chép tên')}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* URL field */}
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold text-text-secondary">
                                {t('mobileImport.bookmarkDialog.urlLabel', 'Địa chỉ (URL Bookmarklet)')}
                            </span>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    readOnly
                                    value={bookmarkletCode}
                                    aria-label={t('mobileImport.bookmarkDialog.urlLabel', 'Địa chỉ (URL Bookmarklet)')}
                                    onFocus={(e) => e.currentTarget.select()}
                                    className="flex-1 min-h-[40px] px-3 py-1.5 text-[11px] font-mono bg-surface-subtle border border-border rounded-control text-text-secondary outline-none focus:ring-2 focus:ring-focus"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCopy('url', bookmarkletCode)}
                                    className="min-h-[40px] px-3 rounded-control bg-surface hover:bg-surface-subtle border border-border text-text-primary text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    {copiedField === 'url' ? (
                                        <Check size={14} className="text-success shrink-0" />
                                    ) : (
                                        <Copy size={14} className="text-text-secondary shrink-0" />
                                    )}
                                    <span>
                                        {copiedField === 'url'
                                            ? t('mobileImport.copied', 'Đã chép')
                                            : t('mobileImport.copyUrl', 'Chép URL')}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Transparent Chrome security note */}
                    <div className="pt-2 border-t border-border flex items-start gap-2 text-[11px] text-text-muted leading-relaxed">
                        <Info size={14} className="shrink-0 mt-0.5 text-text-muted" aria-hidden="true" />
                        <span>
                            {t(
                                'mobileImport.bookmarkDialog.chromeNote',
                                'Vì lý do bảo mật, Chrome không cho phép trang web tự mở hộp thoại Ctrl+D của trình duyệt; kéo thả (Cách 1) hoặc nhập tệp .html (Cách 2) là cách tạo nhanh nhất chỉ trong 1 bước.',
                            )}
                        </span>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
};

export default CreateBookmarkModal;
