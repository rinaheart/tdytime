/**
 * MobileQuickImportCard — Mobile-First Zero-Credential Direct Web Import
 *
 * Supports getting timetable data directly from the live UMS webpage (no HTML file download):
 * 1. Cross-platform Bookmarklet (`postMessage` handshake + automatic clipboard fallback) —
 *    works on Android Chrome/Edge, iOS Safari, and Desktop browsers.
 * 2. Apple Shortcuts (iOS Safari Share Sheet) — optional native iOS Share Sheet workflow.
 * 3. 1-tap Clipboard Paste & Update CTA for instant import on any device.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Bookmark,
    BookmarkPlus,
    ClipboardPaste,
    Copy,
    GripVertical,
    Check,
    ChevronDown,
    ChevronUp,
    ShieldCheck,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react';
import {
    BOOKMARKLET_DEFAULT_NAME_VI,
    buildBookmarkletCode,
    buildIosShortcutImportUrl,
    copyTextToClipboard,
    detectMobilePlatform,
    readClipboardScheduleText,
} from '@/core/pwa/shareTarget.service';
import {
    fetchIosShortcutManifest,
    resolveIosShortcutDistribution,
    type IosShortcutManifest,
} from '@/core/pwa/iosShortcut.service';
import IosShortcutInstallPanel from './IosShortcutInstallPanel';
import CreateBookmarkModal from './CreateBookmarkModal';

export interface MobileQuickImportCardProps {
    onImportContent: (content: string) => Promise<unknown> | void;
    onRequestManualPaste?: () => void;
    isProcessing?: boolean;
    highlightClipboard?: boolean;
    hideClipboardButton?: boolean;
    defaultGuideOpen?: boolean;
    iosShortcutManifest?: IosShortcutManifest | null;
    iosShortcutIcloudUrl?: string;
    className?: string;
}

type GuideTab = 'bookmarklet' | 'ios-shortcut';

export const MobileQuickImportCard: React.FC<MobileQuickImportCardProps> = ({
    onImportContent,
    onRequestManualPaste,
    isProcessing = false,
    highlightClipboard = false,
    hideClipboardButton = false,
    defaultGuideOpen = false,
    iosShortcutManifest,
    iosShortcutIcloudUrl,
    className = '',
}) => {
    const { t } = useTranslation();
    const bookmarkletCode = useMemo(() => buildBookmarkletCode(), []);
    const shortcutImportUrl = useMemo(() => buildIosShortcutImportUrl(), []);
    const isIosDevice = useMemo(() => detectMobilePlatform() === 'ios', []);
    const bookmarkName = t('mobileImport.bookmarkName', BOOKMARKLET_DEFAULT_NAME_VI);

    const bookmarkletAnchorRef = useRef<HTMLAnchorElement>(null);

    const [activeGuideTab, setActiveGuideTab] = useState<GuideTab>(() =>
        isIosDevice ? 'ios-shortcut' : 'bookmarklet'
    );
    const [isGuideOpen, setIsGuideOpen] = useState<boolean>(defaultGuideOpen);
    const [isBookmarkDialogOpen, setIsBookmarkDialogOpen] = useState<boolean>(false);
    const [fetchedManifest, setFetchedManifest] = useState<IosShortcutManifest | null>(null);
    const [isReadingClipboard, setIsReadingClipboard] = useState(false);
    const [inlineNotice, setInlineNotice] = useState<{ type: 'error' | 'info'; message: string } | null>(null);
    const [copiedTarget, setCopiedTarget] = useState<'bookmarklet' | 'js' | 'url' | null>(null);

    // Attach javascript: URL via DOM ref so browsers support native drag-to-bookmarks-bar
    // without triggering React 19's JSX javascript: URL security warning.
    useEffect(() => {
        const anchor = bookmarkletAnchorRef.current;
        if (!anchor) return;
        anchor.setAttribute('href', bookmarkletCode);
    }, [bookmarkletCode, highlightClipboard]);

    useEffect(() => {
        if (iosShortcutManifest !== undefined) return;
        const controller = new AbortController();
        void fetchIosShortcutManifest(controller.signal).then((loaded) => {
            if (loaded && !controller.signal.aborted) {
                setFetchedManifest(loaded);
            }
        });
        return () => controller.abort();
    }, [iosShortcutManifest]);

    const shortcutDistribution = useMemo(() => {
        const activeManifest = iosShortcutManifest !== undefined ? iosShortcutManifest : fetchedManifest;
        const envIcloud = iosShortcutIcloudUrl ?? import.meta.env.VITE_IOS_SHORTCUT_ICLOUD_URL;
        return resolveIosShortcutDistribution(activeManifest, envIcloud);
    }, [iosShortcutManifest, fetchedManifest, iosShortcutIcloudUrl]);

    const handleClipboardImport = async () => {
        if (isProcessing || isReadingClipboard) return;
        setInlineNotice(null);
        setIsReadingClipboard(true);

        try {
            const result = await readClipboardScheduleText();
            if (result.ok) {
                await onImportContent(result.content);
                return;
            }

            if (result.reason === 'too_large') {
                setInlineNotice({
                    type: 'error',
                    message: t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.'),
                });
                return;
            }

            if (result.reason === 'empty') {
                setInlineNotice({
                    type: 'info',
                    message: t(
                        'mobileImport.errors.clipboardEmpty',
                        'Bảng nhớ tạm đang trống. Hãy sao chép mã lịch UMS rồi thử lại hoặc dán trực tiếp vào ô bên dưới.'
                    ),
                });
                return;
            }

            setInlineNotice({
                type: 'info',
                message: t(
                    'mobileImport.errors.clipboardDenied',
                    'Trình duyệt chưa cấp quyền đọc Clipboard tự động. Bạn hãy dán trực tiếp vào ô nhập bên dưới.'
                ),
            });
            onRequestManualPaste?.();
        } finally {
            setIsReadingClipboard(false);
        }
    };

    const handleCopySnippet = async (target: 'bookmarklet' | 'js' | 'url', value: string) => {
        const ok = await copyTextToClipboard(value);
        if (ok) {
            setCopiedTarget(target);
            window.setTimeout(() => {
                setCopiedTarget((prev) => (prev === target ? null : prev));
            }, 2200);
        }
    };

    const busy = isProcessing || isReadingClipboard;

    return (
        <section
            aria-label={t('mobileImport.sectionLabel', 'Tải lịch trực tiếp từ web UMS')}
            className={`w-full rounded-container border overflow-hidden transition-colors ${
                highlightClipboard
                    ? 'bg-brand-subtle border-brand p-3.5 sm:p-4'
                    : 'bg-surface border-border'
            } ${className}`}
        >
            {highlightClipboard ? (
                <>
                    {/* Promoted iOS Shortcut Return Flow */}
                    <div className="min-w-0">
                        <h2 className="text-xs font-semibold text-text-primary leading-snug">
                            {t('mobileImport.shortcutReadyTitle', 'Sẵn sàng cập nhật từ Phím tắt')}
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                            {t(
                                'mobileImport.shortcutReadyDesc',
                                'Chạm nút bên dưới để dán lịch UMS vừa sao chép và cập nhật ngay mà không cần chọn tệp.'
                            )}
                        </p>
                    </div>

                    {inlineNotice && (
                        <div
                            role="alert"
                            className={`mt-2.5 p-2.5 rounded-control text-xs font-medium border border-border ${
                                inlineNotice.type === 'error'
                                    ? 'bg-danger-subtle text-danger'
                                    : 'bg-warning-subtle text-warning'
                            }`}
                        >
                            {inlineNotice.message}
                        </div>
                    )}

                    <div className="mt-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <button
                            type="button"
                            onClick={handleClipboardImport}
                            disabled={busy}
                            className="w-full sm:flex-1 h-12 px-4 rounded-control bg-brand-action hover:bg-brand-action-hover disabled:opacity-50 text-brand-on-action text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            {busy ? <RefreshCw size={16} className="animate-spin" /> : <ClipboardPaste size={17} />}
                            <span>
                                {busy
                                    ? t('mobileImport.readingClipboard', 'Đang đọc lịch từ Clipboard...')
                                    : t('mobileImport.pasteButton', 'Dán mã HTML từ Clipboard')}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsGuideOpen((prev) => !prev)}
                            className="w-full sm:w-auto min-h-[44px] px-3.5 rounded-control bg-surface-subtle hover:bg-border/40 border border-border text-text-primary text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <Bookmark size={14} />
                            <span>{t('mobileImport.guideToggle', 'Hướng dẫn cài đặt')}</span>
                            {isGuideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                    </div>
                </>
            ) : (
                <>
                    {/* Desktop Quick Bar (hidden on mobile so mobile stays a single collapsed accordion row) */}
                    <div className="hidden sm:block px-4 pt-3.5 pb-3 border-b border-border">
                        <h2 className="text-xs font-semibold text-text-primary leading-snug">
                            {t('mobileImport.title', 'Tải lịch trực tiếp từ web UMS')}
                        </h2>

                        {inlineNotice && (
                            <div
                                role="alert"
                                className={`mt-2.5 p-2.5 rounded-control text-xs font-medium border border-border ${
                                    inlineNotice.type === 'error'
                                        ? 'bg-danger-subtle text-danger'
                                        : 'bg-warning-subtle text-warning'
                                }`}
                            >
                                {inlineNotice.message}
                            </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {/* Desktop 1-Second Drag-and-Drop Bookmarklet (flat Cobalt-tinted, non-shouting) */}
                            <a
                                ref={bookmarkletAnchorRef}
                                draggable={true}
                                aria-label={t('mobileImport.dragBookmarkletAria', '📅 Cập nhật Lịch giảng TdyTime — Kéo thả lên thanh Dấu trang')}
                                title={t('mobileImport.dragBookmarkletTitle', 'Giữ chuột kéo thả lên Thanh Dấu trang (Bookmarks Bar) hoặc bấm để mở hộp thoại tạo Bookmark')}
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('text/uri-list', bookmarkletCode);
                                    e.dataTransfer.setData('text/plain', bookmarkletCode);
                                    e.dataTransfer.effectAllowed = 'copyLink';
                                }}
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsBookmarkDialogOpen(true);
                                }}
                                className="inline-flex h-10 px-3 rounded-control bg-brand-subtle hover:bg-brand-subtle/80 border border-brand/40 text-brand text-xs font-semibold items-center justify-center gap-1.5 cursor-grab active:cursor-grabbing select-none whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                <GripVertical size={14} className="opacity-75 shrink-0" aria-hidden="true" />
                                <span>{bookmarkName}</span>
                            </a>

                            {/* 1-Click Create Bookmark Dialog Button (Chrome Desktop) */}
                            <button
                                type="button"
                                onClick={() => setIsBookmarkDialogOpen(true)}
                                className="h-10 px-3 rounded-control bg-surface-subtle hover:bg-border/40 border border-border text-text-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                <BookmarkPlus size={14} className="shrink-0 text-brand" aria-hidden="true" />
                                <span>{t('mobileImport.createBookmarkBtn', 'Tạo Bookmark')}</span>
                            </button>

                            {/* Flat Secondary Copy Bookmarklet Button */}
                            <button
                                type="button"
                                onClick={() => handleCopySnippet('bookmarklet', bookmarkletCode)}
                                className="flex-1 min-w-[165px] h-10 px-3 rounded-control bg-surface-subtle hover:bg-border/40 border border-border text-text-primary text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                {copiedTarget === 'bookmarklet' ? (
                                    <Check size={14} className="shrink-0 text-success" />
                                ) : (
                                    <Copy size={14} className="shrink-0 text-text-secondary" />
                                )}
                                <span>
                                    {copiedTarget === 'bookmarklet'
                                        ? t('mobileImport.bookmarkletCopied', 'Đã chép mã Bookmarklet!')
                                        : t('mobileImport.copyBookmarkletBtn', 'Sao chép Bookmarklet 1 chạm')}
                                </span>
                            </button>

                            {!hideClipboardButton && (
                                <button
                                    type="button"
                                    onClick={handleClipboardImport}
                                    disabled={busy}
                                    className="h-10 px-3 rounded-control bg-surface-subtle hover:bg-border/40 border border-border disabled:opacity-50 text-text-primary text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    {busy ? <RefreshCw size={14} className="animate-spin" /> : <ClipboardPaste size={14} />}
                                    <span>
                                        {busy
                                            ? t('mobileImport.readingClipboard', 'Đang đọc lịch từ Clipboard...')
                                            : t('mobileImport.pasteButton', 'Dán mã HTML từ Clipboard')}
                                    </span>
                                </button>
                            )}
                        </div>

                        <p className="mt-2 text-[11px] text-text-muted leading-snug">
                            {t(
                                'mobileImport.dragBookmarkletHint',
                                'Kéo thả lên Thanh Dấu trang (Ctrl+Shift+B) hoặc bấm "Tạo Bookmark" · Khi bấm trên UMS có thể chọn mở TdyTime/PWA hoặc lưu tệp HTML tự đặt tên.'
                            )}
                        </p>
                    </div>

                    {/* Unified Single-Row Accordion Disclosure (sole visible row on mobile when collapsed) */}
                    <button
                        type="button"
                        onClick={() => setIsGuideOpen((prev) => !prev)}
                        aria-expanded={isGuideOpen}
                        aria-controls="mobile-import-setup-guide"
                        className="w-full min-h-[48px] sm:min-h-[42px] px-3.5 sm:px-4 py-3 sm:py-2.5 bg-surface hover:bg-surface-subtle text-text-primary sm:text-text-secondary sm:hover:text-text-primary text-xs font-medium flex items-center justify-between gap-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
                    >
                        <span className="sm:hidden truncate">
                            {t('mobileImport.mobileSetupToggle', 'Cài đặt lấy lịch tự động từ UMS (1 lần)')}
                        </span>
                        <span className="hidden sm:inline truncate">
                            {t('mobileImport.guideToggle', 'Hướng dẫn cài đặt Bookmarklet & iOS')}
                        </span>
                        {isGuideOpen ? (
                            <ChevronUp size={15} className="shrink-0 text-text-muted" />
                        ) : (
                            <ChevronDown size={15} className="shrink-0 text-text-muted" />
                        )}
                    </button>
                </>
            )}

            {/* Collapsible Setup Guide (One-Time Setup) */}
            {isGuideOpen && (
                <div
                    id="mobile-import-setup-guide"
                    className={`${
                        highlightClipboard ? 'mt-3 pt-3' : 'px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-3'
                    } border-t border-border space-y-3`}
                >
                    {/* Segmented Method Tabs */}
                    <div
                        role="tablist"
                        aria-label={t('mobileImport.platformTabsLabel', 'Chọn phương thức lấy lịch trực tiếp')}
                        className="grid grid-cols-2 p-1 bg-surface-subtle border border-border rounded-control"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeGuideTab === 'bookmarklet'}
                            onClick={() => setActiveGuideTab('bookmarklet')}
                            className={`min-h-[38px] rounded-[6px] text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                activeGuideTab === 'bookmarklet'
                                    ? 'bg-surface text-brand border border-border'
                                    : 'text-text-secondary hover:text-text-primary'
                            }`}
                        >
                            {t('mobileImport.bookmarkletTab', 'Bookmarklet (Mọi máy)')}
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeGuideTab === 'ios-shortcut'}
                            onClick={() => setActiveGuideTab('ios-shortcut')}
                            className={`min-h-[38px] rounded-[6px] text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                activeGuideTab === 'ios-shortcut'
                                    ? 'bg-surface text-brand border border-border'
                                    : 'text-text-secondary hover:text-text-primary'
                            }`}
                        >
                            {t('mobileImport.iosTab', 'iOS (Apple Shortcuts)')}
                        </button>
                    </div>

                    {activeGuideTab === 'bookmarklet' ? (
                        <div className="space-y-2.5 text-xs text-text-secondary">
                            {/* Mobile-only Flat Secondary Copy Button inside the 1-time setup panel */}
                            {!highlightClipboard && (
                                <button
                                    type="button"
                                    onClick={() => handleCopySnippet('bookmarklet', bookmarkletCode)}
                                    className="sm:hidden w-full h-11 px-3.5 rounded-control bg-surface-subtle hover:bg-border/40 border border-border text-text-primary text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    {copiedTarget === 'bookmarklet' ? (
                                        <Check size={14} className="shrink-0 text-success" />
                                    ) : (
                                        <Copy size={14} className="shrink-0 text-text-secondary" />
                                    )}
                                    <span>
                                        {copiedTarget === 'bookmarklet'
                                            ? t('mobileImport.bookmarkletCopied', 'Đã chép mã Bookmarklet!')
                                            : t('mobileImport.copyBookmarkletBtn', 'Sao chép Bookmarklet 1 chạm')}
                                    </span>
                                </button>
                            )}

                            {/* Desktop 1-second quick tip (hidden on mobile) */}
                            <p className="hidden sm:block p-2.5 rounded-control bg-brand-subtle border border-border text-[11px] text-text-primary leading-relaxed">
                                {t(
                                    'mobileImport.bookmarkletPcQuickTip',
                                    'Máy tính (1 giây): Kéo nút "📅 Cập nhật Lịch giảng TdyTime" ở trên thả lên Thanh Dấu trang, hoặc bấm "Tạo Bookmark" để tải tệp .html nhập vào Chrome. Nếu bật Chrome Sync, dấu trang sẽ tự đồng bộ xuống điện thoại.'
                                )}
                            </p>

                            <p className="font-semibold text-text-primary pt-0.5">
                                {t('mobileImport.bookmarkletSetupTitle', 'Cài đặt thủ công trên điện thoại (Android Chrome, iOS Safari):')}
                            </p>
                            <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step1',
                                        'Chạm nút "Sao chép Bookmarklet 1 chạm" ở trên để chép đoạn mã javascript:... (chuẩn ASCII tương thích iOS Safari).'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step2',
                                        'Lưu trang hiện tại vào Dấu trang (Bookmark) của trình duyệt và đặt tên: 📅 Cập nhật Lịch giảng TdyTime (hoặc tên ngắn TdyTime).'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step3',
                                        'Mở mục chỉnh sửa Dấu trang vừa lưu → xóa dòng Địa chỉ (URL) cũ và dán đoạn mã Bookmarklet vừa chép vào → Lưu.'
                                    )}
                                </li>
                            </ol>

                            <p className="font-semibold text-text-primary pt-1">
                                {t('mobileImport.bookmarkletUseTitle', 'Cách dùng mỗi khi lịch thay đổi (mở TdyTime/PWA hoặc lưu tệp HTML):')}
                            </p>
                            <ul className="space-y-1.5 list-disc list-inside leading-relaxed">
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletUsage.android',
                                        'Android (Chrome/Edge): Đang mở trang lịch giảng UMS → chạm thanh địa chỉ, gõ "TdyTime" → chạm vào dấu trang có biểu tượng ngôi sao.'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletUsage.ios',
                                        'iOS (Safari): Đang mở trang lịch giảng UMS trên Safari → chạm biểu tượng Dấu trang (cuốn sách) → chạm "📅 Cập nhật Lịch giảng TdyTime".'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletUsage.desktop',
                                        'Máy tính: Đang mở trang lịch giảng UMS → bấm nút "📅 Cập nhật Lịch giảng TdyTime" trên thanh Dấu trang → chọn "Chuyển qua ứng dụng TdyTime / PWA" hoặc "Lưu Lịch giảng HTML" (tự đặt tên, VD: NguyenVanAn-20262027-HK1-20261218.html).'
                                    )}
                                </li>
                            </ul>

                            {/* Critical Bookmarklet Notes */}
                            <div className="p-2.5 rounded-control bg-warning-subtle border border-border space-y-1.5">
                                <div className="flex items-center gap-1.5 font-semibold text-warning">
                                    <AlertTriangle size={14} className="shrink-0" />
                                    <span>{t('mobileImport.bookmarkletNotesTitle', 'Lưu ý quan trọng khi dùng Bookmarklet')}</span>
                                </div>
                                <ul className="space-y-1 text-[11px] text-text-primary list-disc list-inside leading-relaxed">
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.iosJsError',
                                            'Trên iPhone báo "JavaScript không hoạt động": (1) Nếu dùng Chrome iOS, không bấm trong menu Dấu trang — hãy gõ tên dấu trang ngay trên thanh địa chỉ hoặc chạy bằng Safari; (2) Kiểm tra Cài đặt iPhone → Safari → Nâng cao → bật JavaScript; (3) Hãy sao chép lại mã Bookmarklet v2.1.0 mới nhất (đã mã hóa chuẩn ASCII cho iOS).'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.androidAddressBar',
                                            'Trên Chrome Android, KHÔNG mở Bookmark từ menu Dấu trang (sẽ mở trang mới thay vì chạy trên UMS) — hãy gõ tên "TdyTime" ngay trên thanh địa chỉ rồi chạm kết quả có ngôi sao.'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.diagnosticLog',
                                            'Nếu phát sinh lỗi khi chạy trên UMS, hộp thoại sẽ hiện sẵn nút "Sao chép log chẩn đoán" để bạn gửi lại đội ngũ hỗ trợ kiểm tra nhanh.'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.iosPwa',
                                            'Nếu bạn dùng TdyTime cài ở Màn hình chính (PWA) trên iOS, ưu tiên chuyển sang tab "iOS (Apple Shortcuts)" để cập nhật thẳng vào bộ nhớ của PWA.'
                                        )}
                                    </li>
                                </ul>
                            </div>
                        </div>
                    ) : (
                        <IosShortcutInstallPanel
                            distribution={shortcutDistribution}
                            shortcutImportUrl={shortcutImportUrl}
                            copiedTarget={copiedTarget}
                            onCopySnippet={handleCopySnippet}
                        />
                    )}

                    {/* Quiet privacy caption inside setup guide */}
                    <div className="pt-2.5 border-t border-border flex items-center gap-1.5 text-[11px] text-text-muted">
                        <ShieldCheck size={13} className="shrink-0 text-text-muted" aria-hidden="true" />
                        <span>
                            {t(
                                'mobileImport.privacyNote',
                                'Chạy trực tiếp trên trình duyệt — không gửi mật khẩu hay lịch qua máy chủ.'
                            )}
                        </span>
                    </div>
                </div>
            )}

            {/* Desktop 1-Click Create Bookmark Modal */}
            <CreateBookmarkModal
                isOpen={isBookmarkDialogOpen}
                onClose={() => setIsBookmarkDialogOpen(false)}
                bookmarkName={bookmarkName}
                bookmarkletCode={bookmarkletCode}
            />
        </section>
    );
};

export default MobileQuickImportCard;
