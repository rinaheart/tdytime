import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import TodayHeader from './TodayHeader';
import { useExamStore } from '@/core/stores/exam.store';
import { useScheduleStore } from '@/core/stores/schedule.store';
import type { ExamSession } from '@/core/exam/exam.types';

describe('TodayHeader — Exam Live Status & Boundary Transitions', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        useExamStore.setState({ data: null });
        useScheduleStore.setState({ isMockEnabled: false, mockState: null });
    });

    it('transitions automatically from pre-exam to ongoing when an exam starts while TodayHeader stays mounted', () => {
        const examStart = new Date(2026, 4, 15, 8, 0, 0).getTime();
        const examEnd = new Date(2026, 4, 15, 9, 30, 0).getTime();

        const exam: ExamSession = {
            id: 'EX1',
            courseCode: 'INT101',
            courseName: 'Lập trình Web',
            room: 'P.201',
            format: 'Tự luận',
            dateStr: '15/05/2026',
            timeStr: '08:00',
            duration: 90,
            role: 'CBCT1',
            startTime: examStart,
            endTime: examEnd,
        };

        useExamStore.setState({
            data: { teacherName: 'TS. Nguyễn Văn A', sessions: [exam], updatedAt: examStart },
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

        // Advance clock by 2 minutes across examStart without changing nowTs prop
        act(() => {
            vi.advanceTimersByTime(2 * 60 * 1000);
        });

        expect(screen.getByText(/Đang thi|Live/i)).toBeDefined();
    });
});
