/**
 * Academic Calendar Domain Types — TdyTime (Hub-Ready Schema v1.0)
 * Designed for zero-refactor extraction to `tdy-calendar-hub`.
 */

export interface AcademicHoliday {
    readonly id: string;
    /** ISO calendar date: YYYY-MM-DD */
    readonly dateIso: string;
    readonly nameVi: string;
    readonly nameEn: string;
    readonly shortVi: string;
    readonly shortEn: string;
    readonly isCompensatory: boolean;
    readonly noteVi?: string;
    readonly noteEn?: string;
}

export type AcademicMilestoneType =
    | 'exam'
    | 'graduation_practicum'
    | 'tet'
    | 'summer';

export interface AcademicMilestone {
    readonly id: string;
    readonly type: AcademicMilestoneType;
    /** Inclusive KHDT week range (1..52) */
    readonly startWeek: number;
    readonly endWeek: number;
    /** Monday of startWeek (YYYY-MM-DD) */
    readonly startIso: string;
    /** Friday of endWeek per official KHDT sheet (YYYY-MM-DD) */
    readonly endIso: string;
    /** Sunday of endWeek for full Mon–Sun calendar coverage (YYYY-MM-DD) */
    readonly sundayIso: string;
    readonly cohortLabelVi: string;
    readonly cohortLabelEn: string;
    readonly titleVi: string;
    readonly titleEn: string;
    readonly shortVi: string;
    readonly shortEn: string;
}

export interface AcademicCalendarDataset {
    readonly schemaVersion: '1.0';
    readonly academicYear: '2026-2027';
    readonly updatedAt: string;
    readonly holidays: readonly AcademicHoliday[];
    readonly milestones: readonly AcademicMilestone[];
}
