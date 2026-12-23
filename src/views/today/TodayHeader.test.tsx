import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import TodayHeader from './TodayHeader';
import { useExamStore } from '@/core/stores/exam.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { getExamProximity, getRemainingExamCount } from '@/core/exam/exam.utils';
import type { ExamSession } from '@/core/exam/exam.types';

function makeExam(
    id: string,
    courseName: string,
    y: number,
    m: number,
    d: number,
    hour: number,
    minute: number,
    duration = 90,
): ExamSession {
    const startTime = new Date(y, m - 1, d, hour, minute, 0).getTime();
    const endTime = startTime + duration * 60 * 1000;
    const dd = String(d).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    const hh = String(hour).padStart(2, '0');
    const min = String(minute).padStart(2, '0');
    return {
        id,
        courseCode: `CODE-${id}`,
        courseName,
        room: 'K.101',
        format: 'Tự luận',
        dateStr: `${dd}/${mm}/${y}`,
        timeStr: `${hh}:${min}`,
        duration,
        role: 'CBCT1',
        startTime,
        endTime,
    };
}

describe('TodayHeader — Exam Live Status, Badge Sync & Boundary Transitions', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        useExamStore.setState({ data: null });
        useScheduleStore.setState({ isMockEnabled: false, mockState: null });
    });

    it('transitions automatically from pre-exam to ongoing when an exam starts while TodayHeader stays mounted', () => {
        const exam = makeExam('EX1', 'Lập trình Web', 2026, 5, 15, 8, 0, 90);

        useExamStore.setState({
            data: { teacherName: 'TS. Nguyễn Văn A', sessions: [exam], updatedAt: exam.startTime },
        });

        // 1 minute before exam starts (no teaching sessions change, so nowTs prop stays at 07:59:00)
        const beforeStart = new Date(2026, 4, 15, 7, 59, 0).getTime();
        vi.setSystemTime(beforeStart);

        render(
            <MemoryRouter>
                <TodayHeader
                    dayOfWeekIdx={4}
                    dateInfo={{ day: '15', month: '05', year: 2026 }}
                    greeting="Chào buổi sáng"
                    nowTs={beforeStart}
                />
            </MemoryRouter>,
        );

        expect(screen.getByText(/Coi thi|Exam/i)).toBeDefined();
        expect(screen.queryByText(/Đang thi|Live/i)).toBeNull();
        expect(screen.getByText('1')).toBeDefined();

        // Advance clock by 2 minutes across examStart without changing nowTs prop
        act(() => {
            vi.advanceTimersByTime(2 * 60 * 1000);
        });

        expect(screen.getByText(/Đang thi|Live/i)).toBeDefined();
        // Ongoing exam must still be counted in the remaining badge
        expect(screen.getByText('1')).toBeDefined();
    });

    it('counts all remaining active exams (>7 days included) so badge matches ExamView (3 instead of 2)', () => {
        // Exact scenario: Wed 23/12/2026 16:27 with 3 past + 3 active (23/12 17:00, 25/12 17:00, 31/12 07:00)
        const nowTs = new Date(2026, 11, 23, 16, 27, 0).getTime();
        vi.setSystemTime(nowTs);

        const sessions: ExamSession[] = [
            makeExam('E1', 'Past 1', 2026, 12, 21, 7, 0, 60),
            makeExam('E2', 'Past 2', 2026, 12, 21, 13, 30, 60),
            makeExam('E3', 'Past 3', 2026, 12, 22, 7, 0, 60),
            makeExam('E4', 'Marketing Dược', 2026, 12, 23, 17, 0, 60),
            makeExam('E5', 'Bào chế - Lý thuyết', 2026, 12, 25, 17, 0, 90),
            makeExam('E6', 'Dịch tễ học và THNCKH', 2026, 12, 31, 7, 0, 60), // 7.6 days away
        ];

        expect(getRemainingExamCount(sessions, nowTs)).toBe(3);
        expect(getExamProximity(sessions, nowTs)).toBe('today');

        useExamStore.setState({
            data: { teacherName: 'ThS. Duy', sessions, updatedAt: nowTs },
        });

        render(
            <MemoryRouter>
                <TodayHeader
                    dayOfWeekIdx={2}
                    dateInfo={{ day: '23', month: '12', year: 2026 }}
                    greeting="Chào buổi chiều, Duy!"
                    nowTs={nowTs}
                />
            </MemoryRouter>,
        );

        const examButton = screen.getByRole('button', { name: /Coi thi|Exam/i });
        expect(examButton.textContent).toContain('3');
        expect(examButton.textContent).not.toContain('2');
    });

    it('drops today proximity once today exams have ended', () => {
        const endedExam = makeExam('E1', 'Morning Exam', 2026, 12, 23, 7, 0, 90);
        const afterEnd = new Date(2026, 11, 23, 10, 0, 0).getTime();

        expect(getRemainingExamCount([endedExam], afterEnd)).toBe(0);
        expect(getExamProximity([endedExam], afterEnd)).toBe('distant');
    });
});

