/**
 * Welcome View — TdyTime v2
 * Full-screen upload page with drag & drop, file input, paste, and history.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { formatSemester } from '@/core/schedule/schedule.utils';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { Upload, ClipboardPaste, RefreshCw, History, Trash2, ArrowRight, ArrowLeft, Globe, Check, X, Sun, Moon } from 'lucide-react';
import { useScheduleStore } from '@/core/stores/schedule.store';
import type { HistoryItem } from '@/core/schedule/history.service';
import { APP_VERSION } from '@/core/constants';
import ThemePicker from '@/ui/composites/ThemePicker';
import { changeLanguage, loadLanguage } from '@/i18n/config';
import { useExamStore } from '@/core/stores/exam.store';
import { useUIStore } from '@/core/stores/ui.store';
import {
    consumeSharedPayload,
    decodeHashSchedulePayload,
    getMobileImportTrigger,
    isBookmarkletCodeText,
    readClipboardScheduleText,
    registerFileLaunchConsumer,
    startBookmarkletHandshake,
} from '@/core/pwa/shareTarget.service';
import { isSameTeacherAndSemester } from '@/core/schedule';
import { parseScheduleHTML } from '@/core/schedule/parser';
import MobileQuickImportCard from './MobileQuickImportCard';

// ============================================
// Sub-components
// ============================================

/** Single history item card */
const HistoryCard = React.memo(({ item, isActive, onLoad, onDelete }: {
    item: HistoryItem;
    isActive: boolean;
    onLoad: (item: HistoryItem) => void;
    onDelete: (id: string) => void;
}) => {
    const { t } = useTranslation();
    const [isConfirming, setIsConfirming] = useState(false);

    const { teacherName, avatarChar, dateLabel } = useMemo(() => {
        const name = item.data.metadata.teacher.trim();
        const names = name.split(' ');
        const avatar = names.pop()?.charAt(0) || '?';

        const d = new Date(item.savedAt);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return {
            teacherName: name,
            avatarChar: avatar,
            dateLabel: `# ${year}-${month}-${day}`
        };
    }, [item]);

    // Reset confirmation when selection changes or mouse leaves could be nice
    // but let's keep it simple for now as requested (streamlined).

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => onLoad(item)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLoad(item);
                }
            }}
            className={`group p-4 rounded-2xl flex items-center justify-between transition-all duration-300 cursor-pointer border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus
                ${isActive
                    ? 'bg-white dark:bg-slate-900 border-accent-500 dark:border-accent-400 shadow-accent-500/5'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:shadow-md hover:border-accent-200 dark:hover:border-accent-900'
                }`}
        >
            <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs shadow-md uppercase transition-all
                    ${isActive ? 'bg-accent-action text-accent-on-action shadow-accent-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                    {avatarChar}
                </div>
                <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate transition-colors ${isActive ? 'text-accent-600 dark:text-accent-400' : 'text-slate-700 dark:text-slate-200'}`}>
                        {teacherName}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                        <p className={`text-[10px] font-bold whitespace-nowrap uppercase tracking-tighter ${isActive ? 'text-accent-500/70 dark:text-accent-400/70' : 'text-slate-400 dark:text-slate-500'}`}>
                            {item.data.metadata.academicYear} • {formatSemester(item.data.metadata.semester)}
                        </p>
                        <span className={`text-[10px] font-num ${isActive ? 'text-accent-300 dark:text-accent-700' : 'text-slate-300 dark:text-slate-600'}`}>
                            {dateLabel}
                        </span>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-1 min-w-[32px] justify-end">
                {isConfirming ? (
                    <div className="flex items-center gap-1.5 animate-in fade-in slide-in-from-right-3 duration-300">
                        <span className="text-[10px] font-black text-red-500 uppercase tracking-tighter mr-1 select-none">
                            {t('common.save') === 'Lưu' ? 'Xóa?' : 'Delete?'}
                        </span>
                        <button
                            onClick={(e) => { e.stopPropagation(); setIsConfirming(false); }}
                            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors"
                            aria-label={t('common.cancel')}
                        >
                            <X size={14} />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                            className="p-1.5 text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg shadow-red-600/20 transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                            aria-label={t('settings.dangerZone.confirmButton')}
                        >
                            <Check size={14} strokeWidth={3} />
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsConfirming(true);
                        }}
                        className={`p-2 rounded-xl transition-all
                            ${isActive
                                ? 'text-accent-300 dark:text-accent-700 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
                                : 'text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'}`}
                        aria-label={t('settings.dangerZone.title')}
                    >
                        <Trash2 size={16} />
                    </button>
                )}
            </div>
        </div>
    );
});
HistoryCard.displayName = 'HistoryCard';

/** Paste/text input area */
const PasteInput = React.memo(({ onCancel, onSubmit, isProcessing }: {
    onCancel: () => void;
    onSubmit: (content: string) => void;
    isProcessing: boolean;
}) => {
    const { t } = useTranslation();
    const [pastedContent, setPastedContent] = useState('');

    return (
        <div className="w-full max-w-lg md:max-w-xl animate-in fade-in slide-in-from-bottom-2 duration-300">
            <textarea
                autoFocus
                value={pastedContent}
                onChange={(e) => setPastedContent(e.target.value)}
                placeholder={t('app.pastePlaceholder')}
                className="w-full h-[35vh] min-h-[180px] max-h-[450px] p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm text-slate-700 dark:text-slate-300 resize-none focus-visible:ring-2 focus-visible:ring-accent-focus outline-none font-mono shadow-inner custom-scrollbar"
            />
            <div className="flex gap-2 mt-4">
                <button onClick={onCancel} className="px-5 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                    {t('common.cancel')}
                </button>
                <button
                    onClick={() => pastedContent.trim() && onSubmit(pastedContent)}
                    disabled={isProcessing || !pastedContent.trim()}
                    className="flex-1 px-5 py-2.5 bg-accent-action hover:bg-accent-action-hover disabled:opacity-50 text-accent-on-action rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors transition-transform shadow-lg shadow-accent-500/20 active:scale-[0.98]"
                >
                    {isProcessing ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <>{t('common.save')} <ArrowRight size={16} /></>
                    )}
                </button>
            </div>
        </div>
    );
});
PasteInput.displayName = 'PasteInput';

// ============================================
// Main Component
// ============================================

const WelcomeView: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const isForceUpload = location.state?.forceUpload === true;

    const data = useScheduleStore((s) => s.data);
    const isInitialized = useScheduleStore((s) => s.isInitialized);
    const error = useScheduleStore((s) => s.error);
    const isProcessing = useScheduleStore((s) => s.isProcessing);
    const historyList = useScheduleStore((s) => s.historyList);
    const prepareOrApplyUpload = useScheduleStore((s) => s.prepareOrApplyUpload);
    const loadHistoryItem = useScheduleStore((s) => s.loadHistoryItem);
    const deleteHistoryItem = useScheduleStore((s) => s.deleteHistoryItem);
    const setExamData = useExamStore((s) => s.setExamData);
    const darkMode = useUIStore((s) => s.darkMode);
    const toggleDarkMode = useUIStore((s) => s.toggleDarkMode);

    const [isDragging, setIsDragging] = useState(false);
    const [showPaste, setShowPaste] = useState(false);
    const [isReadingClipboard, setIsReadingClipboard] = useState(false);
    const [isConsumingShare, setIsConsumingShare] = useState(false);
    const [isConsumingHash, setIsConsumingHash] = useState(false);
    const [settledBookmarkletKey, setSettledBookmarkletKey] = useState<string | null>(null);
    const [pendingBookmarklet, setPendingBookmarklet] = useState<{
        content: string;
        sourceOrigin: string;
    } | null>(null);

    const importTrigger = useMemo(() => getMobileImportTrigger(location.search), [location.search]);
    const isAwaitingBookmarklet =
        importTrigger === 'bookmarklet' && settledBookmarkletKey !== location.key && !pendingBookmarklet;

    // Single-consumption guards so updating store `data` (null -> loaded) never re-triggers the same URL payload
    const consumedHashKeyRef = React.useRef<string | null>(null);
    const consumedShareKeyRef = React.useRef<string | null>(null);

    // Redirect if data exists AND we are not forcing an upload or handling an inbound mobile share/shortcut
    React.useEffect(() => {
        if (data && !isForceUpload && !importTrigger) navigate('/today', { replace: true });
    }, [data, isForceUpload, importTrigger, navigate]);

    const processContent = useCallback(async (content: string) => {
        await loadLanguage(i18n.language);

        if (isBookmarkletCodeText(content)) {
            const msg = t(
                'mobileImport.errors.clipboardIsBookmarklet',
                'Bảng nhớ tạm đang chứa mã Bookmarklet, chưa phải dữ liệu lịch UMS. Hãy lưu mã này vào Dấu trang trình duyệt rồi chạy trên trang lịch giảng UMS trước.'
            );
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'info');
            return 'error' as const;
        }

        const MAX_CONTENT_BYTES = 2 * 1024 * 1024;
        if (
            content.length > MAX_CONTENT_BYTES ||
            (typeof TextEncoder !== 'undefined' && new TextEncoder().encode(content).length > MAX_CONTENT_BYTES)
        ) {
            const msg = t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.');
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'error');
            return 'error' as const;
        }

        // Try parsing as Exam Schedule first (lazy-loaded on demand)
        try {
            const { parseExamText } = await import('@/core/exam/exam.parser');
            const exams = parseExamText(content);
            if (exams && exams.length > 0) {
                setExamData('', exams);
                useUIStore.getState().setToast(
                    t('exam.toastSuccess', { count: exams.length, defaultValue: `Đã nhận diện ${exams.length} buổi coi thi.` }),
                    'success'
                );
                navigate('/exam', { replace: true });
                return 'applied' as const;
            }
        } catch {
            // Ignore error and fallthrough to HTML schedule parse
        }

        const hadExistingData = Boolean(useScheduleStore.getState().data);
        const outcome = await prepareOrApplyUpload(content, t, i18n.language, () => {
            navigate('/today', { replace: true });
        });
        if (outcome === 'no_changes' && importTrigger !== null && hadExistingData) {
            navigate('/today', { replace: true });
        }
        return outcome;
    }, [prepareOrApplyUpload, t, i18n.language, navigate, setExamData, importTrigger]);

    // Auto-consume zero-opener gzip URL-fragment Bookmarklet payload on /#/?import=hash&p=...
    React.useEffect(() => {
        if (importTrigger !== 'hash' || !isInitialized) return;
        const consumptionKey = `${location.key}|${location.search}`;
        if (consumedHashKeyRef.current === consumptionKey) return;
        consumedHashKeyRef.current = consumptionKey;

        let cancelled = false;
        let completed = false;

        const run = async () => {
            setIsConsumingHash(true);
            const existingData = useScheduleStore.getState().data;
            const hadExistingData = Boolean(existingData);
            try {
                const params = new URLSearchParams(location.search);
                const encoded = params.get('p') || '';
                const decoded = await decodeHashSchedulePayload(encoded);
                if (cancelled) return;

                if (!decoded.ok) {
                    completed = true;
                    const msg =
                        decoded.reason === 'too_large'
                            ? t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.')
                            : t(
                                  'mobileImport.errors.hashInvalid',
                                  'Dữ liệu từ Bookmarklet không hợp lệ hoặc đã bị cắt bớt. Hãy chạy lại Bookmarklet trên trang lịch UMS (hoặc dùng nút "Dán mã HTML từ Clipboard").'
                              );
                    useScheduleStore.getState().setError(msg);
                    useUIStore.getState().setToast(msg, 'error');
                    navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
                    return;
                }

                // If user already has an active schedule for a DIFFERENT teacher/semester, require explicit 1-tap confirmation
                if (existingData) {
                    try {
                        const preview = parseScheduleHTML(decoded.content);
                        if (!isSameTeacherAndSemester(existingData.metadata, preview.metadata)) {
                            completed = true;
                            setPendingBookmarklet({
                                content: decoded.content,
                                sourceOrigin: `${preview.metadata.teacher} · ${formatSemester(preview.metadata.semester)} (${preview.metadata.academicYear})`,
                            });
                            navigate('/', { replace: true, state: { forceUpload: true } });
                            return;
                        }
                    } catch {
                        // Let processContent report the structured parse error cleanly
                    }
                }

                completed = true;
                const outcome = await processContent(decoded.content);
                if (cancelled) return;
                if (outcome === 'pending_diff' || outcome === 'error') {
                    // Scrub the large hash payload from URL immediately while keeping Diff modal / error visible
                    navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
                }
            } finally {
                if (!cancelled) setIsConsumingHash(false);
            }
        };

        void run();
        return () => {
            cancelled = true;
            if (!completed && consumedHashKeyRef.current === consumptionKey) {
                consumedHashKeyRef.current = null;
            }
        };
    }, [importTrigger, isInitialized, location.key, location.search, processContent, t, navigate]);

    // Auto-consume Android PWA Web Share Target payload on /#/?shareTarget=1
    React.useEffect(() => {
        if (importTrigger !== 'share-target' || !isInitialized) return;
        const consumptionKey = `${location.key}|${location.search}`;
        if (consumedShareKeyRef.current === consumptionKey) return;
        consumedShareKeyRef.current = consumptionKey;

        let cancelled = false;
        let completed = false;

        const run = async () => {
            setIsConsumingShare(true);
            const hadExistingData = Boolean(useScheduleStore.getState().data);
            try {
                const res = await consumeSharedPayload();
                if (cancelled) return;
                completed = true;

                if (res.ok) {
                    const outcome = await processContent(res.content);
                    if (!cancelled && (outcome === 'pending_diff' || outcome === 'error')) {
                        navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
                    }
                    return;
                }

                const msg =
                    res.reason === 'too_large'
                        ? t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.')
                        : res.reason === 'expired'
                          ? t('mobileImport.errors.shareExpired', 'Dữ liệu chia sẻ đã hết hạn. Vui lòng chia sẻ lại từ tệp lịch HTML.')
                          : t('mobileImport.errors.shareEmpty', 'Không nhận được nội dung lịch hợp lệ từ mục chia sẻ. Hãy chia sẻ tệp .html hoặc dùng nút Dán mã HTML từ Clipboard.');

                useScheduleStore.getState().setError(msg);
                useUIStore.getState().setToast(msg, 'error');
                navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
            } finally {
                if (!cancelled) setIsConsumingShare(false);
            }
        };

        void run();
        return () => {
            cancelled = true;
            if (!completed && consumedShareKeyRef.current === consumptionKey) {
                consumedShareKeyRef.current = null;
            }
        };
    }, [importTrigger, isInitialized, location.key, location.search, processContent, t, navigate]);

    // Receive direct UMS DOM HTML via secure postMessage handshake on /#/?import=bookmarklet
    React.useEffect(() => {
        if (importTrigger !== 'bookmarklet' || !isInitialized) return;
        let cancelled = false;
        const navKey = location.key;

        const cleanup = startBookmarkletHandshake((res) => {
            if (cancelled) return;
            setSettledBookmarkletKey(navKey);
            const hadExistingData = Boolean(useScheduleStore.getState().data);

            if (res.ok) {
                if (res.trustedOrigin || !hadExistingData) {
                    void processContent(res.content).then((outcome) => {
                        if (!cancelled && (outcome === 'pending_diff' || outcome === 'error')) {
                            navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
                        }
                    });
                } else {
                    setPendingBookmarklet({
                        content: res.content,
                        sourceOrigin: res.sourceOrigin,
                    });
                    navigate('/', { replace: true, state: { forceUpload: true } });
                }
                return;
            }

            const msg =
                res.reason === 'too_large'
                    ? t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.')
                    : res.reason === 'timeout'
                      ? t(
                            'mobileImport.errors.bookmarkletTimeout',
                            'Không nhận được phản hồi từ trang UMS. Hãy mở lại trang lịch giảng UMS và bấm Bookmarklet TdyTime.'
                        )
                      : t(
                            'mobileImport.errors.bookmarkletNoOpener',
                            "PWA độc lập không nhận được kết nối trực tiếp từ Bookmarklet cũ. Hãy bấm 'Sao chép Bookmarklet 1 chạm' để cập nhật mã Bookmarklet mới (hỗ trợ Android PWA tự động), hoặc bấm 'Dán mã HTML từ Clipboard'."
                        );

            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'info');
            navigate('/', { replace: true, state: { forceUpload: hadExistingData } });
        });

        return () => {
            cancelled = true;
            cleanup();
        };
    }, [importTrigger, isInitialized, location.key, processContent, t, navigate]);

    // Consume PWA File Handlers (`window.launchQueue`) when opening .html/.json directly
    React.useEffect(() => {
        registerFileLaunchConsumer(
            async (content) => {
                await processContent(content);
            },
            (reason) => {
                const msg =
                    reason === 'too_large'
                        ? t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.')
                        : t('error.noData');
                useScheduleStore.getState().setError(msg);
                useUIStore.getState().setToast(msg, 'error');
            }
        );
    }, [processContent, t]);

    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';

        if (file.size > 2 * 1024 * 1024) {
            const msg = t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.');
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'error');
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => {
            const msg = t('error.noData');
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'error');
        };
        reader.onload = (event) => {
            const content = typeof event.target?.result === 'string' ? event.target.result : '';
            void processContent(content);
        };
        reader.readAsText(file);
    }, [processContent, t]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            const msg = t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.');
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'error');
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => {
            const msg = t('error.noData');
            useScheduleStore.getState().setError(msg);
            useUIStore.getState().setToast(msg, 'error');
        };
        reader.onload = (event) => {
            const content = typeof event.target?.result === 'string' ? event.target.result : '';
            void processContent(content);
        };
        reader.readAsText(file);
    }, [processContent, t]);

    const handleClipboardPasteClick = useCallback(async () => {
        if (isProcessing || isReadingClipboard) return;

        // Synchronous fallback when Clipboard API is unavailable (non-HTTPS, older WebViews, or test environments)
        if (
            typeof navigator === 'undefined' ||
            !navigator.clipboard ||
            typeof navigator.clipboard.readText !== 'function'
        ) {
            setShowPaste(true);
            return;
        }

        useScheduleStore.getState().setError(null);
        setIsReadingClipboard(true);
        try {
            const result = await readClipboardScheduleText();
            if (result.ok) {
                await processContent(result.content);
                return;
            }

            if (result.reason === 'too_large') {
                const msg = t('upload.errors.fileTooLarge', 'File quá lớn. Vui lòng chọn file dưới 2MB.');
                useScheduleStore.getState().setError(msg);
                useUIStore.getState().setToast(msg, 'error');
                return;
            }

            if (result.reason === 'empty') {
                const msg = t(
                    'mobileImport.errors.clipboardEmpty',
                    'Bảng nhớ tạm đang trống. Hãy sao chép mã lịch UMS rồi thử lại hoặc dán trực tiếp vào ô bên dưới.'
                );
                useUIStore.getState().setToast(msg, 'info');
                setShowPaste(true);
                return;
            }

            const msg = t(
                'mobileImport.errors.clipboardDenied',
                'Trình duyệt chưa cấp quyền đọc Clipboard tự động. Bạn hãy dán trực tiếp vào ô nhập bên dưới.'
            );
            useUIStore.getState().setToast(msg, 'info');
            setShowPaste(true);
        } finally {
            setIsReadingClipboard(false);
        }
    }, [isProcessing, isReadingClipboard, processContent, t]);

    const handleHistoryLoad = useCallback(async (item: HistoryItem) => {
        await loadLanguage(i18n.language);
        loadHistoryItem(item, t);
        navigate('/today', { replace: true });
    }, [loadHistoryItem, t, navigate, i18n.language]);

    const toggleLanguage = useCallback(() => {
        const newLang = i18n.language === 'vi' ? 'en' : 'vi';
        changeLanguage(newLang);
    }, [i18n]);

    // Sort history by saved date descending
    const sortedHistory = useMemo(() =>
        [...historyList].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()),
        [historyList]
    );

    return (
        <main className="min-h-dvh bg-white dark:bg-slate-950 flex transition-colors duration-200">
            {/* Pixel-perfect Header Bar matching AppLayout */}
            <header className="fixed top-0 left-0 right-0 z-40 h-12 md:h-14 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 transition-colors shadow-sm">
                <div className="flex items-center justify-between h-full px-3 md:px-6">
                    {/* Left: Back button or App Name */}
                    <div className="flex items-center gap-2">
                        {data && (isForceUpload || importTrigger !== null) ? (
                            <button
                                onClick={() => navigate('/today', { replace: true })}
                                className="flex items-center gap-2 px-3 h-8 md:h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-sm transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={18} /> <span className="hidden sm:inline">{t('common.back')}</span>
                            </button>
                        ) : (
                            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                TdyTime
                            </div>
                        )}
                    </div>

                    {/* Right: Actions — Globe → ThemePicker → DarkMode */}
                    <div className="flex items-center gap-1">
                        <button
                            onClick={toggleLanguage}
                            className="w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-xl cursor-pointer hover:bg-accent-50 dark:hover:bg-accent-950/40 text-slate-500 dark:text-slate-400 transition-colors"
                            aria-label={t('common.switchLanguage')}
                            title={i18n.language === 'vi' ? 'English' : 'Tiếng Việt'}
                        >
                            <Globe size={18} />
                        </button>
                        <ThemePicker />
                        <button
                            onClick={toggleDarkMode}
                            className="w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-xl cursor-pointer hover:bg-accent-50 dark:hover:bg-accent-950/40 text-slate-500 dark:text-slate-400 transition-colors"
                            aria-label={darkMode ? t('common.lightMode', 'Sáng') : t('common.darkMode', 'Tối')}
                            title={darkMode ? t('common.lightMode', 'Chế độ sáng') : t('common.darkMode', 'Chế độ tối')}
                        >
                            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                    </div>
                </div>
            </header>

            <div className="flex-1 flex flex-col items-center justify-start p-3 md:p-8 max-w-xl mx-auto w-full pt-[60px] md:pt-[88px]">
                {/* Title Section - pt-1 to match Settings and other views */}
                <div className="pt-1 pb-4 flex flex-col items-center text-center mb-6">
                    <svg
                        role="img"
                        aria-label="App Logo"
                        width="64"
                        height="64"
                        viewBox="84 84 344 344"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-16 h-16 mb-4 drop-shadow-sm"
                    >
                        <rect x="96" y="108" width="320" height="308" rx="48" fill="#fff" stroke="#0358d5" strokeWidth="24" />
                        <path d="M96 168h320M190 96v25m132-25v25" stroke="#0358d5" strokeWidth="24" strokeLinecap="round" />
                        <path d="M203 246h106m-53 0v100" stroke="#0358d5" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="294" y="326" width="40" height="40" rx="10" fill="#ba1a1a" />
                    </svg>

                    <h1 className="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-baseline gap-1.5">
                        TdyTime 
                        <span className="text-slate-500 dark:text-slate-400 font-num text-[10px] font-medium select-none">
                            v{APP_VERSION}
                        </span>
                    </h1>
                    <p className="text-xs text-accent-600 dark:text-accent-400 mt-0.5 font-medium tracking-wide">
                        {t('app.tagline')}
                    </p>
                </div>

                {/* Share Target / Bookmarklet / Hash consuming banner */}
                {(isConsumingShare || isConsumingHash || isAwaitingBookmarklet) && (
                    <div
                        role="status"
                        className="w-full mb-4 p-3.5 bg-accent-50 dark:bg-accent-950/30 border border-accent-200 dark:border-accent-800 text-accent-700 dark:text-accent-300 rounded-2xl text-xs font-bold text-center"
                    >
                        {isConsumingHash
                            ? t('mobileImport.consumingHash', 'Đang giải mã và nạp lịch giảng từ Bookmarklet...')
                            : isAwaitingBookmarklet
                              ? t('mobileImport.awaitingBookmarklet', 'Đang nhận trực tiếp lịch giảng từ trang UMS...')
                              : t('mobileImport.consumingShare', 'Đang nhận lịch giảng từ mục chia sẻ...')}
                    </div>
                )}

                {/* Explicit 1-tap confirmation when bookmarklet arrives from a non-default origin over existing data */}
                {pendingBookmarklet && (
                    <div
                        role="region"
                        aria-label={t('mobileImport.confirmOriginTitle', 'Xác nhận cập nhật lịch giảng')}
                        className="w-full mb-4 p-4 bg-white dark:bg-slate-900 border border-accent-400 dark:border-accent-500 rounded-2xl shadow-sm space-y-3"
                    >
                        <div className="space-y-1">
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                {t('mobileImport.confirmOriginTitle', 'Xác nhận cập nhật lịch giảng')}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {t('mobileImport.confirmOriginDesc', {
                                    origin: pendingBookmarklet.sourceOrigin,
                                    defaultValue: `Đã nhận dữ liệu trang web từ ${pendingBookmarklet.sourceOrigin}. Bạn có muốn nạp và cập nhật lịch hiện tại không?`,
                                })}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setPendingBookmarklet(null);
                                    navigate('/', { replace: true, state: { forceUpload: Boolean(data) } });
                                }}
                                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const payload = pendingBookmarklet.content;
                                    setPendingBookmarklet(null);
                                    void processContent(payload);
                                }}
                                className="flex-1 min-h-[44px] px-4 rounded-xl bg-accent-action hover:bg-accent-action-hover text-accent-on-action text-xs font-bold transition-colors cursor-pointer"
                            >
                                {t('mobileImport.confirmOriginAction', 'Xác nhận cập nhật lịch')}
                            </button>
                        </div>
                    </div>
                )}

                {/* Promoted 1-tap Clipboard card when launched from iOS Shortcut deep-link */}
                {importTrigger === 'clipboard' && !showPaste && (
                    <MobileQuickImportCard
                        onImportContent={processContent}
                        onRequestManualPaste={() => setShowPaste(true)}
                        isProcessing={isProcessing || isConsumingShare || isConsumingHash || isAwaitingBookmarklet}
                        highlightClipboard={true}
                        className="mb-4"
                    />
                )}

                {/* Error */}
                {error && (
                    <div className="w-full mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                {/* Upload Zone or Paste Input */}
                {showPaste ? (
                    <PasteInput
                        onCancel={() => setShowPaste(false)}
                        onSubmit={processContent}
                        isProcessing={isProcessing}
                    />
                ) : (
                    <label
                        htmlFor="file-input"
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`w-full border-2 border-dashed rounded-2xl p-8 md:p-12 text-center transition-all duration-300 cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-focus has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-slate-900 ${isDragging
                            ? 'border-accent-600 bg-accent-100/50 dark:bg-accent-900/20 shadow-lg shadow-accent-500/10'
                            : 'border-accent-400 dark:border-accent-500/50 bg-accent-50/10 dark:bg-accent-900/5 hover:border-accent-600 dark:hover:border-accent-400 hover:bg-accent-50/30 dark:hover:bg-accent-900/10 hover:shadow-md'
                            }`}
                    >
                        <Upload size={40} className="mx-auto text-accent-600 mb-4 transition-transform group-hover:scale-110" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {t('app.uploadTitle')}
                        </p>
                        <p className="hidden md:block text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {t('app.uploadDesc')}
                        </p>
                        <input
                            id="file-input"
                            type="file"
                            accept=".html,.json"
                            onChange={handleFileChange}
                            className="sr-only"
                        />
                    </label>
                )}

                {/* Unified Paste HTML from Clipboard CTA (hidden when highlighted at top via ?import=clipboard) */}
                {!showPaste && importTrigger !== 'clipboard' && (
                    <button
                        type="button"
                        onClick={() => void handleClipboardPasteClick()}
                        disabled={isProcessing || isReadingClipboard}
                        className="mt-3 min-h-[44px] px-4 py-2 rounded-xl text-xs text-accent-600 dark:text-accent-400 hover:text-accent-700 dark:hover:text-accent-300 hover:bg-accent-50/70 dark:hover:bg-accent-950/30 disabled:opacity-50 flex items-center gap-1.5 font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                    >
                        {isReadingClipboard ? (
                            <RefreshCw size={14} className="animate-spin" />
                        ) : (
                            <ClipboardPaste size={14} />
                        )}
                        <span>
                            {isReadingClipboard
                                ? t('mobileImport.readingClipboard', 'Đang đọc lịch từ Clipboard...')
                                : t('app.pasteTitle', 'Dán mã HTML từ Clipboard')}
                        </span>
                    </button>
                )}

                {/* Mobile Quick Import (Bookmarklet & Apple Shortcuts — clipboard button unified above) */}
                {importTrigger !== 'clipboard' && !showPaste && (
                    <MobileQuickImportCard
                        onImportContent={processContent}
                        onRequestManualPaste={() => setShowPaste(true)}
                        isProcessing={isProcessing || isConsumingShare || isConsumingHash || isAwaitingBookmarklet}
                        hideClipboardButton={true}
                        className="mt-5"
                    />
                )}

                {/* History */}
                {historyList.length > 0 && !showPaste && (
                    <div className="w-full mt-8">
                        <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-3 px-1">
                            <History size={14} /> {t('app.recentHistory')}
                        </h2>
                        <div className="space-y-2.5">
                            {sortedHistory.map((item) => {
                                const isActive = data?.metadata?.teacher === item.data.metadata.teacher &&
                                    data?.metadata?.semester === item.data.metadata.semester;
                                return (
                                    <HistoryCard
                                        key={item.id}
                                        item={item}
                                        isActive={isActive}
                                        onLoad={handleHistoryLoad}
                                        onDelete={deleteHistoryItem}
                                    />
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div className="pt-8 pb-4 text-center text-slate-500 dark:text-slate-400 text-[10px]">
                    {t('common.copyright')}
                </div>
            </div>
        </main>
    );
};

export default WelcomeView;
