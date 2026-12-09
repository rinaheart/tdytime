/**
 * Backup Service — TdyTime
 * Handles Full User Data Backup & Compensating-Rollback Restore.
 *
 * Backs up & restores:
 * - Active timetable: localStorage['last_schedule_data']
 * - Timetable history: IndexedDB TdyTimeDB (timetable_history_v1)
 * - Exam supervision data: localStorage['tdytime_exam_v1'] / useExamStore
 * - Legacy session notes: localStorage['tdy_session_notes']
 * - Custom abbreviations: localStorage['global_abbreviations']
 * - User preferences: color-theme (dark/light), accent-theme, language
 */

import {
    APP_VERSION,
    BACKUP_CONFIG,
    STORAGE_KEYS,
    isValidEndingSoonThreshold,
    type EndingSoonThreshold,
} from '@/core/config/constants';
import { createLogger } from '@/core/utils/logger';
import { historyService, type HistoryItem } from '@/core/schedule/history.service';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useExamStore } from '@/core/stores/exam.store';
import { useUIStore } from '@/core/stores/ui.store';
import { isValidTheme, THEME_MIGRATION } from '@/core/themes/theme.registry';
import i18n, { changeLanguage } from '@/i18n/config';
import type { ScheduleData } from '@/core/schedule/schedule.types';
import type { ExamData } from '@/core/exam/exam.types';

const log = createLogger('Backup');

export const BACKUP_FORMAT = BACKUP_CONFIG.format;
export const BACKUP_FORMAT_VERSION = BACKUP_CONFIG.formatVersion;
export const LAST_BACKUP_STORAGE_KEY = STORAGE_KEYS.lastBackupDate;
export const MAX_BACKUP_SIZE_BYTES = 10 * 1024 * 1024;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface BackupPreferences {
    theme?: string | null;
    accentTheme?: string | null;
    language?: string | null;
    fontSize?: string | null;
    endingSoonThreshold?: EndingSoonThreshold | null;
}

export interface BackupDataPayload {
    activeSchedule: ScheduleData | null;
    history: HistoryItem[];
    notes?: Record<string, string>;
    abbreviations: Record<string, string>;
    examData?: ExamData | null;
    preferences: BackupPreferences;
}

export interface BackupFile {
    format: typeof BACKUP_FORMAT | 'legacy-schedule';
    formatVersion: number;
    appVersion: string;
    exportedAt: string;
    data: BackupDataPayload;
}

export interface BackupSummary {
    hasActiveSchedule: boolean;
    scheduleTeacher?: string;
    scheduleSemester?: string;
    scheduleYear?: string;
    historyCount: number;
    notesCount: number;
    abbreviationsCount: number;
    examCount?: number;
    exportedAt: string;
}

