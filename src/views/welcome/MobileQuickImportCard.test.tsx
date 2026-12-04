import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import MobileQuickImportCard from './MobileQuickImportCard';
import WelcomeView from './WelcomeView';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { CourseType, type ScheduleData } from '@/core/schedule/schedule.types';
import {
    BOOKMARKLET_PAYLOAD_TYPE,
    BOOKMARKLET_READY_TYPE,
    IOS_SHORTCUT_JS_SNIPPET,
    encodeHashSchedulePayload,
} from '@/core/pwa/shareTarget.service';

const existingSchedule: ScheduleData = {
    metadata: {
        teacher: 'TS. Nguyễn Văn A',
        semester: '1',
        academicYear: '2026-2027',
        extractedDate: '2026-09-01',
    },
    weeks: [
        {
            weekNumber: 1,
            dateRange: '07/09/2026 - 13/09/2026',
            days: {
                Monday: {
                    morning: [
                        {
                            id: 'CS101-Mon-1-3',
                            courseCode: 'CS101',
                            courseName: 'Giải phẫu học',
                            group: 'Nhóm 1',
                            className: 'Y4A',
                            room: 'P.302',
                            timeSlot: '1-3',
                            periodCount: 3,
                            teacher: 'TS. Nguyễn Văn A',
                            type: CourseType.LT,
                            dayOfWeek: 'Monday',
                            sessionTime: 'morning',
                        },
                    ],
                    afternoon: [],
                    evening: [],
                },
            },
        },
    ],
    allCourses: [],
};

