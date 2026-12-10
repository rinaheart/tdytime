import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    backupService,
    BACKUP_FORMAT,
    BACKUP_FORMAT_VERSION,
    LAST_BACKUP_STORAGE_KEY,
    MAX_BACKUP_SIZE_BYTES,
    type BackupFile,
} from './backup.service';
import { closeDB } from '@/core/utils/idb';
import { historyService, type HistoryItem } from '@/core/schedule/history.service';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useExamStore } from '@/core/stores/exam.store';
import { useUIStore } from '@/core/stores/ui.store';
import { STORAGE_KEYS } from '@/core/config/constants';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';
import type { ExamData } from '@/core/exam/exam.types';
import i18n from '@/i18n/config';

type TxOutcome = 'complete' | 'error' | 'abort';

interface FakeIDBControl {
    storage: Map<string, unknown>;
    nextPutOutcome: TxOutcome;
    nextGetOutcome: TxOutcome;
    nextError: Error;
}

function installFakeIndexedDB(): FakeIDBControl {
    const control: FakeIDBControl = {
        storage: new Map<string, unknown>(),
        nextPutOutcome: 'complete',
        nextGetOutcome: 'complete',
        nextError: new Error('Simulated IndexedDB transaction failure'),
    };

    const fakeIndexedDB = {
        open: vi.fn(() => {
            const openReq: Record<string, unknown> = {
                result: null,
                error: null,
                onupgradeneeded: null,
                onsuccess: null,
                onerror: null,
                onblocked: null,
            };

            const db = {
                objectStoreNames: { contains: () => true },
                createObjectStore: vi.fn(),
                close: vi.fn(),
                onversionchange: null,
                onclose: null,
                transaction: vi.fn((_storeName: string, mode: string) => {
                    const tx: Record<string, unknown> = {
                        error: null,
                        oncomplete: null,
                        onerror: null,
                        onabort: null,
                    };

                    const settleTx = (outcome: TxOutcome, err?: Error) => {
                        queueMicrotask(() => {
                            if (outcome === 'complete') {
                                (tx.oncomplete as (() => void) | null)?.();
                            } else if (outcome === 'error') {
                                tx.error = err ?? control.nextError;
                                (tx.onerror as (() => void) | null)?.();
                            } else {
                                tx.error = err ?? control.nextError;
                                (tx.onabort as (() => void) | null)?.();
                            }
                        });
                    };

                    tx.objectStore = () => ({
                        get: (key: string) => {
                            const req: Record<string, unknown> = {
                                result: undefined,
                                error: null,
                                onsuccess: null,
                                onerror: null,
                            };
                            const outcome = control.nextGetOutcome;
                            control.nextGetOutcome = 'complete';
                            queueMicrotask(() => {
                                if (outcome === 'error') {
                                    req.error = control.nextError;
                                    (req.onerror as (() => void) | null)?.();
                                    settleTx('error');
                                    return;
                                }
                                req.result = control.storage.get(key);
                                (req.onsuccess as (() => void) | null)?.();
                                settleTx(outcome);
                            });
                            return req;
                        },
                        put: (val: unknown, key: string) => {
                            const req: Record<string, unknown> = {
                                result: key,
                                error: null,
                                onsuccess: null,
                                onerror: null,
                            };
                            const outcome = mode === 'readwrite' ? control.nextPutOutcome : 'complete';
                            control.nextPutOutcome = 'complete';
                            queueMicrotask(() => {
                                if (outcome === 'complete') {
                                    control.storage.set(key, structuredClone(val));
                                    (req.onsuccess as (() => void) | null)?.();
                                    settleTx('complete');
                                } else if (outcome === 'abort') {
                                    (req.onsuccess as (() => void) | null)?.();
                                    settleTx('abort');
                                } else {
                                    req.error = control.nextError;
                                    (req.onerror as (() => void) | null)?.();
                                    settleTx('error');
                                }
                            });
                            return req;
                        },
                        delete: (key: string) => {
                            const req: Record<string, unknown> = {
                                result: undefined,
                                error: null,
                                onsuccess: null,
                                onerror: null,
                            };
                            queueMicrotask(() => {
                                control.storage.delete(key);
                                (req.onsuccess as (() => void) | null)?.();
                                settleTx('complete');
                            });
                            return req;
                        },
                    });

                    return tx;
                }),
            };

            openReq.result = db;
            queueMicrotask(() => {
                (openReq.onsuccess as (() => void) | null)?.();
            });
            return openReq;
        }),
    };

    Object.defineProperty(globalThis, 'indexedDB', {
        value: fakeIndexedDB,
        writable: true,
        configurable: true,
    });
    return control;
}