export interface ValidationResult {
    isValid: boolean;
    errorKey?: string;
    errorMessage?: string;
    summary?: BackupSummary;
    backup?: BackupFile;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasForbiddenKey(obj: Record<string, unknown>): boolean {
    return Object.keys(obj).some((key) => FORBIDDEN_KEYS.has(key));
}

function isValidStringRecord(value: unknown): value is Record<string, string> {
    if (!isPlainObject(value) || hasForbiddenKey(value)) return false;
    return Object.values(value).every((v) => typeof v === 'string');
}

function isValidScheduleData(value: unknown): value is ScheduleData {
    if (!isPlainObject(value) || hasForbiddenKey(value)) return false;
    if (!isPlainObject(value.metadata) || hasForbiddenKey(value.metadata)) return false;
    if (!Array.isArray(value.weeks) || value.weeks.length === 0) return false;

    for (const week of value.weeks) {
        if (!isPlainObject(week) || hasForbiddenKey(week)) return false;
        if (typeof week.dateRange !== 'string' || week.dateRange.trim().length === 0) return false;
        if (!isPlainObject(week.days) || hasForbiddenKey(week.days)) return false;
    }

    if (value.abbreviations !== undefined && !isValidStringRecord(value.abbreviations)) {
        return false;
    }

    return true;
}

function isValidExamData(value: unknown): value is ExamData {
    if (!isPlainObject(value) || hasForbiddenKey(value)) return false;
    if (typeof value.teacherName !== 'string') return false;
    if (!Array.isArray(value.sessions)) return false;
    if (typeof value.updatedAt !== 'number' || Number.isNaN(value.updatedAt)) return false;

    for (const session of value.sessions) {
        if (!isPlainObject(session) || hasForbiddenKey(session)) return false;
        if (
            typeof session.id !== 'string' ||
            typeof session.courseCode !== 'string' ||
            typeof session.courseName !== 'string' ||
            typeof session.dateStr !== 'string' ||
            typeof session.timeStr !== 'string' ||
            typeof session.duration !== 'number' ||
            typeof session.startTime !== 'number' ||
            typeof session.endTime !== 'number'
        ) {
            return false;
        }
    }

    return true;
}

function isValidHistoryArray(value: unknown): value is HistoryItem[] {
    if (!Array.isArray(value)) return false;
    for (const item of value) {
        if (!isPlainObject(item) || hasForbiddenKey(item)) return false;
        if (item.id !== undefined && typeof item.id !== 'string') return false;
        if (item.savedAt !== undefined && (typeof item.savedAt !== 'number' || Number.isNaN(item.savedAt))) {
            return false;
        }
        if (!isValidScheduleData(item.data)) return false;
    }
    return true;
}

function isValidPreferences(value: unknown): value is BackupPreferences {
    if (!isPlainObject(value) || hasForbiddenKey(value)) return false;

    if (value.theme !== undefined && value.theme !== null) {
        if (value.theme !== 'dark' && value.theme !== 'light') return false;
    }

    if (value.accentTheme !== undefined && value.accentTheme !== null) {
        if (typeof value.accentTheme !== 'string') return false;
        if (
            value.accentTheme.length > 0 &&
            !isValidTheme(value.accentTheme) &&
            !(value.accentTheme in THEME_MIGRATION)
        ) {
            return false;
        }
    }

    if (value.language !== undefined && value.language !== null) {
        if (value.language !== 'vi' && value.language !== 'en') return false;
    }

    if (value.fontSize !== undefined && value.fontSize !== null && typeof value.fontSize !== 'string') {
        return false;
    }

    if (value.endingSoonThreshold !== undefined && value.endingSoonThreshold !== null) {
        if (!isValidEndingSoonThreshold(value.endingSoonThreshold)) {
            return false;
        }
    }

    return true;
}

function readPersistedExamData(): ExamData | null {
    const storeExam = useExamStore.getState().data;
    if (storeExam) return storeExam;

    try {
        const raw = localStorage.getItem(STORAGE_KEYS.examStorage);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { state?: { data?: ExamData | null } };
        const candidate = parsed?.state?.data ?? null;
        return candidate && isValidExamData(candidate) ? candidate : null;
    } catch {
        return null;
    }
}

export class BackupService {
    /**
     * Trigger native browser download without external dependencies.
     * Distinguishes download initiation failure from success; does NOT claim
     * the user completed saving the file to disk.
     */
    public triggerDownload(blob: Blob, filename: string): boolean {
        if (
            typeof window === 'undefined' ||
            typeof document === 'undefined' ||
            typeof URL === 'undefined' ||
            typeof URL.createObjectURL !== 'function'
        ) {
            throw new Error('backup.errors.downloadFailed');
        }

        let url: string | null = null;
        let anchor: HTMLAnchorElement | null = null;
        let initiated = false;

        try {
            url = URL.createObjectURL(blob);
            anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = filename;
            anchor.style.display = 'none';
            document.body.appendChild(anchor);
            anchor.click();
            initiated = true;
            return true;
        } catch (err) {
            log.error('Failed to initiate backup file download', err);
            if (url && typeof URL.revokeObjectURL === 'function') {
                try {
                    URL.revokeObjectURL(url);
                } catch {
                    // Ignore cleanup failure
                }
                url = null;
            }
            throw new Error('backup.errors.downloadFailed');
        } finally {
            if (anchor && anchor.parentNode) {
                anchor.parentNode.removeChild(anchor);
            }
            if (initiated && url && typeof URL.revokeObjectURL === 'function') {
                const urlToRevoke = url;
                setTimeout(() => {
                    try {
                        URL.revokeObjectURL(urlToRevoke);
                    } catch {
                        // Ignore cleanup failure
                    }
                }, 1000);
            }
        }
    }

