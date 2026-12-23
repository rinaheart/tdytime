import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import ExamView from './ExamView';
import { useExamStore } from '@/core/stores/exam.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { getRemainingExamCount } from '@/core/exam/exam.utils';
import type { ExamSession } from '@/core/exam/exam.types';

function makeExam(overrides: Partial<ExamSession> & { id: string; y: number; m: number; d: number; hour: number; minute: number }): ExamSession {
    const duration = overrides.duration ?? 60;
    const startTime = new Date(overrides.y, overrides.m - 1, overrides.d, overrides.hour, overrides.minute, 0).getTime();
    const endTime = startTime + duration * 60 * 1000;
    const dd = String(overrides.d).padStart(2, '0');
    const mm = String(overrides.m).padStart(2, '0');
    const hh = String(overrides.hour).padStart(2, '0');
    const min = String(overrides.minute).padStart(2, '0');

    return {
        id: overrides.id,
        courseCode: overrides.courseCode ?? `C-${overrides.id}`,
        courseName: overrides.courseName ?? `Môn thi ${overrides.id}`,
        room: overrides.room ?? 'K.101',
        format: overrides.format ?? 'Trắc nghiệm',
        dateStr: `${dd}/${mm}/${overrides.y}`,
        timeStr: `${hh}:${min}`,
        duration,
        role: overrides.role ?? 'CBCT 1',
        startTime,
        endTime,
    };
}

describe('ExamView — Detailed-Only Minimal Layout & Count Consistency', () => {
    const originalIO = globalThis.IntersectionObserver;

    beforeEach(() => {
        vi.useFakeTimers();
        class ImmediateIntersectionObserver {
            private cb: IntersectionObserverCallback;
            constructor(cb: IntersectionObserverCallback) {
                this.cb = cb;
            }
            observe(target: Element) {
                this.cb(
                    [{ isIntersecting: true, target } as IntersectionObserverEntry],
                    this as unknown as IntersectionObserver,
                );
            }
            unobserve() {}
            disconnect() {}
            takeRecords() { return []; }
            root = null;
            rootMargin = '';
            thresholds = [0];
        }
        globalThis.IntersectionObserver = ImmediateIntersectionObserver as unknown as typeof IntersectionObserver;
    });

    afterEach(() => {
        globalThis.IntersectionObserver = originalIO;
        vi.useRealTimers();
        useExamStore.setState({ data: null });
        useScheduleStore.setState({ isMockEnabled: false, mockState: null });
    });

    it('renders detailed metadata without any view-mode toggle and matches getRemainingExamCount', () => {
        const nowTs = new Date(2026, 11, 23, 16, 27, 0).getTime();
        vi.setSystemTime(nowTs);

        const sessions: ExamSession[] = [
            makeExam({ id: '1', courseName: 'Hóa dược 1', room: 'K.201', format: 'Tự luận', role: 'CBCT 1', duration: 90, y: 2026, m: 12, d: 21, hour: 7, minute: 0 }),
            makeExam({ id: '2', courseName: 'Marketing Dược', room: 'K.101', format: 'Trắc nghiệm', role: 'CBCT 1', duration: 60, y: 2026, m: 12, d: 23, hour: 17, minute: 0 }),
            makeExam({ id: '3', courseName: 'Bào chế - Lý thuyết', room: 'K.101', format: 'Tự luận', role: 'CBCT 2', duration: 90, y: 2026, m: 12, d: 25, hour: 17, minute: 0 }),
            makeExam({ id: '4', courseName: 'Dịch tễ học và THNCKH', room: 'K.104', format: 'Vấn đáp', role: 'CBCT 1', duration: 45, y: 2026, m: 12, d: 31, hour: 7, minute: 0 }),
        ];

        useExamStore.setState({
            data: { teacherName: 'ThS. Nguyễn Duy', sessions, updatedAt: nowTs },
        });

        render(
            <MemoryRouter>
                <ExamView />
            </MemoryRouter>,
        );

        // No compact/detailed toggle button should exist in header
        expect(screen.queryByRole('button', { name: /chế độ|chi tiết|rút gọn|compact|detailed/i })).toBeNull();
        // Clear button exists
        expect(screen.getByRole('button', { name: /Xóa dữ liệu thi|Clear exam/i })).toBeDefined();
        // Lecturer name shown
        expect(screen.getByText('ThS. Nguyễn Duy')).toBeDefined();

        // Remaining count matches single source of truth
        const expectedRemaining = getRemainingExamCount(sessions, nowTs);
        expect(expectedRemaining).toBe(3);
        expect(screen.getByText(new RegExp(`${expectedRemaining}\\s*(sắp tới|upcoming)`, 'i'))).toBeDefined();

        // Detailed metadata is always rendered directly without needing any toggle
        expect(screen.getByText('Marketing Dược')).toBeDefined();
        expect(screen.getByText("60'")).toBeDefined();
        expect(screen.getByText('Trắc nghiệm')).toBeDefined();
        expect(screen.getByText('CBCT 2')).toBeDefined();
        expect(screen.getByText('Vấn đáp')).toBeDefined();
        expect(screen.getByText('K.104')).toBeDefined();

        // Completed section preserves completed exam & metadata
        expect(screen.getByText('Hóa dược 1')).toBeDefined();
        expect(screen.getByText(/90' · Tự luận · CBCT 1/)).toBeDefined();
    });

    it('renders distinct shift headers on multi-shift days and splits ongoing vs upcoming summary counts', () => {
        const nowTs = new Date(2026, 11, 23, 8, 15, 0).getTime();
        vi.setSystemTime(nowTs);

        const sessions: ExamSession[] = [
            makeExam({ id: '1', courseName: 'Dược lý 1', room: 'A.101', duration: 90, y: 2026, m: 12, d: 23, hour: 7, minute: 30 }), // ongoing
            makeExam({ id: '2', courseName: 'Dược liệu 2', room: 'A.202', duration: 60, y: 2026, m: 12, d: 23, hour: 13, minute: 30 }), // afternoon same day
        ];

        useExamStore.setState({
            data: { teacherName: 'ThS. Nguyễn Duy', sessions, updatedAt: nowTs },
        });

        render(
            <MemoryRouter>
                <ExamView />
            </MemoryRouter>,
        );

        expect(screen.getByText(/1\s*(đang diễn ra|ongoing)/i)).toBeDefined();
        expect(screen.getByText(/1\s*(sắp tới|upcoming)/i)).toBeDefined();
        expect(screen.getByText(/Sáng|Morning/i)).toBeDefined();
        expect(screen.getByText(/Chiều|Afternoon/i)).toBeDefined();
    });
});
