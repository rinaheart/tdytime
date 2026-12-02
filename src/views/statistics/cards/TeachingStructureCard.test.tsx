import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@/i18n/config';
import TeachingStructureCard from './TeachingStructureCard';
import { useScheduleStore } from '@/core/stores/schedule.store';
import { CourseType, type Metrics } from '@/core/schedule/schedule.types';

describe('TeachingStructureCard — Shift Percentage Rounding Guard (BUG-13)', () => {
    afterEach(() => {
        useScheduleStore.setState({ metrics: null });
    });

    it('never assigns -0.1% or +0.1% rounding diff to a zero-session shift like evening', () => {
        // 1/16 = 6.25 -> 6.3, 15/16 = 93.75 -> 93.8, raw sum = 100.1, diff = -0.1
        const mockMetrics: Metrics = {
            totalWeeks: 4,
            totalHours: 32,
            totalSessions: 16,
            totalCourses: 2,
            totalGroups: 2,
            totalRooms: 2,
            busiestDay: { day: 'Monday', hours: 10 },
            busiestWeek: { week: 1, hours: 10, range: '07/09/2026 - 13/09/2026' },
            hoursByDay: {},
            hoursByWeek: {},
            typeDistribution: { [CourseType.LT]: 32, [CourseType.TH]: 0 },
            shiftStats: {
                morning: { sessions: 1, hours: 2 },
                afternoon: { sessions: 15, hours: 30 },
                evening: { sessions: 0, hours: 0 },
            },
            topRooms: [],
            classDistribution: [],
            subjectDistribution: [],
            coTeachers: [],
            totalConflicts: 0,
            warnings: [],
            conclusions: [],
            peakWeekHeatmap: [],
            peakWeekShiftStats: { morning: 1, afternoon: 15, evening: 0 },
            heatmapData: [],
        };

        useScheduleStore.setState({ metrics: mockMetrics });
        render(<TeachingStructureCard />);

        expect(screen.queryByText(/-0\.1%/)).toBeNull();
        expect(screen.getByText('0.0%')).toBeDefined();
        expect(screen.getByText('6.3%')).toBeDefined();
        expect(screen.getByText('93.7%')).toBeDefined();
    });
});