    /** Generate default backup filename with current date: tdytime-backup-YYYY-MM-DD.json */
    public generateFilename(): string {
        const d = new Date();
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `tdytime-backup-${yyyy}-${mm}-${dd}.json`;
    }

    /** Retrieve the timestamp of the last export */
    public getLastBackupDate(): string | null {
        if (typeof window === 'undefined' || !window.localStorage) return null;
        return window.localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    }

    /** Generate and initiate download of full user data backup */
    public async exportFullBackup(): Promise<{ file: BackupFile; filename: string; summary: BackupSummary }> {
        // 1. Collect Active Schedule
        let activeSchedule: ScheduleData | null = null;
        try {
            const rawSchedule = localStorage.getItem(STORAGE_KEYS.activeSchedule);
            if (rawSchedule) {
                activeSchedule = JSON.parse(rawSchedule) as ScheduleData;
            }
        } catch (e) {
            log.warn('Failed to parse active schedule from localStorage', e);
        }

        // 2. Collect History strictly from IndexedDB (never silently export empty on IDB error)
        let history: HistoryItem[] = [];
        try {
            history = await historyService.getAllStrict();
        } catch (e) {
            log.error('Failed to read history from IndexedDB', e);
            throw new Error('backup.errors.historyReadFailed');
        }

        // 3. Preserve any legacy notes in localStorage for backward compatibility
        let notes: Record<string, string> = {};
        try {
            const rawNotes = localStorage.getItem(STORAGE_KEYS.legacySessionNotes);
            if (rawNotes) {
                const parsedNotes = JSON.parse(rawNotes) as { state?: { notes?: Record<string, string> } };
                notes = parsedNotes?.state?.notes || {};
            }
        } catch {
            // Ignore invalid legacy notes
        }

        // 4. Collect Global Abbreviations
        let abbreviations: Record<string, string> = {};
        try {
            const rawAbbr = localStorage.getItem(STORAGE_KEYS.abbreviations);
            if (rawAbbr) abbreviations = JSON.parse(rawAbbr) as Record<string, string>;
        } catch (e) {
            log.warn('Failed to parse abbreviations from localStorage', e);
        }

        // 5. Collect Exam Supervision Data
        const examData = readPersistedExamData();

        // 6. Collect Canonical User Preferences
        const rawColorTheme = localStorage.getItem(STORAGE_KEYS.colorTheme);
        const rawAccentTheme = localStorage.getItem(STORAGE_KEYS.accentTheme);
        const rawLanguage = localStorage.getItem(STORAGE_KEYS.language);
        const rawEndingSoonThreshold = localStorage.getItem(STORAGE_KEYS.endingSoonThreshold);
        const parsedEndingSoonThreshold =
            rawEndingSoonThreshold !== null && rawEndingSoonThreshold.trim() !== ''
                ? Number(rawEndingSoonThreshold.trim())
                : null;
        const endingSoonThreshold: EndingSoonThreshold = isValidEndingSoonThreshold(parsedEndingSoonThreshold)
            ? parsedEndingSoonThreshold
            : useUIStore.getState().endingSoonThreshold;
        const preferences: BackupPreferences = {
            theme: rawColorTheme === 'dark' || rawColorTheme === 'light' ? rawColorTheme : null,
            accentTheme: rawAccentTheme || null,
            language: rawLanguage === 'vi' || rawLanguage === 'en' ? rawLanguage : null,
            fontSize: localStorage.getItem(STORAGE_KEYS.legacyFontSize),
            endingSoonThreshold,
        };

        const exportedAt = new Date().toISOString();

        const backupFile: BackupFile = {
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            appVersion: APP_VERSION,
            exportedAt,
            data: {
                activeSchedule,
                history,
                notes,
                abbreviations,
                examData,
                preferences,
            },
        };

        const summary: BackupSummary = {
            hasActiveSchedule: !!activeSchedule,
            scheduleTeacher: activeSchedule?.metadata?.teacher,
            scheduleSemester: activeSchedule?.metadata?.semester,
            scheduleYear: activeSchedule?.metadata?.academicYear,
            historyCount: history.length,
            notesCount: Object.keys(notes).length,
            abbreviationsCount: Object.keys(abbreviations).length,
            examCount: examData?.sessions?.length ?? 0,
            exportedAt,
        };

        // Step A: Serialize and create Blob BEFORE touching lastBackupDate
        const filename = this.generateFilename();
        let jsonBlob: Blob;
        try {
            jsonBlob = new Blob([JSON.stringify(backupFile, null, 2)], {
                type: 'application/json;charset=utf-8;',
            });
        } catch (e) {
            log.error('Failed to create backup Blob', e);
            throw new Error('backup.errors.blobCreationFailed');
        }

        // Step B: Initiate browser download BEFORE recording lastBackupDate
        const downloadStarted = this.triggerDownload(jsonBlob, filename);
        if (downloadStarted === false) {
            throw new Error('backup.errors.downloadFailed');
        }

        // Step C: Record last backup timestamp only after Blob & download initiation succeeded
        try {
            localStorage.setItem(LAST_BACKUP_STORAGE_KEY, exportedAt);
        } catch {
            // Ignore storage quota failure for metadata timestamp
        }

        return { file: backupFile, filename, summary };
    }