const makeSchedule = (teacher: string, semester = '1', year = '2025-2026'): ScheduleData => ({
    metadata: {
        teacher,
        semester,
        academicYear: year,
        extractedDate: '2026-01-10T08:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '12/01/2026 - 18/01/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            id: 'CS101-Mon-1-3',
                            courseCode: 'CS101',
                            courseName: 'Nhập môn Lập trình',
                            className: '25CNTT01',
                            group: '01',
                            room: 'A101',
                            timeSlot: '1-3',
                            periodCount: 3,
                            teacher,
                            type: CourseType.LT,
                            dayOfWeek: 'Monday',
                            sessionTime: 'morning',
                            dateStr: '12/01/2026',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    allCourses: [],
    abbreviations: { 'Nhập môn Lập trình': 'NMLT' },
    overrides: { CS101: CourseType.LT },
});

const sampleExamData: ExamData = {
    teacherName: 'TS. Trần Thị B',
    updatedAt: 1760000123456,
    sessions: [
        {
            id: 'MED101_15/06/2026',
            courseCode: 'MED101',
            courseName: 'Giải phẫu học',
            room: 'B204',
            format: 'Trắc nghiệm',
            dateStr: '15/06/2026',
            timeStr: '07:30',
            duration: 90,
            role: 'Cán bộ 1',
            startTime: 1781483400000,
            endTime: 1781488800000,
        },
    ],
};

describe('BackupService — P0.3 Data Integrity, Schema Validation & Compensating Rollback', () => {
    let idbControl: FakeIDBControl;
    const originalIndexedDB = globalThis.indexedDB;

    beforeEach(() => {
        closeDB();
        idbControl = installFakeIndexedDB();
        localStorage.clear();
        sessionStorage.clear();
        document.documentElement.classList.remove('dark');
        document.documentElement.removeAttribute('data-accent');

        useScheduleStore.setState({
            data: null,
            metrics: null,
            sessionsIndex: [],
            abbreviations: {},
            overrides: {},
            historyList: [],
            isInitialized: false,
            error: null,
        });
        useExamStore.setState({ data: null, isInitialized: false });
        useUIStore.setState({ darkMode: false });
        vi.restoreAllMocks();
    });

    afterEach(() => {
        closeDB();
        Object.defineProperty(globalThis, 'indexedDB', {
            value: originalIndexedDB,
            writable: true,
            configurable: true,
        });
    });

    it('exports full backup including examData, canonical preferences, and history with exact metadata, and sets lastBackupDate only after download succeeds', async () => {
        const order: string[] = [];
        vi.spyOn(backupService, 'triggerDownload').mockImplementation(() => {
            order.push(`download:lastBackup=${String(localStorage.getItem(LAST_BACKUP_STORAGE_KEY))}`);
            return true;
        });

        const active = makeSchedule('PGS.TS. Lê Văn C');
        const historyItem: HistoryItem = {
            id: 'exact-hist-id-001',
            teacher: 'PGS.TS. Lê Văn C',
            semester: '1',
            academicYear: '2025-2026',
            savedAt: 1750000000123,
            preview: '1 - 2025-2026',
            data: active,
        };
        await historyService.replaceAllStrict([historyItem]);
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(active));
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify({ 'Giải phẫu học': 'GPH' }));
        localStorage.setItem(STORAGE_KEYS.colorTheme, 'dark');
        localStorage.setItem(STORAGE_KEYS.legacyAccentTheme, 'themeViolet');
        localStorage.setItem(STORAGE_KEYS.language, 'en');
        useExamStore.getState().restoreExamData(sampleExamData);

        const result = await backupService.exportFullBackup();

        // lastBackupDate must NOT be set before triggerDownload ran
        expect(order).toEqual(['download:lastBackup=null']);
        expect(localStorage.getItem(LAST_BACKUP_STORAGE_KEY)).toBe(result.summary.exportedAt);

        expect(result.file.data.examData).toEqual(sampleExamData);
        expect(result.file.data.history).toEqual([historyItem]);
        expect(result.file.data.preferences).toMatchObject({
            theme: 'dark',
            language: 'en',
        });
        expect(result.file.data.preferences.accentTheme).toBeUndefined();
        expect(result.summary.examCount).toBe(1);
    });

    it('rejects export when IndexedDB history read fails (never silently exports empty history) and does not write lastBackupDate', async () => {
        const downloadSpy = vi.spyOn(backupService, 'triggerDownload').mockReturnValue(true);
        idbControl.nextGetOutcome = 'error';
        idbControl.nextError = new Error('IDB Disk Failure');

        await expect(backupService.exportFullBackup()).rejects.toThrow('backup.errors.historyReadFailed');
        expect(downloadSpy).not.toHaveBeenCalled();
        expect(localStorage.getItem(LAST_BACKUP_STORAGE_KEY)).toBeNull();
    });

    it('rejects export and leaves lastBackupDate unchanged when triggerDownload fails', async () => {
        localStorage.setItem(LAST_BACKUP_STORAGE_KEY, '2026-01-01T00:00:00.000Z');
        vi.spyOn(backupService, 'triggerDownload').mockImplementation(() => {
            throw new Error('backup.errors.downloadFailed');
        });

        await expect(backupService.exportFullBackup()).rejects.toThrow('backup.errors.downloadFailed');
        expect(localStorage.getItem(LAST_BACKUP_STORAGE_KEY)).toBe('2026-01-01T00:00:00.000Z');
    });

    it('rejects export and leaves lastBackupDate unchanged when Blob creation fails', async () => {
        const originalBlob = globalThis.Blob;
        class FailingBlob {
            constructor() {
                throw new Error('Out of memory');
            }
        }
        vi.stubGlobal('Blob', FailingBlob);

        try {
            await expect(backupService.exportFullBackup()).rejects.toThrow('backup.errors.blobCreationFailed');
            expect(localStorage.getItem(LAST_BACKUP_STORAGE_KEY)).toBeNull();
        } finally {
            vi.stubGlobal('Blob', originalBlob);
        }
    });

    it('enforces deep structural schema validation and blocks prototype pollution & oversized payloads', () => {
        expect(backupService.validateBackupContent('x'.repeat(MAX_BACKUP_SIZE_BYTES + 1)).errorKey).toBe(
            'backup.errors.fileTooLarge'
        );

        // Prototype pollution in abbreviations
        const protoPayload = `{"format":"${BACKUP_FORMAT}","formatVersion":${BACKUP_FORMAT_VERSION},"data":{"activeSchedule":null,"history":[],"abbreviations":{"__proto__":"polluted"},"preferences":{}}}`;
        expect(backupService.validateBackupContent(protoPayload).errorKey).toBe(
            'backup.errors.invalidAbbreviationsSchema'
        );

        // Invalid activeSchedule (empty weeks)
        const emptyWeeks = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            data: {
                activeSchedule: { metadata: { teacher: 'X' }, weeks: [] },
                history: [],
                abbreviations: {},
                preferences: {},
            },
        });
        expect(backupService.validateBackupContent(emptyWeeks).errorKey).toBe('backup.errors.invalidScheduleSchema');

        // Invalid examData
        const badExam = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            data: {
                activeSchedule: null,
                history: [],
                abbreviations: {},
                examData: { teacherName: 'X', sessions: [{ bad: true }], updatedAt: 123 },
                preferences: {},
            },
        });
        expect(backupService.validateBackupContent(badExam).errorKey).toBe('backup.errors.invalidExamSchema');

        // Legacy string accentTheme in old backups is accepted safely for backward compatibility
        const legacyPrefs = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            data: {
                activeSchedule: null,
                history: [],
                abbreviations: {},
                preferences: { theme: 'dark', accentTheme: 'themeViolet', language: 'vi' },
            },
        });
        expect(backupService.validateBackupContent(legacyPrefs).isValid).toBe(true);

        // Invalid preferences (non-string accentTheme or unsupported language)
        const badPrefs = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            data: {
                activeSchedule: null,
                history: [],
                abbreviations: {},
                preferences: { theme: 'dark', accentTheme: 123, language: 'vi' },
            },
        });
        expect(backupService.validateBackupContent(badPrefs).errorKey).toBe('backup.errors.invalidPreferencesSchema');

        const badLang = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            data: {
                activeSchedule: null,
                history: [],
                abbreviations: {},
                preferences: { language: 'fr' },
            },
        });
        expect(backupService.validateBackupContent(badLang).errorKey).toBe('backup.errors.invalidPreferencesSchema');
    });

    it('restores full BackupFile schema and syncs UIStore, ExamStore, ScheduleStore, DOM, and i18n with exact history metadata', async () => {
        const restoredSchedule = makeSchedule('GS.TS. Phạm Minh D', '2', '2025-2026');
        const backup: BackupFile = {
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            appVersion: '2026.11.24',
            exportedAt: '2026-11-24T10:00:00.000Z',
            data: {
                activeSchedule: restoredSchedule,
                history: [
                    {
                        id: 'preserved-id-42',
                        teacher: 'GS.TS. Phạm Minh D',
                        semester: '2',
                        academicYear: '2025-2026',
                        savedAt: 1740000999888,
                        preview: '2 - 2025-2026',
                        data: restoredSchedule,
                    },
                ],
                notes: { S1: 'Ghi chú quan trọng' },
                abbreviations: { 'Nhập môn Lập trình': 'NMLT' },
                examData: sampleExamData,
                preferences: {
                    theme: 'dark',
                    accentTheme: 'themeGreen',
                    language: 'en',
                },
            },
        };

        const res = await backupService.restoreFromBackup(backup);
        expect(res.success).toBe(true);

        // History preserves original id & savedAt
        const history = await historyService.getAllStrict();
        expect(history).toHaveLength(1);
        expect(history[0].id).toBe('preserved-id-42');
        expect(history[0].savedAt).toBe(1740000999888);

        // ExamData preserves original updatedAt
        expect(useExamStore.getState().data).toEqual(sampleExamData);

        // Preferences synced to localStorage, UIStore, DOM, and i18n; legacy accentTheme ignored safely
        expect(localStorage.getItem(STORAGE_KEYS.colorTheme)).toBe('dark');
        expect(useUIStore.getState().darkMode).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);

        expect(localStorage.getItem(STORAGE_KEYS.legacyAccentTheme)).toBeNull();
        expect(document.documentElement.getAttribute('data-accent')).toBeNull();

        expect(localStorage.getItem(STORAGE_KEYS.language)).toBe('en');
        expect(i18n.language).toBe('en');
    });

    it('performs full compensating rollback when a real IndexedDB write aborts mid-restore (restoring schedule, removing absent abbr, preserving original examData, history metadata & preferences)', async () => {
        const originalSchedule = makeSchedule('GV Gốc', '1', '2024-2025');
        const originalHistory: HistoryItem[] = [
            {
                id: 'orig-hist-1',
                teacher: 'GV Gốc',
                semester: '1',
                academicYear: '2024-2025',
                savedAt: 1700000000001,
                preview: '1 - 2024-2025',
                data: originalSchedule,
            },
        ];

        // Seed original state (deliberately leave abbreviations absent to verify removeItem rollback!)
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(originalSchedule));
        localStorage.setItem(STORAGE_KEYS.colorTheme, 'light');
        localStorage.setItem(STORAGE_KEYS.language, 'vi');
        useUIStore.getState().setDarkMode(false);
        useExamStore.getState().restoreExamData(sampleExamData);
        await historyService.replaceAllStrict(originalHistory);

        // Inject REAL IndexedDB abort on the restore's history write
        idbControl.nextPutOutcome = 'abort';
        idbControl.nextError = new Error('QuotaExceededError: IDB transaction aborted');

        const incomingBackup: BackupFile = {
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            appVersion: '2026.11.24',
            exportedAt: '2026-11-24T12:00:00.000Z',
            data: {
                activeSchedule: makeSchedule('GV Mới Bị Lỗi'),
                history: [
                    {
                        id: 'incoming-hist',
                        teacher: 'GV Mới Bị Lỗi',
                        semester: '2',
                        academicYear: '2026-2027',
                        savedAt: 1790000000000,
                        preview: '2 - 2026-2027',
                        data: makeSchedule('GV Mới Bị Lỗi'),
                    },
                ],
                abbreviations: { 'Should Rollback': 'SRB' },
                examData: null,
                preferences: {
                    theme: 'dark',
                    accentTheme: 'themeRed',
                    language: 'en',
                },
            },
        };

        const result = await backupService.restoreFromBackup(incomingBackup);
        expect(result.success).toBe(false);
        expect(result.error).toContain('QuotaExceededError');

        // Verify ALL original state was restored cleanly
        expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.activeSchedule)!).metadata.teacher).toBe('GV Gốc');
        expect(localStorage.getItem(STORAGE_KEYS.abbreviations)).toBeNull();
        expect(useExamStore.getState().data).toEqual(sampleExamData);
        expect(localStorage.getItem(STORAGE_KEYS.colorTheme)).toBe('light');
        expect(useUIStore.getState().darkMode).toBe(false);
        expect(localStorage.getItem(STORAGE_KEYS.legacyAccentTheme)).toBeNull();

        const afterHistory = await historyService.getAllStrict();
        expect(afterHistory).toEqual(originalHistory);
    });
});