describe('MobileQuickImportCard & WelcomeView mobile import triggers', () => {
    const originalOpenerDescriptor = Object.getOwnPropertyDescriptor(window, 'opener');

    beforeEach(() => {
        useScheduleStore.setState({
            data: null,
            error: null,
            isProcessing: false,
            isInitialized: true,
            pendingImport: null,
            historyList: [],
        });
    });

    afterEach(() => {
        if (originalOpenerDescriptor) {
            Object.defineProperty(window, 'opener', originalOpenerDescriptor);
        } else {
            Object.defineProperty(window, 'opener', {
                value: null,
                configurable: true,
                writable: true,
            });
        }
        vi.restoreAllMocks();
    });

    it('copies the cross-platform Bookmarklet snippet on 1-tap primary CTA', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true,
        });

        render(<MobileQuickImportCard onImportContent={vi.fn()} />);

        fireEvent.click(
            screen.getByRole('button', { name: /Sao chép Bookmarklet 1 chạm|Copy 1-Tap Bookmarklet/i })
        );

        await waitFor(() => {
            expect(writeText).toHaveBeenCalledTimes(1);
        });
        const copied = writeText.mock.calls[0][0] as string;
        expect(copied.startsWith('javascript:(function(){')).toBe(true);
        expect(copied).toContain(BOOKMARKLET_PAYLOAD_TYPE);
    });

    it('reads clipboard and invokes onImportContent on 1-tap Paste button', async () => {
        const readText = vi.fn().mockResolvedValue('<html>mock schedule</html>');
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText, writeText: vi.fn().mockResolvedValue(undefined) },
            configurable: true,
        });

        const onImportContent = vi.fn().mockResolvedValue(undefined);
        render(<MobileQuickImportCard onImportContent={onImportContent} />);

        fireEvent.click(screen.getByRole('button', { name: /Dán & Cập nhật|Paste & Update/i }));

        await waitFor(() => {
            expect(onImportContent).toHaveBeenCalledWith('<html>mock schedule</html>');
        });
    });

    it('falls back to manual paste callback when clipboard permission is denied', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockRejectedValue(new Error('NotAllowedError')) },
            configurable: true,
        });

        const onImportContent = vi.fn();
        const onRequestManualPaste = vi.fn();
        render(
            <MobileQuickImportCard
                onImportContent={onImportContent}
                onRequestManualPaste={onRequestManualPaste}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: /Dán & Cập nhật|Paste & Update/i }));

        await waitFor(() => {
            expect(onRequestManualPaste).toHaveBeenCalledTimes(1);
        });
        expect(onImportContent).not.toHaveBeenCalled();
    });

    it('toggles unified Bookmarklet & iOS Shortcut guide tabs and copies the Apple Shortcuts JS snippet', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true,
        });

        render(<MobileQuickImportCard onImportContent={vi.fn()} />);

        fireEvent.click(
            screen.getByRole('button', { name: /Hướng dẫn cài đặt Bookmarklet|Bookmarklet & iOS Shortcut Setup Guide/i })
        );
        // Bookmarklet tab is active by default
        expect(screen.getByText(/Chrome Android/i)).toBeDefined();

        // Switch to iOS Apple Shortcuts tab
        fireEvent.click(screen.getByRole('tab', { name: /iOS \(Apple Shortcuts\)/i }));
        expect(screen.getByText(IOS_SHORTCUT_JS_SNIPPET)).toBeDefined();

        fireEvent.click(screen.getByRole('button', { name: /Chép mã|Copy code/i }));
        await waitFor(() => {
            expect(writeText).toHaveBeenCalledWith(IOS_SHORTCUT_JS_SNIPPET);
        });
    });

    it('keeps WelcomeView mounted on ?import=clipboard even when schedule data already exists', () => {
        useScheduleStore.setState({ data: existingSchedule });

        render(
            <MemoryRouter initialEntries={['/?import=clipboard']}>
                <WelcomeView />
            </MemoryRouter>
        );

        expect(
            screen.getByText(/Sẵn sàng cập nhật từ Phím tắt|Ready to update from Shortcut/i)
        ).toBeDefined();
    });

    it('prompts for 1-tap confirmation when ?import=bookmarklet receives data from an unrecognized origin over existing schedule', async () => {
        useScheduleStore.setState({ data: existingSchedule });

        let handshakeNonce = '';
        const fakeOpener = {
            postMessage: vi.fn((msg: { type: string; nonce: string }) => {
                if (msg.type === BOOKMARKLET_READY_TYPE) {
                    handshakeNonce = msg.nonce;
                }
            }),
        } as unknown as Window;

        Object.defineProperty(window, 'opener', {
            value: fakeOpener,
            configurable: true,
            writable: true,
        });

        render(
            <MemoryRouter initialEntries={['/?import=bookmarklet']}>
                <WelcomeView />
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(handshakeNonce).not.toBe('');
        });

        window.dispatchEvent(
            new MessageEvent('message', {
                origin: 'https://example.com',
                source: fakeOpener,
                data: {
                    type: BOOKMARKLET_PAYLOAD_TYPE,
                    nonce: handshakeNonce,
                    html: '<html>untrusted origin html</html>',
                },
            })
        );

        await waitFor(() => {
            expect(screen.getByText(/https:\/\/example\.com/i)).toBeDefined();
            expect(
                screen.getByRole('button', { name: /Xác nhận cập nhật lịch|Confirm Schedule Update/i })
            ).toBeDefined();
        });
    });

    it('imports zero-opener ?import=hash&p=... gzip payload directly without window.opener and opens diff preview for same semester', async () => {
        useScheduleStore.setState({ data: existingSchedule, isInitialized: true });
        Object.defineProperty(window, 'opener', { value: null, configurable: true, writable: true });

        const incomingHtml =
            '<div class="hitec-information"><h5>TS. Nguyễn Văn A</h5></div>' +
            '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
            '<table class="table-bordered"><tbody>' +
            '<tr><td class="hitec-td-tkbTuan" colspan="7">07/09/2026 - 13/09/2026</td></tr>' +
            '<tr><td><a title="Giải phẫu học - Nhóm 1 - Y4A" data-content="Phòng học: P.999<br />Tiết: 1 - 3<br />Giáo viên: TS. Nguyễn Văn A"><strong>CS101</strong></a></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '</tbody></table>';

        const encoded = await encodeHashSchedulePayload(incomingHtml);
        expect(encoded).not.toBeNull();

        render(
            <MemoryRouter initialEntries={[`/?import=hash&p=${encoded}`]}>
                <WelcomeView />
            </MemoryRouter>
        );

        await waitFor(() => {
            const pending = useScheduleStore.getState().pendingImport;
            expect(pending).not.toBeNull();
            expect(pending?.diff.entries.length).toBeGreaterThan(0);
        });
    });

    it('shows helpful guidance instead of parseWeekNotFound when clipboard contains the bookmarklet snippet itself', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue('javascript:(function(){alert(1)})();') },
            configurable: true,
        });

        render(
            <MemoryRouter initialEntries={['/']}>
                <WelcomeView />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole('button', { name: /Dán & Cập nhật|Paste & Update/i }));

        await waitFor(() => {
            expect(
                screen.getByText(/mã Bookmarklet|Bookmarklet code/i)
            ).toBeDefined();
        });
    });

    it('applies first-time / post-reset Bookmarklet ?import=hash load directly without diff report or re-triggering on data hydration', async () => {
        useScheduleStore.setState({
            data: null,
            pendingImport: null,
            lastScheduleDiff: null,
            isDiffReviewOpen: false,
            isInitialized: true,
        });
        Object.defineProperty(window, 'opener', { value: null, configurable: true, writable: true });

        const incomingHtml =
            '<div class="hitec-information"><h5>TS. Nguyễn Văn A</h5></div>' +
            '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
            '<table class="table-bordered"><tbody>' +
            '<tr><td class="hitec-td-tkbTuan" colspan="7">07/09/2026 - 13/09/2026</td></tr>' +
            '<tr><td><a title="" data-original-title="Giải phẫu học - Nhóm 1 - Y4A" data-content="Phòng học: P.302<br />Tiết: 1 - 3<br />Giáo viên: TS. Nguyễn Văn A"><strong>CS101</strong></a></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '</tbody></table>';

        const encoded = await encodeHashSchedulePayload(incomingHtml);
        expect(encoded).not.toBeNull();

        render(
            <MemoryRouter initialEntries={[`/?import=hash&p=${encoded}`]}>
                <WelcomeView />
            </MemoryRouter>
        );

        await waitFor(() => {
            const state = useScheduleStore.getState();
            expect(state.data).not.toBeNull();
            expect(state.data?.metadata.teacher).toBe('TS. Nguyễn Văn A');
            expect(state.data?.weeks[0].days.Monday.morning[0].courseName).toBe('Giải phẫu học');
        });

        // Must NOT trigger diff modal or persist a diff record on initial / post-reset load
        const state = useScheduleStore.getState();
        expect(state.pendingImport).toBeNull();
        expect(state.lastScheduleDiff).toBeNull();
        expect(state.isDiffReviewOpen).toBe(false);
        expect(state.error).toBeNull();
    });
});