    /** Validate uploaded backup file content and deep structural schema */
    public validateBackupContent(content: string): ValidationResult {
        if (!content || typeof content !== 'string' || content.trim().length === 0) {
            return { isValid: false, errorKey: 'backup.errors.emptyFile', errorMessage: 'File sao lưu trống' };
        }

        if (content.length > MAX_BACKUP_SIZE_BYTES) {
            return {
                isValid: false,
                errorKey: 'backup.errors.fileTooLarge',
                errorMessage: 'File sao lưu quá lớn (>10MB)',
            };
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(content);
        } catch {
            return { isValid: false, errorKey: 'backup.errors.invalidJson', errorMessage: 'Định dạng JSON không hợp lệ' };
        }

        if (!isPlainObject(parsed) || hasForbiddenKey(parsed)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.invalidStructure',
                errorMessage: 'Cấu trúc dữ liệu không hợp lệ',
            };
        }

        // Backward-compatibility: Check if user uploaded a raw ScheduleData JSON file
        if (parsed.weeks !== undefined && parsed.metadata !== undefined && parsed.format === undefined) {
            if (!isValidScheduleData(parsed)) {
                return {
                    isValid: false,
                    errorKey: 'backup.errors.invalidScheduleSchema',
                    errorMessage: 'Dữ liệu lịch giảng không hợp lệ',
                };
            }
            const rawSchedule = parsed as unknown as ScheduleData;
            const syntheticBackup: BackupFile = {
                format: 'legacy-schedule',
                formatVersion: 1,
                appVersion: 'legacy',
                exportedAt: new Date().toISOString(),
                data: {
                    activeSchedule: rawSchedule,
                    history: [],
                    notes: {},
                    abbreviations: rawSchedule.abbreviations || {},
                    preferences: {},
                },
            };

            return {
                isValid: true,
                backup: syntheticBackup,
                summary: {
                    hasActiveSchedule: true,
                    scheduleTeacher: rawSchedule.metadata?.teacher,
                    scheduleSemester: rawSchedule.metadata?.semester,
                    scheduleYear: rawSchedule.metadata?.academicYear,
                    historyCount: 0,
                    notesCount: 0,
                    abbreviationsCount: Object.keys(rawSchedule.abbreviations || {}).length,
                    examCount: 0,
                    exportedAt: syntheticBackup.exportedAt,
                },
            };
        }

