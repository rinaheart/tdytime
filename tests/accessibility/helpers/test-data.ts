import type { Page } from '@playwright/test';
import { STORAGE_KEYS } from '../../../src/core/config/constants';
import type { ExamData } from '../../../src/core/exam/exam.types';
import type { ScheduleData } from '../../../src/core/schedule/schedule.types';
import type { ScheduleDiffReport } from '../../../src/core/schedule/schedule.diff';

export interface SeedOptions {
    theme?: 'light' | 'dark';
    language?: 'vi' | 'en';
    schedule?: ScheduleData | null;
    exam?: ExamData | null;
    lastScheduleDiff?: ScheduleDiffReport | null;
    endingSoonThreshold?: 0 | 1 | 2 | 3;
}

export async function seedAppStorage(page: Page, options: SeedOptions = {}): Promise<void> {
    const {
        theme = 'light',
        language = 'vi',
        schedule = null,
        exam = null,
        lastScheduleDiff = null,
        endingSoonThreshold = 3,
    } = options;

    const entries: Record<string, string> = {
        [STORAGE_KEYS.colorTheme]: theme,
        [STORAGE_KEYS.language]: language,
        [STORAGE_KEYS.endingSoonThreshold]: String(endingSoonThreshold),
        [STORAGE_KEYS.installPromptDismissed]: 'true',
    };

    if (schedule) {
        entries[STORAGE_KEYS.activeSchedule] = JSON.stringify(schedule);
        if (schedule.abbreviations) {
            entries[STORAGE_KEYS.abbreviations] = JSON.stringify(schedule.abbreviations);
        }
    }

    if (exam) {
        entries[STORAGE_KEYS.examStorage] = JSON.stringify({
            state: {
                data: exam,
                isInitialized: true,
            },
            version: 0,
        });
    }

    if (lastScheduleDiff) {
        entries[STORAGE_KEYS.lastScheduleDiff] = JSON.stringify(lastScheduleDiff);
    }

    await page.addInitScript((seedMap: Record<string, string>) => {
        window.localStorage.clear();
        for (const [key, value] of Object.entries(seedMap)) {
            window.localStorage.setItem(key, value);
        }
    }, entries);
}
