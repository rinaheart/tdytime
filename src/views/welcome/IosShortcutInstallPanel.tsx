/**
 * IosShortcutInstallPanel — 1-Tap Apple Shortcuts Installer & Upgraded Manual Fallback
 *
 * Implements the hybrid iOS 15-18+ distribution UX:
 * - Priority 1 (`icloud`): 1-tap official iCloud Shortcut link + optional secondary signed `.shortcut` download.
 * - Priority 2 (`signed-file`): Direct download of macOS-signed `TdyTime-UMS.shortcut` with 2-step accept hint.
 * - Priority 3 (`pending-sign`): Transparent status notice + GitHub Releases link + auto-expanded manual fallback
 *   (never exposes an unsigned `.shortcut` file that iOS 15-18+ would reject).
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    AlertTriangle,
    Check,
    ChevronDown,
    ChevronUp,
    Copy,
    Download,
    ExternalLink,
} from 'lucide-react';
import {
    IOS_SHORTCUT_JS_SNIPPET,
    type IosShortcutDistribution,
} from '@/core/pwa/iosShortcut.service';

export interface IosShortcutInstallPanelProps {
    distribution: IosShortcutDistribution;
    shortcutImportUrl: string;
    copiedTarget: 'bookmarklet' | 'js' | 'url' | null;
    onCopySnippet: (target: 'js' | 'url', value: string) => void;
}

export const IosShortcutInstallPanel: React.FC<IosShortcutInstallPanelProps> = ({
    distribution,
    shortcutImportUrl,
    copiedTarget,
    onCopySnippet,
}) => {
    const { t } = useTranslation();
    const [manualOverride, setManualOverride] = useState<boolean | null>(null);
    const isManualOpen = manualOverride ?? distribution.mode === 'pending-sign';

    const toggleManual = () => {
        setManualOverride(!isManualOpen);
    };

    return (
        <div className="space-y-4 text-xs text-text-secondary">
            {/* Quick-Install Header & Metadata (unboxed quiet metadata with middot separators) */}
            <div className="space-y-1.5">
                <div className="flex flex-col gap-0.5">
                    <h3 className="text-sm font-bold text-text-primary leading-snug">
                        {t('mobileImport.iosQuickInstall.title', 'Cài nhanh phím tắt TdyTime UMS')}
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-text-muted">
                        {t('mobileImport.iosQuickInstall.meta', 'v{{version}} · Safari, PWA & Lưu HTML · Có báo lỗi/log', {
                            version: distribution.version,
                        })}
                    </p>
                </div>
                <p className="leading-relaxed">
                    {t(
                        'mobileImport.iosQuickInstall.desc',
                        'Một phím tắt duy nhất: tự trích xuất bảng lịch UMS (kể cả iframe), chọn mở TdyTime (Safari/PWA) hoặc lưu tệp HTML tự đặt tên (VD: NguyenVanAn-20262027-HK1-20261218.html), kèm tự động báo lỗi & chép log chẩn đoán nếu gặp sự cố.'
                    )}
                </p>
            </div>

            {/* Hybrid Distribution Primary Action */}
            {distribution.mode === 'icloud' && distribution.primaryUrl && (
                <div className="space-y-2">
                    <a
                        href={distribution.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[48px] px-4 rounded-control bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-sm font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <ExternalLink size={17} className="shrink-0" />
                        <span>{t('mobileImport.iosQuickInstall.icloudCta', 'Nhận phím tắt 1 chạm (iCloud)')}</span>
                    </a>
                    <p className="text-[11px] text-text-muted leading-relaxed">
                        {t(
                            'mobileImport.iosQuickInstall.icloudHint',
                            'Chạm nút trên → bấm "Nhận phím tắt" → chọn "Thêm phím tắt" trên iPhone/iPad.'
                        )}
                    </p>
                    {distribution.signedDownloadUrl && (
                        <a
                            href={distribution.signedDownloadUrl}
                            download={distribution.fileName}
                            className="w-full min-h-[44px] px-3 rounded-control bg-surface-subtle hover:bg-border/40 border border-border text-text-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        >
                            <Download size={15} className="shrink-0" />
                            <span>
                                {t(
                                    'mobileImport.iosQuickInstall.signedSecondaryCta',
                                    'Hoặc tải file .shortcut đã ký trực tiếp'
                                )}
                            </span>
                        </a>
                    )}
                </div>
            )}

            {distribution.mode === 'signed-file' && distribution.primaryUrl && (
                <div className="space-y-2.5">
                    <a
                        href={distribution.primaryUrl}
                        download={distribution.fileName}
                        className="w-full min-h-[48px] px-4 rounded-control bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <Download size={17} className="shrink-0" />
                        <span>
                            {t(
                                'mobileImport.iosQuickInstall.signedDownloadCta',
                                'Tải phím tắt TdyTime UMS'
                            )}
                        </span>
                    </a>
                    <div className="space-y-1">
                        <p className="font-semibold text-text-primary">
                            {t(
                                'mobileImport.iosQuickInstall.signedStepsTitle',
                                'Sau khi chạm tải về trên iPhone/iPad:'
                            )}
                        </p>
                        <ol className="space-y-1 list-decimal list-inside leading-relaxed">
                            <li>
                                {t(
                                    'mobileImport.iosQuickInstall.signedStep1',
                                    'Chạm "Tải về" trên Safari, rồi mở tệp TdyTime-UMS.shortcut trong mục Tải về (biểu tượng mũi tên xuống trên thanh địa chỉ).'
                                )}
                            </li>
                            <li>
                                {t(
                                    'mobileImport.iosQuickInstall.signedStep2',
                                    'Màn hình Phím tắt mở ra → chạm "Thêm phím tắt" (Add Shortcut) để hoàn tất.'
                                )}
                            </li>
                        </ol>
                    </div>
                </div>
            )}

            {distribution.mode === 'pending-sign' && (
                <div className="p-3 rounded-control bg-surface-subtle border border-border space-y-2.5">
                    <div className="space-y-1">
                        <p className="font-bold text-text-primary">
                            {t('mobileImport.iosQuickInstall.pendingTitle', 'Bản cài nhanh đang chờ ký số macOS')}
                        </p>
                        <p className="text-[11px] text-text-secondary leading-relaxed">
                            {t(
                                'mobileImport.iosQuickInstall.pendingDesc',
                                'Apple iOS 15+ chỉ cho phép nhập tệp .shortcut đã ký mật mã trên macOS. Bạn có thể tải bản đã ký từ trang phát hành GitHub hoặc dùng mục cài thủ công nâng cấp ngay bên dưới.'
                            )}
                        </p>
                    </div>
                    <a
                        href={distribution.releasesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-3 rounded-control bg-surface hover:bg-border/30 border border-border text-text-primary text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <ExternalLink size={15} className="shrink-0" />
                        <span>{t('mobileImport.iosQuickInstall.releasesCta', 'Mở bản phát hành GitHub')}</span>
                    </a>
                </div>
            )}

            {/* Daily Usage Guide */}
            <div className="pt-3 border-t border-border space-y-1.5">
                <p className="font-bold text-text-primary">
                    {t('mobileImport.iosQuickInstall.dailyUseTitle', 'Cách dùng mỗi khi lịch thay đổi:')}
                </p>
                <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                        {t(
                            'mobileImport.iosQuickInstall.dailyStep1',
                            'Mở trang Lịch trình giảng dạy UMS trên Safari (bắt buộc Safari, không dùng Chrome iOS) → chạm nút Chia sẻ (Share) → chọn "TdyTime UMS".'
                        )}
                    </li>
                    <li>
                        {t(
                            'mobileImport.iosQuickInstall.dailyStep2',
                            'Chọn 1 trong 4 tác vụ: "Chuyển qua TdyTime (Safari)", "Chuyển qua TdyTime (PWA Màn hình chính)", "Lưu Lịch giảng HTML (vào Tệp)" hoặc "Sao chép log chẩn đoán".'
                        )}
                    </li>
                </ol>
            </div>

            {/* Mandatory One-Time iOS Permission Reminder */}
            <div className="p-3 rounded-control bg-warning-subtle border border-border space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-warning">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{t('mobileImport.iosNotesTitle', 'Lưu ý quan trọng trên iOS')}</span>
                </div>
                <ul className="space-y-1 text-[11px] text-text-primary list-disc list-inside leading-relaxed">
                    <li>
                        {t(
                            'mobileImport.iosNotes.allowScripts',
                            'Bật 1 lần duy nhất: Cài đặt iOS → Phím tắt → Nâng cao → Cho phép chạy tập lệnh (Allow Running Scripts).'
                        )}
                    </li>
                    <li>
                        {t(
                            'mobileImport.iosNotes.safariOnly',
                            'Bắt buộc chạy từ bảng Chia sẻ của Safari trên trang lịch UMS (không mở trực tiếp trong ứng dụng Phím tắt hoặc từ Chrome iOS).'
                        )}
                    </li>
                    <li>
                        {t(
                            'mobileImport.iosNotes.errorLogAutoCopy',
                            'Nếu có lỗi (hết phiên, thiếu quyền JavaScript...), Phím tắt luôn hiện hộp thoại thông báo rõ ràng và tự động sao chép log lỗi vào Clipboard để bạn dán gửi hỗ trợ.'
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

            {/* Collapsible Advanced / Manual Setup Disclosure */}
            <div className="pt-3 border-t border-border">
                <button
                    type="button"
                    onClick={toggleManual}
                    aria-expanded={isManualOpen}
                    aria-controls="ios-shortcut-manual-steps"
                    className="w-full min-h-[44px] py-2 px-3 rounded-control border border-border hover:bg-surface-subtle text-text-primary text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                    <span className="text-left">
                        {t('mobileImport.iosQuickInstall.manualToggle', 'Cài thủ công (nâng cao — tự tạo 4 bước)')}
                    </span>
                    {isManualOpen ? <ChevronUp size={15} className="shrink-0" /> : <ChevronDown size={15} className="shrink-0" />}
                </button>

                {isManualOpen && (
                    <div id="ios-shortcut-manual-steps" className="mt-3 space-y-3">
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

                        {/* Copyable Upgraded JS Snippet */}
                        <div className="p-2.5 rounded-control bg-surface-subtle border border-border flex items-start justify-between gap-2">
                            <code className="max-h-24 overflow-y-auto text-[11px] font-mono text-text-primary break-all leading-relaxed">
                                {IOS_SHORTCUT_JS_SNIPPET}
                            </code>
                            <button
                                type="button"
                                onClick={() => onCopySnippet('js', IOS_SHORTCUT_JS_SNIPPET)}
                                className="shrink-0 min-h-[36px] px-2.5 rounded-control bg-surface border border-border text-text-primary hover:border-brand text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
                        <div className="p-2.5 rounded-control bg-surface-subtle border border-border flex items-center justify-between gap-2">
                            <code className="text-[11px] font-mono text-text-primary break-all">
                                {shortcutImportUrl}
                            </code>
                            <button
                                type="button"
                                onClick={() => onCopySnippet('url', shortcutImportUrl)}
                                className="shrink-0 min-h-[36px] px-2.5 rounded-control bg-surface border border-border text-text-primary hover:border-brand text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                            >
                                {copiedTarget === 'url' ? <Check size={13} /> : <Copy size={13} />}
                                <span>
                                    {copiedTarget === 'url'
                                        ? t('mobileImport.copied', 'Đã chép')
                                        : t('mobileImport.copyUrl', 'Chép URL')}
                                </span>
                            </button>
                        </div>

                        <p className="text-[11px] text-text-muted leading-relaxed">
                            {t(
                                'mobileImport.iosNotes.storageSandbox',
                                'iOS tách biệt dữ liệu giữa Safari và PWA Màn hình chính: nếu bạn dùng biểu tượng PWA trên Màn hình chính, không dùng bước "Mở URL" (vì sẽ mở Safari) mà hãy chuyển tay về PWA rồi bấm "Dán mã HTML từ Clipboard".'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IosShortcutInstallPanel;