        // Validate Standard TdyTime Backup
        if (parsed.format !== BACKUP_FORMAT) {
            return {
                isValid: false,
                errorKey: 'backup.errors.unsupportedFormat',
                errorMessage: `Định dạng tệp không được hỗ trợ (cần '${BACKUP_FORMAT}')`,
            };
        }

        const formatVersion = Number(parsed.formatVersion);
        if (Number.isNaN(formatVersion) || formatVersion > BACKUP_FORMAT_VERSION || formatVersion < 1) {
            return {
                isValid: false,
                errorKey: 'backup.errors.unsupportedVersion',
                errorMessage: `Phiên bản định dạng sao lưu (${String(parsed.formatVersion)}) không được hỗ trợ`,
            };
        }

        if (!isPlainObject(parsed.data) || hasForbiddenKey(parsed.data)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.missingDataPayload',
                errorMessage: 'Thiếu trường data payload',
            };
        }

        const dataPayload = parsed.data;

        // Deep schema validation for all payload fields
        if (dataPayload.activeSchedule !== undefined && dataPayload.activeSchedule !== null) {
            if (!isValidScheduleData(dataPayload.activeSchedule)) {
                return {
                    isValid: false,
                    errorKey: 'backup.errors.invalidScheduleSchema',
                    errorMessage: 'Dữ liệu lịch giảng không hợp lệ',
                };
            }
        }

