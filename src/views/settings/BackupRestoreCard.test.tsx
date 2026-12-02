import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import BackupRestoreCard from './BackupRestoreCard';
import SettingsView from './SettingsView';
import { backupService, BACKUP_FORMAT, BACKUP_FORMAT_VERSION } from '@/core/backup/backup.service';
import { useUIStore } from '@/core/stores/ui.store';
import { CourseType } from '@/core/schedule/schedule.types';

describe('BackupRestoreCard & SettingsView Error Wiring (P0.3)', () => {
    beforeEach(() => {
        localStorage.clear();
        useUIStore.setState({ toast: { message: null, type: 'success' } });
        vi.restoreAllMocks();
    });

    it('shows error toast via onError when export fails (IDB read error or download initiation failure)', async () => {
        const onSuccess = vi.fn();
        const onError = vi.fn();
        vi.spyOn(backupService, 'exportFullBackup').mockRejectedValueOnce(
            new Error('backup.errors.historyReadFailed')
        );

        render(<BackupRestoreCard onSuccess={onSuccess} onError={onError} />);
        const exportBtn = screen.getByRole('button', { name: /Sao lưu dữ liệu|Backup All Data/i });
        fireEvent.click(exportBtn);

        await waitFor(() => {
            expect(onError).toHaveBeenCalledTimes(1);
        });
        expect(onSuccess).not.toHaveBeenCalled();
    });

    it('SettingsView wires onError from BackupRestoreCard directly to UIStore error toast', async () => {
        vi.spyOn(backupService, 'exportFullBackup').mockRejectedValueOnce(
            new Error('backup.errors.downloadFailed')
        );

        render(
            <MemoryRouter>
                <SettingsView />
            </MemoryRouter>
        );

        const exportBtn = screen.getByRole('button', { name: /Sao lưu dữ liệu|Backup All Data/i });
        fireEvent.click(exportBtn);

        await waitFor(() => {
            const toast = useUIStore.getState().toast;
            expect(toast.type).toBe('error');
            expect(toast.message).toBeTruthy();
        });
    });

    it('propagates restore failure to onError when backupService.restoreFromBackup returns success: false', async () => {
        const onSuccess = vi.fn();
        const onError = vi.fn();

        const validBackupJson = JSON.stringify({
            format: BACKUP_FORMAT,
            formatVersion: BACKUP_FORMAT_VERSION,
            appVersion: '2026.11.24',
            exportedAt: '2026-11-24T00:00:00.000Z',
            data: {
                activeSchedule: {
                    metadata: {
                        teacher: 'TS. Test',
                        semester: '1',
                        academicYear: '2026-2027',
                        extractedDate: '2026-11-24',
                    },
                    weeks: [
                        {
                            weekNumber: 1,
                            dateRange: '01/09/2026 - 07/09/2026',
                            days: {
                                Monday: {
                                    morning: [
                                        {
                                            id: 'S1',
                                            courseCode: 'IT101',
                                            courseName: 'Tin học',
                                            className: '26A',
                                            group: '01',
                                            room: 'A1',
                                            timeSlot: '1-2',
                                            periodCount: 2,
                                            teacher: 'TS. Test',
                                            type: CourseType.LT,
                                            dayOfWeek: 'Monday',
                                            sessionTime: 'morning',
                                            dateStr: '01/09/2026',
                                        },
                                    ],
                                    afternoon: [],
                                    evening: [],
                                },
                            },
                        },
                    ],
                    allCourses: [],
                },
                history: [],
                abbreviations: {},
                preferences: {},
            },
        });

        vi.spyOn(backupService, 'restoreFromBackup').mockResolvedValueOnce({
            success: false,
            summary: {
                hasActiveSchedule: false,
                historyCount: 0,
                notesCount: 0,
                abbreviationsCount: 0,
                exportedAt: '',
            },
            error: 'IndexedDB QuotaExceededError',
        });

        const { container } = render(<BackupRestoreCard onSuccess={onSuccess} onError={onError} />);
        const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
        const file = new File([validBackupJson], 'backup.json', { type: 'application/json' });

        fireEvent.change(fileInput, { target: { files: [file] } });

        const confirmBtn = await screen.findByRole('button', { name: /Xác nhận khôi phục|Confirm & Restore/i });
        fireEvent.click(confirmBtn);

        await waitFor(() => {
            expect(onError).toHaveBeenCalledTimes(1);
            expect(onError.mock.calls[0][0]).toContain('IndexedDB QuotaExceededError');
        });
        expect(onSuccess).not.toHaveBeenCalled();
    });
});
