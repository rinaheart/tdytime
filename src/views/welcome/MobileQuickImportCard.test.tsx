import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n/config';
import MobileQuickImportCard from './MobileQuickImportCard';
import WelcomeView from './WelcomeView';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { useExamStore } from '@/core/stores/exam.store';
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
    const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

    beforeEach(() => {
        useScheduleStore.setState({
            data: null,
            error: null,
            isProcessing: false,
            isInitialized: true,
            pendingImport: null,
            historyList: [],
        });
        useExamStore.getState().clearExamData();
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
        if (originalClipboardDescriptor) {
            Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
        } else {
            Reflect.deleteProperty(navigator, 'clipboard');
        }
        vi.restoreAllMocks();
    });

    it('copies the RFC 3986 pure-ASCII Bookmarklet snippet on 1-tap button', async () => {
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
        expect(copied).toMatch(/^javascript:[A-Za-z0-9_.!~*'()%-]+$/);
        const decoded = decodeURIComponent(copied.slice('javascript:'.length));
        expect(decoded.startsWith('(function(){')).toBe(true);
        expect(decoded).toContain(BOOKMARKLET_PAYLOAD_TYPE);
    });

    it('renders a draggable desktop Bookmarklet with calendar symbol and opens the Create Bookmark modal on 1-click', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true,
        });

        render(<MobileQuickImportCard onImportContent={vi.fn()} />);

        const dragLink = screen.getByRole('link', {
            name: /Cập nhật Lịch giảng TdyTime|Update Lịch giảng TdyTime/i,
        });
        expect(dragLink.getAttribute('draggable')).toBe('true');
        expect(dragLink.textContent).toContain('📅');
        expect(dragLink.textContent).toMatch(/Cập nhật Lịch giảng TdyTime|Update Lịch giảng TdyTime/);

        const href = dragLink.getAttribute('href') || '';
        expect(href).toMatch(/^javascript:[A-Za-z0-9_.!~*'()%-]+$/);
        expect(decodeURIComponent(href.slice('javascript:'.length))).toContain(BOOKMARKLET_PAYLOAD_TYPE);

        // Clicking the 1-click Create Bookmark button opens the dialog with pre-filled name & URL
        fireEvent.click(screen.getByRole('button', { name: /Tạo Bookmark|Create Bookmark/i }));
        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeDefined();

        const nameInput = screen.getByRole('textbox', { name: /Tên dấu trang|Bookmark Name/i }) as HTMLInputElement;
        expect(nameInput.value).toContain('📅');
        expect(nameInput.value).toMatch(/Cập nhật Lịch giảng TdyTime|Update Lịch giảng TdyTime/);

        // Copy name inside modal
        fireEvent.click(screen.getByRole('button', { name: /Chép tên|Copy name/i }));
        await waitFor(() => {
            expect(writeText).toHaveBeenCalledWith(nameInput.value);
        });

        // Escape closes modal cleanly
        fireEvent.keyDown(window, { key: 'Escape' });
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).toBeNull();
        });
    });

    it('reads clipboard and invokes onImportContent on 1-tap Paste button', async () => {
        const readText = vi.fn().mockResolvedValue('<html>mock schedule</html>');
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText, writeText: vi.fn().mockResolvedValue(undefined) },
            configurable: true,
        });

        const onImportContent = vi.fn().mockResolvedValue(undefined);
        render(<MobileQuickImportCard onImportContent={onImportContent} />);

        fireEvent.click(screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i }));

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

        fireEvent.click(screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i }));

        await waitFor(() => {
            expect(onRequestManualPaste).toHaveBeenCalledTimes(1);
        });
        expect(onImportContent).not.toHaveBeenCalled();
    });

    it('toggles unified Bookmarklet & iOS Shortcut guide tabs and copies the upgraded Apple Shortcuts JS snippet', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText },
            configurable: true,
        });

        render(<MobileQuickImportCard onImportContent={vi.fn()} iosShortcutManifest={null} />);

        const guideToggle = screen.getByRole('button', {
            name: /Hướng dẫn cài đặt Bookmarklet|Bookmarklet & iOS Shortcut Setup Guide/i,
        });
        expect(guideToggle.getAttribute('aria-expanded')).toBe('false');

        fireEvent.click(guideToggle);
        expect(guideToggle.getAttribute('aria-expanded')).toBe('true');

        // Copy bookmarklet actions use flat secondary styling (never solid brand-action CTA)
        const copyButtons = screen.getAllByRole('button', {
            name: /Sao chép Bookmarklet 1 chạm|Copy 1-Tap Bookmarklet/i,
        });
        expect(copyButtons.length).toBeGreaterThanOrEqual(2);
        for (const btn of copyButtons) {
            expect(btn.className).not.toContain('bg-brand-action');
        }

        // Bookmarklet tab is active by default on desktop
        expect(screen.getAllByText(/Chrome Android/i).length).toBeGreaterThan(0);

        // Switch to iOS Apple Shortcuts tab (manual disclosure auto-opens in pending-sign mode)
        fireEvent.click(screen.getByRole('tab', { name: /iOS \(Apple Shortcuts\)/i }));
        expect(screen.getByText(IOS_SHORTCUT_JS_SNIPPET)).toBeDefined();

        fireEvent.click(screen.getByRole('button', { name: /Chép mã|Copy code/i }));
        await waitFor(() => {
            expect(writeText).toHaveBeenCalledWith(IOS_SHORTCUT_JS_SNIPPET);
        });
    });

    it('renders 1-tap iCloud primary CTA with signed .shortcut secondary download and collapsed manual steps when hybrid distribution is active', () => {
        const icloudUrl = 'https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef';
        render(
            <MobileQuickImportCard
                onImportContent={vi.fn()}
                defaultGuideOpen={true}
                iosShortcutManifest={{
                    version: '2.0.0',
                    name: 'TdyTime UMS',
                    fileName: 'TdyTime-UMS.shortcut',
                    downloadPath: '/shortcuts/TdyTime-UMS.shortcut',
                    signed: true,
                    icloudUrl,
                    sha256: 'deadbeef',
                    updatedAt: '2026-12-13T00:00:00.000Z',
                }}
            />
        );

        fireEvent.click(screen.getByRole('tab', { name: /iOS \(Apple Shortcuts\)/i }));

        const icloudLink = screen.getByRole('link', { name: /Nhận phím tắt 1 chạm \(iCloud\)|Get 1-Tap Shortcut \(iCloud\)/i });
        expect(icloudLink.getAttribute('href')).toBe(icloudUrl);

        const signedFallback = screen.getByRole('link', { name: /Hoặc tải file \.shortcut đã ký trực tiếp|Or download signed \.shortcut file directly/i });
        expect(signedFallback.getAttribute('href')).toBe('/shortcuts/TdyTime-UMS.shortcut');

        // Manual setup starts collapsed when 1-tap install is available, and expands on click
        expect(screen.queryByText(IOS_SHORTCUT_JS_SNIPPET)).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Cài thủ công|Manual setup/i }));
        expect(screen.getByText(IOS_SHORTCUT_JS_SNIPPET)).toBeDefined();
    });

    it('renders direct signed .shortcut download CTA when signed file is available without an iCloud URL', () => {
        render(
            <MobileQuickImportCard
                onImportContent={vi.fn()}
                defaultGuideOpen={true}
                iosShortcutManifest={{
                    version: '2.0.0',
                    name: 'TdyTime UMS',
                    fileName: 'TdyTime-UMS.shortcut',
                    downloadPath: '/shortcuts/TdyTime-UMS.shortcut',
                    signed: true,
                    icloudUrl: '',
                    sha256: 'deadbeef',
                    updatedAt: '2026-12-13T00:00:00.000Z',
                }}
                iosShortcutIcloudUrl=""
            />
        );

        fireEvent.click(screen.getByRole('tab', { name: /iOS \(Apple Shortcuts\)/i }));

        const downloadLink = screen.getByRole('link', { name: /Tải phím tắt TdyTime UMS|Download TdyTime UMS Shortcut/i });
        expect(downloadLink.getAttribute('href')).toBe('/shortcuts/TdyTime-UMS.shortcut');
        expect(downloadLink.getAttribute('download')).toBe('TdyTime-UMS.shortcut');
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

        fireEvent.click(screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i }));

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

    it('WelcomeView renders a single unified "Dán mã HTML từ Clipboard" button and auto-loads teaching schedule from clipboard', async () => {
        const teachingHtml =
            '<div class="hitec-information"><h5>TS. Nguyễn Văn A</h5></div>' +
            '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
            '<table class="table-bordered"><tbody>' +
            '<tr><td class="hitec-td-tkbTuan" colspan="7">07/09/2026 - 13/09/2026</td></tr>' +
            '<tr><td><a title="Giải phẫu học - Nhóm 1 - Y4A" data-content="Phòng học: P.302<br />Tiết: 1 - 3<br />Giáo viên: TS. Nguyễn Văn A"><strong>CS101</strong></a></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>' +
            '</tbody></table>';

        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue(teachingHtml) },
            configurable: true,
        });

        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route path="/" element={<WelcomeView />} />
                    <Route path="/today" element={<div>TODAY_ROUTE_MARKER</div>} />
                </Routes>
            </MemoryRouter>
        );

        const pasteButtons = screen.getAllByRole('button', {
            name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i,
        });
        expect(pasteButtons).toHaveLength(1);

        fireEvent.click(pasteButtons[0]);

        await waitFor(
            () => {
                expect(useScheduleStore.getState().data?.metadata.teacher).toBe('TS. Nguyễn Văn A');
                expect(screen.getByText('TODAY_ROUTE_MARKER')).toBeDefined();
            },
            { timeout: 5000 }
        );
    });

    it('WelcomeView unified clipboard button auto-loads exam schedule from clipboard and navigates to /exam', async () => {
        const examTsv = [
            'STT\tMã học phần\tTên học phần\tPhòng thi\tHình thức thi\tNgày thi\tGiờ bắt đầu\tThời lượng\tVai trò',
            '1\tEX101\tSinh học đại cương\t.K.201\tTự luận\t15/12/2026\t08g00\t90\tCBCT 1',
        ].join('\n');

        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue(examTsv) },
            configurable: true,
        });

        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route path="/" element={<WelcomeView />} />
                    <Route path="/exam" element={<div>EXAM_ROUTE_MARKER</div>} />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(
            screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i })
        );

        await waitFor(
            () => {
                expect(useExamStore.getState().data?.sessions).toHaveLength(1);
                expect(useExamStore.getState().data?.sessions[0].courseCode).toBe('EX101');
                expect(screen.getByText('EXAM_ROUTE_MARKER')).toBeDefined();
            },
            { timeout: 5000 }
        );
    });

    it('WelcomeView unified clipboard button opens manual textarea fallback when clipboard access is denied', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockRejectedValue(new Error('NotAllowedError')) },
            configurable: true,
        });

        render(
            <MemoryRouter initialEntries={['/']}>
                <WelcomeView />
            </MemoryRouter>
        );

        fireEvent.click(
            screen.getByRole('button', { name: /Dán mã HTML từ Clipboard|Paste HTML from Clipboard/i })
        );

        await waitFor(() => {
            expect(screen.getByRole('textbox')).toBeDefined();
        });
    });
});


