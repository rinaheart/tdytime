export type {
    AcademicHoliday,
    AcademicMilestone,
    AcademicMilestoneType,
    AcademicCalendarDataset,
} from './academicCalendar.types';

export { ACADEMIC_CALENDAR_2026_2027 } from './academicCalendar.2026_2027';

export {
    normalizeDateToIso,
    getHolidayForDate,
    getHolidaysInWeek,
    getMilestonesForWeek,
    getMilestonesForDate,
    formatIsoToDayMonth,
    isEnglishLanguage,
    getLocalizedHolidayName,
    getLocalizedHolidayShort,
    getLocalizedMilestoneTitle,
    getLocalizedMilestoneShort,
    formatWeekHolidaysSummary,
} from './academicCalendar.utils';
