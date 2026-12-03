import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n/config';
import SessionCard, { InlinePracticeIndicator, isPracticeSession } from './SessionCard';
import NextTeachingSection from '@/views/today/NextTeachingSection';
import { CourseType, type CourseSession } from '@/core/schedule/schedule.types';
import type { FlatSession } from '@/core/schedule/schedule.index';

const makeSession = (overrides: Partial<CourseSession> = {}): CourseSession => ({
    id: 'CS101-Monday-1-3',
    courseCode: 'CS101',
    courseName: 'Giải phẫu học ứng dụng',
    group: 'Nhóm 1',
    className: 'Y4A',
    room: 'P.302',
    timeSlot: '1-3',
    periodCount: 3,
    teacher: 'TS. Nguyễn Văn A',
    type: CourseType.LT,
    dayOfWeek: 'Monday',
    sessionTime: 'morning',
    ...overrides,
});

const makeFlatSession = (overrides: Partial<FlatSession> = {}): FlatSession => ({
    ...makeSession(overrides),
    weekIdx: 1,
    dayIdx: 0,
    dateStr: '15/09/2026',
    weekRange: '14/09/2026 - 20/09/2026',
    shift: 'morning',
    startTs: new Date(2026, 8, 15, 7, 0, 0).getTime(),
    endTs: new Date(2026, 8, 15, 9, 15, 0).getTime(),
    startTimeStr: '07:00',
    endTimeStr: '09:15',
    timeRangeStr: '07:00 - 09:15',
    ...overrides,
});

describe('isPracticeSession', () => {
    it('matches TH case-insensitively with whitespace trimmed', () => {
        expect(isPracticeSession('TH')).toBe(true);
        expect(isPracticeSession('th')).toBe(true);
        expect(isPracticeSession('  Th  ')).toBe(true);
    });

    it('returns false for LT, empty, or unknown types', () => {
        expect(isPracticeSession('LT')).toBe(false);
        expect(isPracticeSession('lt')).toBe(false);
        expect(isPracticeSession('')).toBe(false);
        expect(isPracticeSession(undefined)).toBe(false);
        expect(isPracticeSession('OTHER')).toBe(false);
    });
});

describe('SessionCard — Inline unboxed TH-only presentation', () => {
    it('hides LT label on TodayCard and renders no LT/TH badge box', () => {
        const { container } = render(
            <SessionCard session={makeSession({ type: CourseType.LT })} variant="today" status="UPCOMING" />,
        );

        expect(screen.queryByText('LT')).toBeNull();
        expect(screen.queryByText('TH')).toBeNull();
        expect(container.querySelector('abbr')).toBeNull();
        expect(container.textContent).toContain('P.302');
        expect(container.textContent).toContain('Y4A');
    });

    it('renders unboxed inline TH with separator and accessible label on TodayCard for TH sessions', () => {
        const { container } = render(
            <SessionCard session={makeSession({ type: CourseType.TH })} variant="today" status="LIVE" />,
        );

        const abbr = container.querySelector('abbr');
        expect(abbr).not.toBeNull();
        expect(abbr?.textContent).toBe('TH');
        expect(abbr?.getAttribute('title')).toMatch(/Thực hành|Practice/i);
        expect(abbr?.getAttribute('aria-label')).toMatch(/Thực hành|Practice/i);
        // Unboxed text only — no badge background or border classes on the TH indicator
        expect(abbr?.className).not.toMatch(/\bbg-|\bborder\b|\brounded/);
        // Must stay non-shrinking inside flex metadata row
        expect(abbr?.parentElement?.className).toContain('shrink-0');
        // Preceding separator exists and is hidden from screen readers
        const separators = container.querySelectorAll('[aria-hidden="true"]');
        expect(Array.from(separators).some((el) => el.textContent === '·')).toBe(true);
    });

    it('hides LT label on WeeklyCard (used in Weekly and Semester views)', () => {
        const { container } = render(
            <SessionCard session={makeSession({ type: CourseType.LT })} variant="weekly" />,
        );

        expect(screen.queryByText('LT')).toBeNull();
        expect(screen.queryByText('TH')).toBeNull();
        expect(container.querySelector('abbr')).toBeNull();
    });

    it('renders unboxed inline TH with separator on WeeklyCard for TH sessions', () => {
        const { container } = render(
            <SessionCard session={makeSession({ type: CourseType.TH })} variant="weekly" />,
        );

        const abbr = container.querySelector('abbr');
        expect(abbr).not.toBeNull();
        expect(abbr?.textContent).toBe('TH');
        expect(abbr?.className).toContain('text-amber-700');
        expect(abbr?.className).not.toMatch(/\bbg-|\bborder\b/);
        expect(container.textContent).toContain('·');
    });

    it('omits leading separator on InlinePracticeIndicator when there is no preceding metadata', () => {
        const { container } = render(
            <InlinePracticeIndicator type={CourseType.TH} withSeparator={false} />,
        );

        const abbr = container.querySelector('abbr');
        expect(abbr?.textContent).toBe('TH');
        const separators = Array.from(container.querySelectorAll('[aria-hidden="true"]')).filter(
            (el) => el.textContent === '·',
        );
        expect(separators).toHaveLength(0);
    });

    it('shows inline TH on CompletedCard only for practice sessions', () => {
        const { rerender, container } = render(
            <SessionCard session={makeSession({ type: CourseType.LT })} variant="today" status="COMPLETED" />,
        );
        expect(container.querySelector('abbr')).toBeNull();

        rerender(
            <SessionCard session={makeSession({ type: CourseType.TH })} variant="today" status="COMPLETED" />,
        );
        const abbr = container.querySelector('abbr');
        expect(abbr?.textContent).toBe('TH');
        expect(abbr?.className).toContain('text-amber-800');
    });

    it('shows inline TH on NextTeachingSection only when the next session is TH', () => {
        const now = new Date(2026, 8, 14, 9, 0, 0);
        const nextDate = new Date(2026, 8, 15, 7, 0, 0);

        const { rerender, container } = render(
            <MemoryRouter>
                <NextTeachingSection
                    nextTeaching={{ date: nextDate, weekIdx: 0, dayIdx: 0, sessions: [makeFlatSession({ type: CourseType.LT })] }}
                    displayState="HAS_SESSIONS"
                    isTodayFinished={false}
                    now={now}
                />
            </MemoryRouter>,
        );
        expect(container.querySelector('abbr')).toBeNull();

        rerender(
            <MemoryRouter>
                <NextTeachingSection
                    nextTeaching={{ date: nextDate, weekIdx: 0, dayIdx: 0, sessions: [makeFlatSession({ type: CourseType.TH })] }}
                    displayState="HAS_SESSIONS"
                    isTodayFinished={false}
                    now={now}
                />
            </MemoryRouter>,
        );
        const abbr = container.querySelector('abbr');
        expect(abbr?.textContent).toBe('TH');
    });
});