        if (dataPayload.history !== undefined && !isValidHistoryArray(dataPayload.history)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.invalidHistorySchema',
                errorMessage: 'Dữ liệu lịch sử không hợp lệ',
            };
        }

        if (dataPayload.notes !== undefined && !isValidStringRecord(dataPayload.notes)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.invalidNotesSchema',
                errorMessage: 'Dữ liệu ghi chú không hợp lệ',
            };
        }

        if (dataPayload.abbreviations !== undefined && !isValidStringRecord(dataPayload.abbreviations)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.invalidAbbreviationsSchema',
                errorMessage: 'Dữ liệu viết tắt không hợp lệ',
            };
        }

        if (dataPayload.examData !== undefined && dataPayload.examData !== null) {
            if (!isValidExamData(dataPayload.examData)) {
                return {
                    isValid: false,
                    errorKey: 'backup.errors.invalidExamSchema',
                    errorMessage: 'Dữ liệu lịch coi thi không hợp lệ',
                };
            }
        }

        if (dataPayload.preferences !== undefined && !isValidPreferences(dataPayload.preferences)) {
            return {
                isValid: false,
                errorKey: 'backup.errors.invalidPreferencesSchema',
                errorMessage: 'Dữ liệu tùy chỉnh giao diện không hợp lệ',
            };
        }

        const backup = parsed as unknown as BackupFile;
        const activeSchedule = backup.data.activeSchedule ?? null;

        const summary: BackupSummary = {
            hasActiveSchedule: !!activeSchedule,
            scheduleTeacher: activeSchedule?.metadata?.teacher,
            scheduleSemester: activeSchedule?.metadata?.semester,
            scheduleYear: activeSchedule?.metadata?.academicYear,
            historyCount: Array.isArray(backup.data.history) ? backup.data.history.length : 0,
            notesCount: backup.data.notes ? Object.keys(backup.data.notes).length : 0,
            abbreviationsCount: backup.data.abbreviations ? Object.keys(backup.data.abbreviations).length : 0,
            examCount: backup.data.examData?.sessions?.length ?? 0,
            exportedAt: backup.exportedAt || new Date().toISOString(),
        };

        return {
            isValid: true,
            backup,
            summary,
        };
    }

    /** Restore all user data with compensating rollback on error */
    public async restoreFromBackup(
        backup: BackupFile,
    ): Promise<{ success: boolean; summary: BackupSummary; error?: string }> {
        const emptySummary: BackupSummary = {
            hasActiveSchedule: false,
            historyCount: 0,
            notesCount: 0,
            abbreviationsCount: 0,
            examCount: 0,
            exportedAt: '',
        };

        // Step 1: Snapshot current state strictly BEFORE mutating anything
        let currentHistory: HistoryItem[];
        try {
            currentHistory = await historyService.getAllStrict();
        } catch (err: unknown) {
            log.error('Failed to snapshot current history before restore', err);
            const msg = err instanceof Error ? err.message : 'backup.errors.historyReadFailed';
            return { success: false, summary: emptySummary, error: msg };
        }

        const rollbackSnapshot = {
            activeScheduleRaw: localStorage.getItem(STORAGE_KEYS.activeSchedule),
            notesRaw: localStorage.getItem(STORAGE_KEYS.legacySessionNotes),
            abbrRaw: localStorage.getItem(STORAGE_KEYS.abbreviations),
            examRaw: localStorage.getItem(STORAGE_KEYS.examStorage),
            examData: useExamStore.getState().data,
            historyItems: [...currentHistory],
            colorThemeRaw: localStorage.getItem(STORAGE_KEYS.colorTheme),
            accentThemeRaw: localStorage.getItem(STORAGE_KEYS.accentTheme),
            languageRaw: localStorage.getItem(STORAGE_KEYS.language),
            currentLanguage: i18n.language,
            fontSizeRaw: localStorage.getItem(STORAGE_KEYS.legacyFontSize),
            endingSoonThresholdRaw: localStorage.getItem(STORAGE_KEYS.endingSoonThreshold),
        };

        try {
            // 1. Restore Abbreviations
            const abbreviations = backup.data.abbreviations || {};
            localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify(abbreviations));

            // 2. Restore legacy Notes in localStorage
            const notes = backup.data.notes || {};
            localStorage.setItem(
                STORAGE_KEYS.legacySessionNotes,
                JSON.stringify({
                    state: { notes },
                    version: 0,
                }),
            );

            // 3. Restore History in IndexedDB in a single transaction, preserving id, savedAt & order
            const historyToRestore = Array.isArray(backup.data.history) ? backup.data.history : [];
            await historyService.replaceAllStrict(historyToRestore);

            // 4. Restore Exam Supervision Data (when present in full backup)
            if (backup.format !== 'legacy-schedule' && 'examData' in backup.data) {
                const examData = backup.data.examData ?? null;
                useExamStore.getState().restoreExamData(examData);
            }

            // 5. Restore Active Schedule & Reload in ScheduleStore
            const activeSchedule = backup.data.activeSchedule ?? null;
            if (activeSchedule) {
                localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(activeSchedule));
                await useScheduleStore.getState().initFromStorage();
            } else {
                localStorage.removeItem(STORAGE_KEYS.activeSchedule);
                const restoredHistory = await historyService.getAllStrict();
                useScheduleStore.setState({
                    data: null,
                    metrics: null,
                    sessionsIndex: [],
                    semesterBounds: null,
                    maxWeekIdx: -1,
                    abbreviations,
                    overrides: {},
                    historyList: restoredHistory,
                    isInitialized: true,
                });
            }

            // 6. Restore Persistent Preferences (localStorage + Zustand UIStore + DOM + i18n)
            if (backup.data.preferences) {
                const { theme, accentTheme, language, fontSize, endingSoonThreshold } = backup.data.preferences;
                if (theme === 'dark' || theme === 'light') {
                    useUIStore.getState().setDarkMode(theme === 'dark');
                }
                if (accentTheme) {
                    const resolvedAccent = isValidTheme(accentTheme)
                        ? accentTheme
                        : THEME_MIGRATION[accentTheme];
                    if (resolvedAccent) {
                        useUIStore.getState().setAccentTheme(resolvedAccent);
                    }
                }
                if (language === 'vi' || language === 'en') {
                    await changeLanguage(language);
                }
                if (fontSize) {
                    localStorage.setItem(STORAGE_KEYS.legacyFontSize, fontSize);
                }
                if (isValidEndingSoonThreshold(endingSoonThreshold)) {
                    useUIStore.getState().setEndingSoonThreshold(endingSoonThreshold);
                }
            }

            const summary: BackupSummary = {
                hasActiveSchedule: !!activeSchedule,
                scheduleTeacher: activeSchedule?.metadata?.teacher,
                scheduleSemester: activeSchedule?.metadata?.semester,
                scheduleYear: activeSchedule?.metadata?.academicYear,
                historyCount: historyToRestore.length,
                notesCount: Object.keys(notes).length,
                abbreviationsCount: Object.keys(abbreviations).length,
                examCount: backup.data.examData?.sessions?.length ?? 0,
                exportedAt: backup.exportedAt,
            };

            return { success: true, summary };
        } catch (err: unknown) {
            log.error('Failed to restore backup, performing compensating rollback', err);

            // Compensating Rollback: restore every mutated store & key back to snapshot
            try {
                if (rollbackSnapshot.activeScheduleRaw !== null) {
                    localStorage.setItem(STORAGE_KEYS.activeSchedule, rollbackSnapshot.activeScheduleRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.activeSchedule);
                }

                if (rollbackSnapshot.notesRaw !== null) {
                    localStorage.setItem(STORAGE_KEYS.legacySessionNotes, rollbackSnapshot.notesRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.legacySessionNotes);
                }

                if (rollbackSnapshot.abbrRaw !== null) {
                    localStorage.setItem(STORAGE_KEYS.abbreviations, rollbackSnapshot.abbrRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.abbreviations);
                }

                // Rollback Exam store & localStorage
                useExamStore.getState().restoreExamData(rollbackSnapshot.examData);
                if (rollbackSnapshot.examRaw !== null) {
                    localStorage.setItem(STORAGE_KEYS.examStorage, rollbackSnapshot.examRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.examStorage);
                }

                // Rollback Preferences (UIStore + DOM + i18n)
                useUIStore.getState().restoreDarkMode(rollbackSnapshot.colorThemeRaw);
                useUIStore.getState().restoreAccentTheme(rollbackSnapshot.accentThemeRaw);
                useUIStore.getState().restoreEndingSoonThreshold(rollbackSnapshot.endingSoonThresholdRaw);

                if (rollbackSnapshot.languageRaw === 'vi' || rollbackSnapshot.languageRaw === 'en') {
                    await changeLanguage(rollbackSnapshot.languageRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.language);
                    if (rollbackSnapshot.currentLanguage && rollbackSnapshot.currentLanguage !== i18n.language) {
                        await i18n.changeLanguage(rollbackSnapshot.currentLanguage);
                    }
                }

                if (rollbackSnapshot.fontSizeRaw !== null) {
                    localStorage.setItem(STORAGE_KEYS.legacyFontSize, rollbackSnapshot.fontSizeRaw);
                } else {
                    localStorage.removeItem(STORAGE_KEYS.legacyFontSize);
                }

                // Rollback IndexedDB history without mutating snapshot array
                try {
                    await historyService.replaceAllStrict(rollbackSnapshot.historyItems);
                } catch (historyRollbackErr) {
                    log.error('History rollback failed (IndexedDB may still be unavailable)', historyRollbackErr);
                }

                // Re-sync ScheduleStore with rolled-back storage
                if (rollbackSnapshot.activeScheduleRaw !== null) {
                    await useScheduleStore.getState().initFromStorage();
                } else {
                    let restoredAbbr: Record<string, string> = {};
                    if (rollbackSnapshot.abbrRaw) {
                        try {
                            restoredAbbr = JSON.parse(rollbackSnapshot.abbrRaw) as Record<string, string>;
                        } catch {
                            restoredAbbr = {};
                        }
                    }
                    useScheduleStore.setState({
                        data: null,
                        metrics: null,
                        sessionsIndex: [],
                        semesterBounds: null,
                        maxWeekIdx: -1,
                        abbreviations: restoredAbbr,
                        overrides: {},
                        historyList: rollbackSnapshot.historyItems,
                        isInitialized: true,
                    });
                }
            } catch (rollbackErr) {
                log.error('Fatal: Compensating rollback failed', rollbackErr);
            }

            const msg = err instanceof Error ? err.message : 'Unknown restore error';
            return {
                success: false,
                summary: emptySummary,
                error: msg,
            };
        }
    }
}

export const backupService = new BackupService();
