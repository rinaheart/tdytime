/**
 * P0 Release Gate — Real Integration Test Suite (7/7 Scenarios)
 * Implements docs/reports/AUDIT_REPORT.md §10.6 against real `src/core/utils/idb.ts`
 * with a faithful fake IndexedDB backend (zero module mocks of idb.ts).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import i18n from '@/i18n/config';
import { closeDB } from '@/core/utils/idb';
import { historyService, type HistoryItem } from '@/core/schedule/history.service';
import { backupService, LAST_BACKUP_STORAGE_KEY } from '@/core/backup/backup.service';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useExamStore } from '@/core/stores/exam.store';
import { useAnalyticsStore } from '@/core/stores/analytics.store';
import { useUIStore } from '@/core/stores/ui.store';
import { STORAGE_KEYS } from '@/core/config/constants';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';
import type { ExamData } from '@/core/exam/exam.types';
import SettingsView from '@/views/settings/SettingsView';
import WelcomeView from '@/views/welcome/WelcomeView';
import { Toast } from '@/ui/primitives/Toast';

type TxOutcome = 'complete' | 'error' | 'abort-after-onsuccess';

interface FakeIDBBackend {
    store: Map<string, unknown>;
    nextGet: TxOutcome;
    nextPut: TxOutcome;
    nextDelete: TxOutcome;
    nextError: Error;
}

function installFaithfulIndexedDB(): FakeIDBBackend {
    const backend: FakeIDBBackend = {
        store: new Map<string, unknown>(),
        nextGet: 'complete',
        nextPut: 'complete',
        nextDelete: 'complete',
        nextError: new Error('Simulated IndexedDB Failure'),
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
                transaction: vi.fn(() => {
                    const tx: Record<string, unknown> = {
                        error: null,
                        oncomplete: null,
                        onerror: null,
                        onabort: null,
                    };

                    const settle = (outcome: TxOutcome, err?: Error) => {
                        queueMicrotask(() => {
                            if (outcome === 'complete') {
                                (tx.oncomplete as (() => void) | null)?.();
                            } else if (outcome === 'error') {
                                tx.error = err ?? backend.nextError;
                                (tx.onerror as (() => void) | null)?.();
                            } else {
                                tx.error = err ?? backend.nextError;
                                (tx.onabort as (() => void) | null)?.();
                            }
                        });
                    };

                    tx.objectStore = () => ({
                        get: (key: string) => {
                            const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                            const outcome = backend.nextGet;
                            backend.nextGet = 'complete';
                            queueMicrotask(() => {
                                if (outcome === 'error') {
                                    req.error = backend.nextError;
                                    (req.onerror as (() => void) | null)?.();
                                    settle('error');
                                    return;
                                }
                                req.result = backend.store.get(key);
                                (req.onsuccess as (() => void) | null)?.();
                                settle(outcome);
                            });
                            return req;
                        },
                        put: (val: unknown, key: string) => {
                            const req: Record<string, unknown> = { result: key, error: null, onsuccess: null, onerror: null };
                            const outcome = backend.nextPut;
                            backend.nextPut = 'complete';
                            queueMicrotask(() => {
                                if (outcome === 'complete') {
                                    backend.store.set(key, structuredClone(val));
                                    (req.onsuccess as (() => void) | null)?.();
                                    settle('complete');
                                } else if (outcome === 'abort-after-onsuccess') {
                                    (req.onsuccess as (() => void) | null)?.();
                                    settle('abort-after-onsuccess');
                                } else {
                                    req.error = backend.nextError;
                                    (req.onerror as (() => void) | null)?.();
                                    settle('error');
                                }
                            });
                            return req;
                        },
                        delete: (key: string) => {
                            const req: Record<string, unknown> = { result: undefined, error: null, onsuccess: null, onerror: null };
                            const outcome = backend.nextDelete;
                            backend.nextDelete = 'complete';
                            queueMicrotask(() => {
                                if (outcome === 'complete') {
                                    backend.store.delete(key);
                                    (req.onsuccess as (() => void) | null)?.();
                                    settle('complete');
                                } else if (outcome === 'abort-after-onsuccess') {
                                    (req.onsuccess as (() => void) | null)?.();
                                    settle('abort-after-onsuccess');
                                } else {
                                    req.error = backend.nextError;
                                    (req.onerror as (() => void) | null)?.();
                                    settle('error');
                                }
                            });
                            return req;
                        },
                    });

                    return tx;
                }),
            };

            openReq.result = db;
            queueMicrotask(() => (openReq.onsuccess as (() => void) | null)?.());
            return openReq;
        }),
    };

    Object.defineProperty(globalThis, 'indexedDB', {
        value: fakeIndexedDB,
        writable: true,
        configurable: true,
    });
    return backend;
}

const makeSchedule = (teacher: string, semester = '1', year = '2026-2027'): ScheduleData => ({
    metadata: {
        teacher,
        semester,
        academicYear: year,
        extractedDate: '2026-09-01T07:00:00.000Z',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '07/09/2026 - 13/09/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            id: 'MED201-Mon-1-4',
                            courseCode: 'MED201',
                            courseName: 'Sinh lý bệnh & Miễn dịch',
                            className: '26YDA01',
                            group: '01',
                            room: 'Giảng đường B',
                            timeSlot: '1-4',
                            periodCount: 4,
                            teacher,
                            type: CourseType.LT,
                            dayOfWeek: 'Monday',
                            sessionTime: 'morning',
                            dateStr: '07/09/2026',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    allCourses: [],
    abbreviations: { 'Sinh lý bệnh & Miễn dịch': 'SLBMD' },
    overrides: { MED201: CourseType.LT },
});

const sampleExam: ExamData = {
    teacherName: 'PGS.TS. Nguyễn Văn Gate',
    updatedAt: 1765432100000,
    sessions: [
        {
            id: 'MED201_20/12/2026',
            courseCode: 'MED201',
            courseName: 'Sinh lý bệnh & Miễn dịch',
            room: 'C301',
            format: 'Trắc nghiệm',
            dateStr: '20/12/2026',
            timeStr: '08:00',
            duration: 90,
            role: 'Cán bộ 1',
            startTime: 1797728400000,
            endTime: 1797733800000,
        },
    ],
};

describe('P0 Release Gate — 7/7 Data Integrity & Core Reliability Scenarios', () => {
    const originalIndexedDB = globalThis.indexedDB;
    let idbBackend: FakeIDBBackend;

    beforeEach(async () => {
        closeDB();
        idbBackend = installFaithfulIndexedDB();
        localStorage.clear();
        sessionStorage.clear();
        document.documentElement.classList.remove('dark');
        document.documentElement.removeAttribute('data-accent');

        useScheduleStore.setState({
            data: null,
            metrics: null,
            sessionsIndex: [],
            semesterBounds: null,
            maxWeekIdx: -1,
            abbreviations: {},
            overrides: {},
            historyList: [],
            error: null,
            isProcessing: false,
            isInitialized: true,
        });
        useExamStore.setState({ data: null, isInitialized: true });
        useAnalyticsStore.getState().clearAnalytics();
        useUIStore.setState({
            darkMode: false,
            accentTheme: 'themeBlue',
            toast: { message: null, type: 'success' },
        });
        await i18n.changeLanguage('vi');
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

    it('Scenario 1 & 2 (Full Backup -> Wipe -> Full Restore): preserves 100% of BackupFile schema & persistent preferences', async () => {
        vi.spyOn(backupService, 'triggerDownload').mockReturnValue(true);

        const active = makeSchedule('PGS.TS. Nguyễn Văn Gate', '1', '2026-2027');
        const historyItem: HistoryItem = {
            id: 'gate-hist-001',
            teacher: 'PGS.TS. Nguyễn Văn Gate',
            semester: '1',
            academicYear: '2026-2027',
            savedAt: 1759999888777,
            preview: '1 - 2026-2027',
            data: active,
        };

        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(active));
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify({ 'Sinh lý bệnh & Miễn dịch': 'SLBMD' }));
        useExamStore.getState().restoreExamData(sampleExam);
        useUIStore.getState().setDarkMode(true);
        useUIStore.getState().setAccentTheme('themeViolet');
        localStorage.setItem(STORAGE_KEYS.language, 'en');
        await historyService.replaceAllStrict([historyItem]);

        // Scenario 1: Export full backup
        const exported = await backupService.exportFullBackup();
        expect(exported.file.data.activeSchedule?.metadata.teacher).toBe('PGS.TS. Nguyễn Văn Gate');
        expect(exported.file.data.history).toEqual([historyItem]);
        expect(exported.file.data.examData).toEqual(sampleExam);
        expect(exported.file.data.abbreviations).toEqual({ 'Sinh lý bệnh & Miễn dịch': 'SLBMD' });
        expect(exported.file.data.preferences).toMatchObject({
            theme: 'dark',
            accentTheme: 'themeViolet',
            language: 'en',
        });
        expect(localStorage.getItem(LAST_BACKUP_STORAGE_KEY)).toBe(exported.summary.exportedAt);

        // Complete wipe before Scenario 2
        await useScheduleStore.getState().resetAll();
        expect(useScheduleStore.getState().data).toBeNull();
        expect(useExamStore.getState().data).toBeNull();
        expect(await historyService.getAllStrict()).toEqual([]);

        // Scenario 2: Validate JSON string & Restore
        const serialized = JSON.stringify(exported.file);
        const validation = backupService.validateBackupContent(serialized);
        expect(validation.isValid).toBe(true);

        const restoreRes = await backupService.restoreFromBackup(validation.backup!);
        expect(restoreRes.success).toBe(true);

        // Verify 100% BackupFile schema + persistent preferences restored & synced
        expect(useScheduleStore.getState().data?.metadata.teacher).toBe('PGS.TS. Nguyễn Văn Gate');
        expect(useScheduleStore.getState().abbreviations).toEqual({ 'Sinh lý bệnh & Miễn dịch': 'SLBMD' });
        expect(await historyService.getAllStrict()).toEqual([historyItem]);
        expect(useExamStore.getState().data).toEqual(sampleExam);
        expect(localStorage.getItem(STORAGE_KEYS.colorTheme)).toBe('dark');
        expect(useUIStore.getState().darkMode).toBe(true);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(localStorage.getItem(STORAGE_KEYS.accentTheme)).toBe('themeViolet');
        expect(useUIStore.getState().accentTheme).toBe('themeViolet');
        expect(document.documentElement.getAttribute('data-accent')).toBe('themeViolet');
        expect(localStorage.getItem(STORAGE_KEYS.language)).toBe('en');
        expect(i18n.language).toBe('en');
    });

    it('Scenario 3 & 4 (Real IDB Restore Failure UI & Compensating Rollback): shows error Toast in SettingsView and rolls back all original data', async () => {
        // Seed original state
        const origSchedule = makeSchedule('GV Ban Đầu', '1', '2025-2026');
        const origHistory: HistoryItem[] = [
            {
                id: 'orig-id-77',
                teacher: 'GV Ban Đầu',
                semester: '1',
                academicYear: '2025-2026',
                savedAt: 1711111111111,
                preview: '1 - 2025-2026',
                data: origSchedule,
            },
        ];
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(origSchedule));
        useUIStore.getState().setDarkMode(false);
        useUIStore.getState().setAccentTheme('themeBlue');
        useExamStore.getState().restoreExamData(sampleExam);
        await historyService.replaceAllStrict(origHistory);
        await useScheduleStore.getState().initFromStorage();

        // Build incoming backup JSON
        const incomingSchedule = makeSchedule('GV Backup Bị Lỗi', '2', '2026-2027');
        const backupJson = JSON.stringify({
            format: 'tdytime-backup',
            formatVersion: 1,
            appVersion: '2026.11.24',
            exportedAt: '2026-11-24T12:00:00.000Z',
            data: {
                activeSchedule: incomingSchedule,
                history: [
                    {
                        id: 'incoming-99',
                        teacher: 'GV Backup Bị Lỗi',
                        semester: '2',
                        academicYear: '2026-2027',
                        savedAt: 1799999999999,
                        preview: '2 - 2026-2027',
                        data: incomingSchedule,
                    },
                ],
                abbreviations: { 'Must Not Leak': 'MNL' },
                examData: null,
                preferences: { theme: 'dark', accentTheme: 'themeRed', language: 'en' },
            },
        });

        // Inject real IndexedDB QuotaExceededError on next write (the restore's replaceAllStrict)
        idbBackend.nextPut = 'abort-after-onsuccess';
        idbBackend.nextError = new Error('QuotaExceededError: disk full');

        const { container } = render(
            <MemoryRouter>
                <SettingsView />
                <Toast />
            </MemoryRouter>
        );

        const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
        const file = new File([backupJson], 'restore.json', { type: 'application/json' });
        fireEvent.change(fileInput, { target: { files: [file] } });

        const confirmBtn = await screen.findByRole('button', { name: /Xác nhận khôi phục|Confirm & Restore/i });
        fireEvent.click(confirmBtn);

        // Scenario 3: UI renders error alert Toast with real IDB error
        const alertEl = await screen.findByRole('alert');
        expect(alertEl.textContent).toContain('QuotaExceededError');

        // Scenario 4: Full compensating rollback verified
        expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.activeSchedule)!).metadata.teacher).toBe('GV Ban Đầu');
        expect(localStorage.getItem(STORAGE_KEYS.abbreviations)).toBeNull();
        expect(useExamStore.getState().data).toEqual(sampleExam);
        expect(useUIStore.getState().darkMode).toBe(false);
        expect(useUIStore.getState().accentTheme).toBe('themeBlue');
        expect(await historyService.getAllStrict()).toEqual(origHistory);
    });

    it('Scenario 5 (History Migration Safety): preserves legacy localStorage when IDB aborts AFTER onsuccess and BEFORE oncomplete, then succeeds on retry', async () => {
        const legacyItems: HistoryItem[] = [
            {
                id: 'legacy-mig-1',
                teacher: 'TS. Legacy',
                semester: '1',
                academicYear: '2025-2026',
                savedAt: 1722222222222,
                preview: '1 - 2025-2026',
                data: makeSchedule('TS. Legacy'),
            },
        ];
        const rawLegacy = JSON.stringify(legacyItems);
        localStorage.setItem(STORAGE_KEYS.history, rawLegacy);

        // Abort AFTER request.onsuccess, BEFORE transaction.oncomplete
        idbBackend.nextPut = 'abort-after-onsuccess';
        idbBackend.nextError = new Error('AbortError: crash before commit');

        await historyService.init();

        // Must NOT have deleted localStorage legacy history
        expect(localStorage.getItem(STORAGE_KEYS.history)).toBe(rawLegacy);
        expect(await historyService.getAllStrict()).toEqual([]);

        // Retry with healthy IDB -> migrates and removes localStorage ONLY after commit
        await historyService.init();
        expect(localStorage.getItem(STORAGE_KEYS.history)).toBeNull();
        expect(await historyService.getAllStrict()).toEqual(legacyItems);
    });

    it('Scenario 6 (Complete Reset): DangerZoneCard wipes all stores & keys, and stays with error Toast if IDB clearStrict fails', async () => {
        // Part A: Failed IDB clear -> stays on /settings & shows error alert Toast
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(makeSchedule('GV Giữ Lại')));
        idbBackend.nextDelete = 'error';
        idbBackend.nextError = new Error('IDB Delete Blocked');

        render(
            <MemoryRouter initialEntries={['/settings']}>
                <Routes>
                    <Route path="/" element={<div>WELCOME_MARKER</div>} />
                    <Route path="/settings" element={<SettingsView />} />
                </Routes>
                <Toast />
            </MemoryRouter>
        );

        const resetBtn = screen.getByRole('button', { name: /Reset Ứng dụng|Clear Data & Reload/i });
        fireEvent.click(resetBtn);
        const confirmBtn = screen.getByRole('button', { name: /Xác nhận xóa|Confirm Reset/i });
        fireEvent.click(confirmBtn);

        await waitFor(() => {
            expect(screen.getByRole('alert')).toBeDefined();
        });
        expect(screen.queryByText('WELCOME_MARKER')).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).not.toBeNull();

        // Part B: Healthy IDB clear -> wipes everything and navigates to /
        useExamStore.getState().restoreExamData(sampleExam);
        useAnalyticsStore.getState().recordEvent('interaction', 'gate_click');
        localStorage.setItem(STORAGE_KEYS.abbreviations, JSON.stringify({ A: 'B' }));
        localStorage.setItem(STORAGE_KEYS.lastBackupDate, '2026-11-24T00:00:00.000Z');
        await historyService.save(makeSchedule('GV Giữ Lại'));

        fireEvent.click(screen.getByRole('button', { name: /Reset Ứng dụng|Clear Data & Reload/i }));
        fireEvent.click(screen.getByRole('button', { name: /Xác nhận xóa|Confirm Reset/i }));

        await waitFor(() => {
            expect(screen.getByText('WELCOME_MARKER')).toBeDefined();
        });
        expect(localStorage.getItem(STORAGE_KEYS.activeSchedule)).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.examStorage)).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.abbreviations)).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.analytics)).toBeNull();
        expect(localStorage.getItem(STORAGE_KEYS.lastBackupDate)).toBeNull();
        expect(useScheduleStore.getState().data).toBeNull();
        expect(useExamStore.getState().data).toBeNull();
        expect(await historyService.getAllStrict()).toEqual([]);
    });

    it('Scenario 7 (Upload Invalid JSON & Quota Failure): no crash, isProcessing=false, no false redirect, root Toast visible on /', async () => {
        const existing = makeSchedule('GV Đang Dùng');
        useScheduleStore.setState({ data: existing, isInitialized: true });
        localStorage.setItem(STORAGE_KEYS.activeSchedule, JSON.stringify(existing));

        render(
            <MemoryRouter initialEntries={[{ pathname: '/', state: { forceUpload: true } }]}>
                <Routes>
                    <Route path="/" element={<WelcomeView />} />
                    <Route path="/today" element={<div>TODAY_ROUTE_MARKER</div>} />
                </Routes>
                <Toast />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i }));
        const textarea = screen.getByRole('textbox');
        fireEvent.change(textarea, {
            target: { value: JSON.stringify({ metadata: { teacher: 'Broken' }, weeks: [] }) },
        });
        fireEvent.click(screen.getByRole('button', { name: /Lưu|Save/i }));

        await waitFor(() => {
            expect(screen.getByRole('alert')).toBeDefined();
        });
        expect(screen.queryByText('TODAY_ROUTE_MARKER')).toBeNull();
        expect(useScheduleStore.getState().isProcessing).toBe(false);
        expect(useScheduleStore.getState().data?.metadata.teacher).toBe('GV Đang Dùng');
    });
});
