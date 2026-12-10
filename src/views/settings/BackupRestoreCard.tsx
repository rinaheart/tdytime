/**
 * BackupRestoreCard — Complete JSON Backup & Restore UI
 * Exports and restores all TdyTime local data (teaching schedule, history,
 * abbreviations, course types, exam schedule, and UI preferences) with a
 * pre-restore summary preview and confirmation modal.
 */

import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Upload, HardDrive, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Card } from '@/ui/primitives/Card';
import { Button } from '@/ui/primitives/Button';
import {
    backupService,
    MAX_BACKUP_SIZE_BYTES,
    type BackupFile,
    type BackupSummary,
} from '@/core/backup/backup.service';

export interface BackupRestoreCardProps {
    onSuccess?: (message: string) => void;
    onError?: (message: string) => void;
}

export const BackupRestoreCard: React.FC<BackupRestoreCardProps> = ({ onSuccess, onError }) => {
    const { t, i18n } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [isExporting, setIsExporting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [lastBackupDate, setLastBackupDate] = useState<string | null>(() =>
        backupService.getLastBackupDate()
    );
    const [pendingRestore, setPendingRestore] = useState<{
        backup: BackupFile;
        summary: BackupSummary;
        fileName: string;
    } | null>(null);

    const resolveErrorText = (keyOrMessage?: string, fallbackKey = 'settings.backup.invalidFile'): string => {
        if (keyOrMessage && i18n.exists(keyOrMessage)) {
            return t(keyOrMessage);
        }
        if (keyOrMessage && keyOrMessage.trim().length > 0) {
            return keyOrMessage;
        }
        return t(fallbackKey);
    };

    const handleExport = async () => {
        if (isExporting) return;
        setIsExporting(true);
        try {
            const res = await backupService.exportFullBackup();
            setLastBackupDate(res.summary.exportedAt);
            onSuccess?.(t('settings.backup.exportSuccess'));
        } catch (err) {
            const rawMsg = err instanceof Error ? err.message : undefined;
            onError?.(resolveErrorText(rawMsg, 'backup.errors.downloadFailed'));
        } finally {
            setIsExporting(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        if (file.size > MAX_BACKUP_SIZE_BYTES) {
            onError?.(t('settings.backup.fileTooLarge'));
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => {
            onError?.(t('settings.backup.fileReadError'));
        };
        reader.onload = (event) => {
            const rawText = typeof event.target?.result === 'string' ? event.target.result : '';
            const validation = backupService.validateBackupContent(rawText);
            if (!validation.isValid || !validation.backup || !validation.summary) {
                onError?.(resolveErrorText(validation.errorKey || validation.errorMessage));
                return;
            }
            setPendingRestore({
                backup: validation.backup,
                summary: validation.summary,
                fileName: file.name,
            });
        };
        reader.readAsText(file);
    };

    const handleConfirmRestore = async () => {
        if (!pendingRestore || isRestoring) return;
        setIsRestoring(true);
        try {
            const result = await backupService.restoreFromBackup(pendingRestore.backup);
            setPendingRestore(null);
            if (!result.success) {
                const errDetail = resolveErrorText(result.error, 'settings.backup.invalidFile');
                onError?.(t('settings.backup.restoreError', { error: errDetail }));
                return;
            }
            onSuccess?.(t('settings.backup.restoreSuccess'));
        } catch (err) {
            setPendingRestore(null);
            const rawMsg = err instanceof Error ? err.message : 'Unknown error';
            onError?.(t('settings.backup.restoreError', { error: resolveErrorText(rawMsg) }));
        } finally {
            setIsRestoring(false);
        }
    };

    return (
        <>
            <Card className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0">
                            <HardDrive size={20} />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-bold text-text-primary">
                                {t('settings.backup.title')}
                            </h2>
                            <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                                {t('settings.backup.description')}
                            </p>
                        </div>
                    </div>

                    <p className="text-[11px] text-text-muted">
                        {lastBackupDate
                            ? t('settings.backup.lastBackup', {
                                  date: new Date(lastBackupDate).toLocaleString(),
                              })
                            : t('settings.backup.noBackupYet')}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={handleExport}
                        disabled={isExporting}
                        className="min-h-[42px] px-3.5 py-2 bg-brand-action hover:bg-brand-action-hover disabled:opacity-50 text-brand-on-action text-xs font-bold rounded-control transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <Download size={15} />
                        {t('settings.backup.exportBtn', 'Sao lưu dữ liệu (Tải file .json)')}
                    </button>

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isRestoring}
                        className="min-h-[42px] px-3.5 py-2 bg-surface-subtle hover:bg-border/40 text-text-primary text-xs font-bold rounded-control border border-border transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                        <Upload size={15} />
                        {t('settings.backup.restoreBtn', 'Khôi phục dữ liệu (Chọn file .json)')}
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleFileChange}
                        className="sr-only"
                        aria-label={t('settings.backup.restoreBtn', 'Khôi phục dữ liệu (Chọn file .json)')}
                    />
                </div>
            </Card>

            {/* Pre-Restore Preview & Confirmation Modal */}
            {pendingRestore && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="restore-backup-modal-title"
                    onClick={() => !isRestoring && setPendingRestore(null)}
                    className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-surface w-full max-w-md rounded-dialog shadow-modal border border-border overflow-hidden"
                    >
                        <div className="p-5 border-b border-border flex items-center justify-between bg-surface-subtle">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-control bg-warning-subtle flex items-center justify-center text-warning shrink-0">
                                    <AlertTriangle size={20} />
                                </div>
                                <div>
                                    <h3
                                        id="restore-backup-modal-title"
                                        className="font-bold text-text-primary text-sm leading-tight"
                                    >
                                        {t('settings.backup.confirmRestoreTitle')}
                                    </h3>
                                    <p className="text-[11px] text-text-secondary mt-0.5 truncate max-w-[240px]">
                                        {pendingRestore.fileName}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPendingRestore(null)}
                                disabled={isRestoring}
                                className="w-8 h-8 rounded-control flex items-center justify-center text-text-muted hover:bg-surface hover:text-text-primary transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            <p className="text-xs text-text-secondary leading-relaxed">
                                {t('settings.backup.confirmRestoreDesc')}
                            </p>

                            <div className="p-3.5 rounded-control bg-surface-subtle border border-border space-y-2 text-xs">
                                <div className="font-semibold text-text-primary">
                                    {t('settings.backup.summaryTitle')}
                                </div>
                                <div className="flex items-center gap-1.5 text-text-secondary">
                                    <CheckCircle2 size={14} className="text-success shrink-0" />
                                    <span className="truncate">
                                        {pendingRestore.summary.hasActiveSchedule
                                            ? t('settings.backup.activeSchedule', {
                                                  teacher: pendingRestore.summary.scheduleTeacher || '',
                                                  semester: pendingRestore.summary.scheduleSemester || '',
                                                  year: pendingRestore.summary.scheduleYear || '',
                                              })
                                            : t('settings.backup.noActiveSchedule')}
                                    </span>
                                </div>
                                <div className="text-text-secondary">
                                    {t('settings.backup.historyCount', {
                                        count: pendingRestore.summary.historyCount,
                                    })}
                                </div>
                                <div className="text-text-secondary">
                                    {t('settings.backup.abbreviationsCount', {
                                        count: pendingRestore.summary.abbreviationsCount,
                                    })}
                                </div>
                                {(pendingRestore.summary.examCount ?? 0) > 0 && (
                                    <div className="text-text-secondary">
                                        {t('settings.backup.examCount', {
                                            count: pendingRestore.summary.examCount,
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                                <Button
                                    variant="ghost"
                                    size="md"
                                    onClick={() => setPendingRestore(null)}
                                    disabled={isRestoring}
                                >
                                    {t('settings.backup.cancelBtn', 'Hủy bỏ')}
                                </Button>
                                <Button
                                    variant="primary"
                                    size="md"
                                    onClick={handleConfirmRestore}
                                    disabled={isRestoring}
                                    className="bg-amber-700 hover:bg-amber-800 text-white focus-visible:ring-amber-700"
                                >
                                    {t('settings.backup.confirmBtn', 'Xác nhận khôi phục')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default BackupRestoreCard;
