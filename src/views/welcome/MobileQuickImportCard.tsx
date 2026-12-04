/**
 * MobileQuickImportCard — Mobile-First Zero-Credential Direct Web Import
 *
 * Supports getting timetable data directly from the live UMS webpage (no HTML file download):
 * 1. Cross-platform Bookmarklet (`postMessage` handshake + automatic clipboard fallback) —
 *    works on Android Chrome/Edge, iOS Safari, and Desktop browsers.
 * 2. Apple Shortcuts (iOS Safari Share Sheet) — optional native iOS Share Sheet workflow.
 * 3. 1-tap Clipboard Paste & Update CTA for instant import on any device.
 */

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Bookmark,
    ClipboardPaste,
    Smartphone,
    Copy,
    Check,
    ChevronDown,
    ChevronUp,
    ShieldCheck,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react';
import {
    IOS_SHORTCUT_JS_SNIPPET,
    buildBookmarkletCode,
    buildIosShortcutImportUrl,
    copyTextToClipboard,
    readClipboardScheduleText,
} from '@/core/pwa/shareTarget.service';

export interface MobileQuickImportCardProps {
    onImportContent: (content: string) => Promise<unknown> | void;
    onRequestManualPaste?: () => void;
    isProcessing?: boolean;
    highlightClipboard?: boolean;
    hideClipboardButton?: boolean;
    defaultGuideOpen?: boolean;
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
    className = '',
}) => {
    const { t } = useTranslation();
    const bookmarkletCode = useMemo(() => buildBookmarkletCode(), []);
    const shortcutImportUrl = useMemo(() => buildIosShortcutImportUrl(), []);

    const [activeGuideTab, setActiveGuideTab] = useState<GuideTab>('bookmarklet');
    const [isGuideOpen, setIsGuideOpen] = useState<boolean>(defaultGuideOpen);
    const [isReadingClipboard, setIsReadingClipboard] = useState(false);
    const [inlineNotice, setInlineNotice] = useState<{ type: 'error' | 'info'; message: string } | null>(null);
    const [copiedTarget, setCopiedTarget] = useState<'bookmarklet' | 'js' | 'url' | null>(null);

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
            className={`w-full rounded-2xl border transition-colors ${
                highlightClipboard
                    ? 'bg-accent-50/40 dark:bg-accent-950/20 border-accent-400 dark:border-accent-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
            } p-4 sm:p-5 ${className}`}
        >
            {/* Header */}
            <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 flex items-center justify-center shrink-0">
                    <Smartphone size={19} strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                        {highlightClipboard
                            ? t('mobileImport.shortcutReadyTitle', 'Sẵn sàng cập nhật từ Phím tắt')
                            : t('mobileImport.title', 'Tải lịch trực tiếp từ web UMS')}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {highlightClipboard
                            ? t(
                                  'mobileImport.shortcutReadyDesc',
                                  'Chạm nút bên dưới để dán lịch UMS vừa sao chép và cập nhật ngay mà không cần chọn tệp.'
                              )
                            : t(
                                  'mobileImport.subtitle',
                                  'Dùng Bookmarklet 1 chạm (Android Chrome, iOS Safari, PC) hoặc Apple Shortcuts (iOS).'
                              )}
                    </p>
                </div>
            </div>

            {/* Inline status / error notice */}
            {inlineNotice && (
                <div
                    role="alert"
                    className={`mt-3 p-3 rounded-xl text-xs font-medium border ${
                        inlineNotice.type === 'error'
                            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                            : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300'
                    }`}
                >
                    {inlineNotice.message}
                </div>
            )}

            {/* Primary thumb-friendly actions (48px height) */}
            <div className="mt-3.5 flex flex-col sm:flex-row gap-2">
                {highlightClipboard ? (
                    <button
                        type="button"
                        onClick={handleClipboardImport}
                        disabled={busy}
                        className="w-full sm:flex-1 h-12 px-4 rounded-xl bg-accent-action hover:bg-accent-action-hover disabled:opacity-50 text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                    >
                        {busy ? <RefreshCw size={16} className="animate-spin" /> : <ClipboardPaste size={17} />}
                        <span>
                            {busy
                                ? t('mobileImport.readingClipboard', 'Đang đọc lịch từ Clipboard...')
                                : t('mobileImport.pasteButton', 'Dán mã HTML từ Clipboard')}
                        </span>
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={() => handleCopySnippet('bookmarklet', bookmarkletCode)}
                        className="w-full sm:flex-1 h-12 px-4 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                    >
                        {copiedTarget === 'bookmarklet' ? <Check size={17} /> : <Bookmark size={17} />}
                        <span>
                            {copiedTarget === 'bookmarklet'
                                ? t('mobileImport.bookmarkletCopied', 'Đã chép mã Bookmarklet!')
                                : t('mobileImport.copyBookmarkletBtn', 'Sao chép Bookmarklet 1 chạm')}
                        </span>
                    </button>
                )}

                {(highlightClipboard || !hideClipboardButton) && (
                    <button
                        type="button"
                        onClick={highlightClipboard ? () => setIsGuideOpen((prev) => !prev) : handleClipboardImport}
                        disabled={!highlightClipboard && busy}
                        className="w-full sm:w-auto min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                    >
                        {highlightClipboard ? (
                            <>
                                <Bookmark size={15} />
                                <span>{t('mobileImport.guideToggle', 'Hướng dẫn cài đặt')}</span>
                                {isGuideOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </>
                        ) : (
                            <>
                                {busy ? <RefreshCw size={15} className="animate-spin" /> : <ClipboardPaste size={15} />}
                                <span>
                                    {busy
                                        ? t('mobileImport.readingClipboard', 'Đang đọc lịch từ Clipboard...')
                                        : t('mobileImport.pasteButton', 'Dán mã HTML từ Clipboard')}
                                </span>
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Secondary guide toggle when not highlighted */}
            {!highlightClipboard && (
                <button
                    type="button"
                    onClick={() => setIsGuideOpen((prev) => !prev)}
                    aria-expanded={isGuideOpen}
                    aria-controls="mobile-import-setup-guide"
                    className="mt-2.5 w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                >
                    <span>{t('mobileImport.guideToggle', 'Hướng dẫn cài đặt Bookmarklet & iOS Shortcut')}</span>
                    {isGuideOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
            )}

            {/* Zero-credential privacy line */}
            <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <ShieldCheck size={14} className="shrink-0 mt-0.5 text-accent-600 dark:text-accent-400" />
                <span>
                    {t(
                        'mobileImport.privacyNote',
                        'Chạy trực tiếp trên trình duyệt của bạn — không gửi mật khẩu hay lịch giảng qua máy chủ trung gian.'
                    )}
                </span>
            </div>

            {/* Collapsible Setup Guide */}
            {isGuideOpen && (
                <div
                    id="mobile-import-setup-guide"
                    className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5"
                >
                    {/* Segmented Method Tabs */}
                    <div
                        role="tablist"
                        aria-label={t('mobileImport.platformTabsLabel', 'Chọn phương thức lấy lịch trực tiếp')}
                        className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeGuideTab === 'bookmarklet'}
                            onClick={() => setActiveGuideTab('bookmarklet')}
                            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                activeGuideTab === 'bookmarklet'
                                    ? 'bg-white dark:bg-slate-800 text-accent-700 dark:text-accent-300 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            {t('mobileImport.bookmarkletTab', 'Bookmarklet (Mọi máy)')}
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeGuideTab === 'ios-shortcut'}
                            onClick={() => setActiveGuideTab('ios-shortcut')}
                            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                                activeGuideTab === 'ios-shortcut'
                                    ? 'bg-white dark:bg-slate-800 text-accent-700 dark:text-accent-300 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            {t('mobileImport.iosTab', 'iOS (Apple Shortcuts)')}
                        </button>
                    </div>

                    {activeGuideTab === 'bookmarklet' ? (
                        <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                            <p className="font-bold text-slate-800 dark:text-slate-100">
                                {t('mobileImport.bookmarkletSetupTitle', 'Cài đặt 1 lần duy nhất (Android Chrome, iOS Safari, PC):')}
                            </p>
                            <ol className="space-y-2 list-decimal list-inside leading-relaxed">
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step1',
                                        'Chạm nút "Sao chép Bookmarklet 1 chạm" ở trên để chép đoạn mã javascript:...'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step2',
                                        'Lưu trang hiện tại vào Dấu trang (Bookmark) của trình duyệt và đặt tên ngắn dễ nhớ, ví dụ: TdyTime.'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletSteps.step3',
                                        'Mở mục chỉnh sửa Dấu trang vừa lưu → xóa dòng Địa chỉ (URL) cũ và dán đoạn mã Bookmarklet vừa chép vào → Lưu.'
                                    )}
                                </li>
                            </ol>

                            <p className="font-bold text-slate-800 dark:text-slate-100 pt-1">
                                {t('mobileImport.bookmarkletUseTitle', 'Cách dùng mỗi khi lịch thay đổi (không cần tải file HTML):')}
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
                                        'iOS (Safari): Đang mở trang lịch giảng UMS → chạm biểu tượng Dấu trang (cuốn sách) → chạm "TdyTime".'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.bookmarkletUsage.desktop',
                                        'Máy tính: Đang mở trang lịch giảng UMS → bấm trực tiếp nút "TdyTime" trên thanh Dấu trang.'
                                    )}
                                </li>
                            </ul>

                            {/* Critical Bookmarklet Notes */}
                            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                                <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                                    <AlertTriangle size={14} className="shrink-0" />
                                    <span>{t('mobileImport.bookmarkletNotesTitle', 'Lưu ý quan trọng khi dùng Bookmarklet')}</span>
                                </div>
                                <ul className="space-y-1 text-[11px] text-amber-900 dark:text-amber-200/90 list-disc list-inside leading-relaxed">
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.androidAddressBar',
                                            'Trên Chrome Android, KHÔNG mở Bookmark từ menu Dấu trang (sẽ mở trang mới thay vì chạy trên UMS) — hãy gõ tên "TdyTime" ngay trên thanh địa chỉ rồi chạm kết quả có ngôi sao.'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.bookmarkletNotes.popupFallback',
                                            'Nếu trình duyệt chặn cửa sổ bật lên (pop-up), Bookmarklet sẽ tự động sao chép lịch UMS vào Clipboard — bạn chỉ cần mở TdyTime và chạm "Dán mã HTML từ Clipboard".'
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
                        <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                            <ol className="space-y-2 list-decimal list-inside leading-relaxed">
                                <li>
                                    {t(
                                        'mobileImport.iosSteps.step1',
                                        'Mở ứng dụng Phím tắt (Shortcuts) → tạo mới → chạm biểu tượng (i) bật "Hiển thị trong Bảng chia sẻ", chỉ chọn nhận "Trang web Safari".'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.iosSteps.step2',
                                        'Thêm tác vụ "Chạy JavaScript trên trang web" (Run JavaScript on Web Page) và dán đoạn mã bên dưới:'
                                    )}
                                </li>
                            </ol>

                            {/* Copyable JS snippet */}
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                <code className="text-[11px] font-mono text-slate-800 dark:text-slate-200 break-all">
                                    {IOS_SHORTCUT_JS_SNIPPET}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopySnippet('js', IOS_SHORTCUT_JS_SNIPPET)}
                                    className="shrink-0 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-accent-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                                >
                                    {copiedTarget === 'js' ? <Check size={13} /> : <Copy size={13} />}
                                    <span>
                                        {copiedTarget === 'js'
                                            ? t('mobileImport.copied', 'Đã chép')
                                            : t('mobileImport.copyJs', 'Chép mã')}
                                    </span>
                                </button>
                            </div>

                            <ol start={3} className="space-y-2 list-decimal list-inside leading-relaxed">
                                <li>
                                    {t(
                                        'mobileImport.iosSteps.step3',
                                        'Thêm tác vụ "Sao chép vào Bảng nhớ tạm" (Copy to Clipboard) nhận đầu ra từ bước 2.'
                                    )}
                                </li>
                                <li>
                                    {t(
                                        'mobileImport.iosSteps.step4',
                                        'Nếu dùng TdyTime trên Safari: thêm tác vụ "Mở URL" với liên kết dưới đây. Nếu dùng TdyTime cài ở Màn hình chính (PWA): thêm "Hiển thị thông báo" rồi mở TdyTime và bấm "Dán mã HTML từ Clipboard".'
                                    )}
                                </li>
                            </ol>

                            {/* Copyable Deep Link URL */}
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                                <code className="text-[11px] font-mono text-slate-800 dark:text-slate-200 break-all">
                                    {shortcutImportUrl}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopySnippet('url', shortcutImportUrl)}
                                    className="shrink-0 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-accent-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                                >
                                    {copiedTarget === 'url' ? <Check size={13} /> : <Copy size={13} />}
                                    <span>
                                        {copiedTarget === 'url'
                                            ? t('mobileImport.copied', 'Đã chép')
                                            : t('mobileImport.copyUrl', 'Chép URL')}
                                    </span>
                                </button>
                            </div>

                            {/* Critical iOS Notes */}
                            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                                <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                                    <AlertTriangle size={14} className="shrink-0" />
                                    <span>{t('mobileImport.iosNotesTitle', 'Lưu ý quan trọng trên iOS')}</span>
                                </div>
                                <ul className="space-y-1 text-[11px] text-amber-900 dark:text-amber-200/90 list-disc list-inside leading-relaxed">
                                    <li>
                                        {t(
                                            'mobileImport.iosNotes.allowScripts',
                                            'Bật 1 lần duy nhất: Cài đặt iOS → Phím tắt → Nâng cao → Cho phép chạy tập lệnh (Allow Running Scripts).'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.iosNotes.storageSandbox',
                                            'iOS tách biệt dữ liệu giữa Safari và PWA Màn hình chính: nếu bạn dùng biểu tượng PWA trên Màn hình chính, không dùng bước "Mở URL" (vì sẽ mở Safari) mà hãy chuyển tay về PWA rồi bấm "Dán mã HTML từ Clipboard".'
                                        )}
                                    </li>
                                    <li>
                                        {t(
                                            'mobileImport.iosNotes.semester',
                                            'Trên trang lịch UMS, hãy chọn đúng học kỳ cần lấy trước khi bấm Chia sẻ.'
                                        )}
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default MobileQuickImportCard;
