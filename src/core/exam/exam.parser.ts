/**
 * Exam Schedule Parser — TdyTime v2
 * Parses TSV exam schedule text and computes live status.
 */

import type { ExamSession } from './exam.types';

// Module-scope precompiled Regular Expressions
const LEADING_DOTS_REGEX = /^\.+/;
const TIME_H_REGEX = /[gGhH]/;
const LINE_SPLIT_REGEX = /\r?\n/;
const SLASH_GLOBAL_REGEX = /\//g;

/**
 * getExamStatus — Determine status based on current time
 * No polling, calculated on render.
 */
export const getExamStatus = (
    startTime: number,
    endTime: number,
    now: number = Date.now(),
): 'upcoming' | 'ongoing' | 'past' => {
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || !Number.isFinite(now)) {
        return 'upcoming';
    }
    if (now < startTime) return 'upcoming';
    if (now > endTime) return 'past';
    return 'ongoing';
};

/**
 * Sanitize Room Name
 * Removes leading dots (e.g., .K.301 -> K.301)
 */
export const sanitizeRoom = (room: string): string => {
    return room.trim().replace(LEADING_DOTS_REGEX, '');
};

/**
 * Normalize Time String
 * Converts "13g30" to "13:30"
 */
export const normalizeTime = (time: string): string => {
    return time.trim().replace(TIME_H_REGEX, ':');
};

/**
 * Parse date and time to Unix timestamp.
 * Strictly validates DD/MM/YYYY and HH:mm ranges and calendar overflow, returning NaN if invalid.
 */
export const toTimestamp = (dateStr: string, timeStr: string): number => {
    const dateMatch = dateStr.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const timeMatch = normalizeTime(timeStr).match(/^(\d{1,2}):(\d{2})$/);
    if (!dateMatch || !timeMatch) return Number.NaN;

    const d = Number(dateMatch[1]);
    const m = Number(dateMatch[2]);
    const y = Number(dateMatch[3]);
    const hh = Number(timeMatch[1]);
    const mm = Number(timeMatch[2]);

    if (m < 1 || m > 12 || d < 1 || d > 31 || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
        return Number.NaN;
    }

    const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
        return Number.NaN;
    }

    return dt.getTime();
};

/**
 * parseExamText — Parser for TSV (tab-separated) exam data
 * Detects headers and returns list of sessions.
 */
export const parseExamText = (text: string): ExamSession[] => {
    const lines = text.trim().split(LINE_SPLIT_REGEX);
    if (lines.length < 2) return [];
    const header = lines[0].toLowerCase();
    if (!header.includes('mã học phần') || !header.includes('hình thức thi')) return [];

    const sessions: ExamSession[] = [];
    lines.slice(1).forEach((row, rowIdx) => {
        const cols = row.split('\t').map((c) => c.trim());
        if (cols.length < 8) return;
        const courseCode = cols[1];
        const courseName = cols[2];
        const room = sanitizeRoom(cols[3]);
        const format = cols[4];
        const dateStr = cols[5];
        const timeStr = normalizeTime(cols[6]);
        const parsedDuration = parseInt(cols[7], 10);
        const duration = Number.isFinite(parsedDuration) && parsedDuration >= 0 ? parsedDuration : 0;
        const role = cols[8] || '';

        if (!courseCode || !dateStr || !timeStr) return;

        const startTime = toTimestamp(dateStr, timeStr);
        if (!Number.isFinite(startTime)) return;
        const endTime = startTime + duration * 60000;

        const timeKey = timeStr.replace(/:/g, '');
        const roomKey = room.replace(/\s+/g, '') || 'noroom';

        sessions.push({
            id: `${courseCode}_${dateStr.replace(SLASH_GLOBAL_REGEX, '')}_${timeKey}_${roomKey}_${rowIdx}`,
            courseCode,
            courseName,
            room,
            format,
            dateStr,
            timeStr,
            duration,
            role,
            startTime,
            endTime,
        });
    });

    return sessions.sort((a, b) => a.startTime - b.startTime);
};
