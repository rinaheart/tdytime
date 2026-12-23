import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    Trash2,
    CalendarCheck,
    CheckCircle2,
    ChevronDown,
} from 'lucide-react';
import { useExamStore, useScheduleStore, useUIStore } from '@/core/stores';
import ConfirmModal from '@/ui/primitives/ConfirmModal';
import { getExamStatus } from '@/core/exam/exam.parser';
import type { ExamSession } from '@/core/exam/exam.types';
import { LazyRender } from '@/ui/LazyRender';
import { useCalculatedTime } from '@/core/hooks/useCalculatedTime';
import { EmptyState } from '@/ui/composites';

interface ExamSessionWithStatus extends ExamSession {
    status: 'upcoming' | 'ongoing' | 'past';
    globalIndex: number;
}

type ShiftKey = 'morning' | 'afternoon' | 'evening';
const SHIFT_KEYS: readonly ShiftKey[] = ['morning', 'afternoon', 'evening'];

function formatDateStrFromTs(ts: number): string {
    const dt = new Date(ts);
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${dt.getFullYear()}`;
}

function normalizeDateStr(dateStr: string): string {
    const parts = dateStr.trim().split('/');
    if (parts.length !== 3) return dateStr.trim();
    return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
}

function buildMetaParts(session: ExamSession): string[] {
    const parts: string[] = [];
    if (session.duration > 0) parts.push(`${session.duration}'`);
    if (session.format?.trim()) parts.push(session.format.trim());
    if (session.role?.trim()) parts.push(session.role.trim());
    return parts;
}

const ExamRow = React.memo(function ExamRow({
    session,
    isNext,
    globalIndex,
}: {
    session: ExamSessionWithStatus;
    isNext: boolean;
    globalIndex: number;
}) {
    const { t } = useTranslation();
    const isOngoing = session.status === 'ongoing';
    const highlightBadge = isNext || isOngoing;
    const metaParts = buildMetaParts(session);
    const idxStr = String(globalIndex).padStart(2, '0');

    return (
        <article className="flex items-start gap-2.5 py-2.5">
            {/* Compact STT / Live Indicator */}
            <div className="w-6 h-6 shrink-0 flex items-center justify-center mt-0.5">
                {highlightBadge ? (
                    <span
                        className={`relative w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] font-num tabular-nums ${
                            isOngoing
                                ? 'bg-brand-action text-brand-on-action ring-2 ring-brand ring-offset-2 ring-offset-surface'
                                : 'bg-brand-subtle text-brand border border-brand-200 dark:border-brand-400/30'
                        }`}
                    >
                        {idxStr}
                        {isOngoing && (
                            <>
                                <span
                                    aria-hidden="true"
                                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-danger border border-surface"
                                />
                                <span className="sr-only">{t('exam.ongoing', 'Đang diễn ra')}</span>
                            </>
                        )}
                        {!isOngoing && (
                            <span className="sr-only">{t('exam.upcoming', 'Sắp tới')}</span>
                        )}
                    </span>
                ) : (
                    <span className="text-xs font-bold text-text-secondary font-num tabular-nums">
                        {idxStr}
                    </span>
                )}
            </div>

            {/* Course Name + Full Detailed Metadata (always visible on mobile & desktop) */}
            <div className="flex-1 min-w-0">
                <p
                    className="text-sm font-semibold text-text-primary leading-snug line-clamp-2 break-words"
                    title={session.courseName}
                >
                    {session.courseName}
                </p>
                {metaParts.length > 0 && (
                    <p className="mt-0.5 text-xs text-text-secondary leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        {metaParts.map((part, idx) => (
                            <React.Fragment key={`${part}-${idx}`}>
                                {idx > 0 && (
                                    <span aria-hidden="true" className="text-text-muted">
                                        ·
                                    </span>
                                )}
                                <span className={idx === 0 && session.duration > 0 ? 'font-num font-semibold' : ''}>
                                    {part}
                                </span>
                            </React.Fragment>
                        ))}
                    </p>
                )}
            </div>

            {/* Right-Aligned Time & Room */}
            <div className="shrink-0 text-right pl-1 max-w-[120px] sm:max-w-[160px]">
                <div
                    className={`font-bold font-mono tabular-nums text-[13px] leading-tight ${
                        isOngoing ? 'text-brand' : 'text-text-primary'
                    }`}
                >
                    {session.timeStr}
                </div>
                <div
                    className="text-[13px] font-bold text-brand leading-tight mt-0.5 truncate"
                    title={session.room}
                >
                    {session.room}
                </div>
            </div>
        </article>
    );
});

const CompletedExamRow = React.memo(function CompletedExamRow({
    session,
}: {
    session: ExamSessionWithStatus;
}) {
    const metaParts = buildMetaParts(session);

    return (
        <div className="flex items-start gap-2.5 py-2 text-sm">
            <span className="w-6 shrink-0 text-center text-xs font-bold text-text-secondary font-num tabular-nums pt-0.5">
                {String(session.globalIndex).padStart(2, '0')}
            </span>
            <div className="flex-1 min-w-0">
                <p
                    className="text-[13px] font-medium text-text-secondary leading-snug truncate"
                    title={session.courseName}
                >
                    {session.courseName}
                </p>
                {metaParts.length > 0 && (
                    <p className="text-[11px] text-text-secondary leading-snug truncate mt-0.5">
                        {metaParts.join(' · ')}
                    </p>
                )}
            </div>
            <div className="shrink-0 text-right pl-1 max-w-[110px] sm:max-w-[150px]">
                <div className="font-bold font-mono tabular-nums text-xs text-text-secondary leading-tight">
                    {session.timeStr}
                </div>
                <div
                    className="text-[11px] font-bold text-text-secondary leading-tight mt-0.5 truncate"
                    title={session.room}
                >
                    {session.room}
                </div>
            </div>
        </div>
    );
});

const ExamView: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const examData = useExamStore((s) => s.data);
    const clearExamData = useExamStore((s) => s.clearExamData);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const currentTimeTs = useCalculatedTime(10000).getTime();

    const isEmpty = !examData || examData.sessions.length === 0;
    const { sessions = [] } = examData || {};
    const todayDateStr = useMemo(() => formatDateStrFromTs(currentTimeTs), [currentTimeTs]);

    const sessionsWithStatus = useMemo(() => {
        return [...sessions]
            .sort((a, b) => a.startTime - b.startTime)
            .map((s, idx) => ({
                ...s,
                status: getExamStatus(s.startTime, s.endTime, currentTimeTs),
                globalIndex: idx + 1,
            }));
    }, [sessions, currentTimeTs]);

    const total = sessions.length;
    const activeSessions = useMemo(
        () => sessionsWithStatus.filter((s) => s.status !== 'past'),
        [sessionsWithStatus],
    );
    const completedSessions = useMemo(
        () => sessionsWithStatus.filter((s) => s.status === 'past'),
        [sessionsWithStatus],
    );
    const nextExam = activeSessions[0];
    const isAllDone = completedSessions.length === total && total > 0;
    const ongoingCount = useMemo(
        () => activeSessions.filter((s) => s.status === 'ongoing').length,
        [activeSessions],
    );

    const getDayName = (dateStr: string) => {
        const [d, m, y] = dateStr.split('/').map(Number);
        const date = new Date(y, m - 1, d);
        const dayIdx = date.getDay() === 0 ? 6 : date.getDay() - 1;
        return t(`days.${dayIdx}`);
    };

    const getPeriod = (timeStr: string): ShiftKey => {
        const hour = parseInt(timeStr.split(':')[0], 10);
        if (hour < 12) return 'morning';
        if (hour < 17) return 'afternoon';
        return 'evening';
    };

    const tableGroups = activeSessions.reduce(
        (acc, session) => {
            const group = acc.find((g) => g.dateStr === session.dateStr);
            const period = getPeriod(session.timeStr);
            if (group) {
                group[period].push(session);
            } else {
                acc.push({
                    dateStr: session.dateStr,
                    dayName: getDayName(session.dateStr),
                    isToday: normalizeDateStr(session.dateStr) === todayDateStr,
                    morning: period === 'morning' ? [session] : [],
                    afternoon: period === 'afternoon' ? [session] : [],
                    evening: period === 'evening' ? [session] : [],
                });
            }
            return acc;
        },
        [] as Array<{
            dateStr: string;
            dayName: string;
            isToday: boolean;
            morning: ExamSessionWithStatus[];
            afternoon: ExamSessionWithStatus[];
            evening: ExamSessionWithStatus[];
        }>,
    );

    const completedGroups = completedSessions.reduce(
        (acc, session) => {
            const group = acc.find((g) => g.dateStr === session.dateStr);
            if (group) {
                group.sessions.push(session);
            } else {
                acc.push({
                    dateStr: session.dateStr,
                    dayName: getDayName(session.dateStr),
                    sessions: [session],
                });
            }
            return acc;
        },
        [] as Array<{
            dateStr: string;
            dayName: string;
            sessions: ExamSessionWithStatus[];
        }>,
    );

    const upcomingOnlyCount = activeSessions.length - ongoingCount;

    return (
        <div className="max-w-3xl mx-auto pb-6 animate-in fade-in duration-300">
            <ExamHeader
                hasData={!isEmpty}
                onClear={() => setIsModalOpen(true)}
            />

            {isEmpty ? (
                <div className="mt-6">
                    <EmptyState type="NO_DATA" />
                </div>
            ) : (
                <>
                    {/* Compact Summary Strip */}
                    <div className="px-2 mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                            {isAllDone
                                ? t('exam.summaryDone', {
                                      defaultValue: `✓ ${total} buổi — Hoàn thành`,
                                      total,
                                  })
                                : t('exam.summaryActive', {
                                      defaultValue: `${total} buổi coi thi`,
                                      total,
                                      done: completedSessions.length,
                                  })}
                        </h2>
                        {!isAllDone && activeSessions.length > 0 && (
                            <p className="text-xs font-medium text-text-secondary font-num tabular-nums flex items-center gap-1.5">
                                {ongoingCount > 0 && (
                                    <span className="font-semibold text-brand">
                                        {t('exam.liveCount', {
                                            defaultValue: `${ongoingCount} đang diễn ra`,
                                            count: ongoingCount,
                                        })}
                                    </span>
                                )}
                                {ongoingCount > 0 && upcomingOnlyCount > 0 && (
                                    <span aria-hidden="true" className="text-text-muted">
                                        ·
                                    </span>
                                )}
                                {(ongoingCount === 0 || upcomingOnlyCount > 0) && (
                                    <span>
                                        {t('exam.pendingCount', {
                                            defaultValue: `${upcomingOnlyCount} sắp tới`,
                                            count: ongoingCount > 0 ? upcomingOnlyCount : activeSessions.length,
                                        })}
                                    </span>
                                )}
                            </p>
                        )}
                    </div>

                    {/* Active Upcoming / Ongoing Exams — Detailed Compact Table */}
                    {tableGroups.length > 0 && (
                        <div className="bg-surface border border-border rounded-container overflow-hidden mx-2">
                            {tableGroups.map((group, gIdx) => {
                                const activeShifts = SHIFT_KEYS.filter(
                                    (key) => group[key].length > 0,
                                );
                                const isSingleShift = activeShifts.length === 1;

                                return (
                                    <LazyRender
                                        key={group.dateStr}
                                        placeholderHeight={88}
                                        rootMargin="1000px"
                                    >
                                        <section className={gIdx > 0 ? 'border-t border-border' : ''}>
                                            <div className="px-3.5 py-2 bg-surface-subtle border-b border-border flex items-center justify-between gap-2">
                                                <h3 className="text-[13px] font-bold text-text-primary leading-tight flex items-center gap-1.5 min-w-0">
                                                    <span className="truncate">
                                                        {group.dayName}, {group.dateStr}
                                                    </span>
                                                    {group.isToday && (
                                                        <>
                                                            <span aria-hidden="true" className="text-text-secondary shrink-0">
                                                                ·
                                                            </span>
                                                            <span className="text-[11px] font-bold text-brand shrink-0">
                                                                {t('nav.today', 'Hôm nay')}
                                                            </span>
                                                        </>
                                                    )}
                                                </h3>
                                                {isSingleShift && (
                                                    <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary shrink-0">
                                                        {t(`shifts.${activeShifts[0]}`)}
                                                    </span>
                                                )}
                                            </div>

                                            {isSingleShift ? (
                                                <div className="px-3.5 divide-y divide-border/70">
                                                    {group[activeShifts[0]].map((s) => (
                                                        <ExamRow
                                                            key={s.id}
                                                            session={s}
                                                            isNext={s.id === nextExam?.id}
                                                            globalIndex={s.globalIndex}
                                                        />
                                                    ))}
                                                </div>
                                            ) : (
                                                activeShifts.map((periodKey, pIdx) => (
                                                    <div key={periodKey} className="px-3.5">
                                                        <div
                                                            className={`flex items-center gap-2.5 pb-0.5 ${
                                                                pIdx > 0 ? 'pt-2 border-t border-border/70' : 'pt-2'
                                                            }`}
                                                        >
                                                            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary whitespace-nowrap">
                                                                {t(`shifts.${periodKey}`)}
                                                            </span>
                                                            <div className="h-px flex-1 bg-border" />
                                                        </div>
                                                        <div className="divide-y divide-border/70">
                                                            {group[periodKey].map((s) => (
                                                                <ExamRow
                                                                    key={s.id}
                                                                    session={s}
                                                                    isNext={s.id === nextExam?.id}
                                                                    globalIndex={s.globalIndex}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </section>
                                    </LazyRender>
                                );
                            })}
                        </div>
                    )}

                    {/* Completed Exams — Collapsible Neutral Container */}
                    {completedSessions.length > 0 && (
                        <div className="bg-surface-subtle border border-border rounded-container p-3.5 sm:p-4 mt-4 mx-2">
                            <details className="group" open={completedSessions.length < 5}>
                                <summary className="list-none flex items-center justify-between cursor-pointer rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
                                    <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                                        {t('common.completedItem')} ({completedSessions.length})
                                    </h3>
                                    <ChevronDown
                                        size={14}
                                        className="text-text-secondary group-open:rotate-180 transition-transform duration-200"
                                        aria-hidden="true"
                                    />
                                </summary>
                                <div className="mt-3 pt-2.5 border-t border-border space-y-3 animate-in fade-in duration-200">
                                    {completedGroups.map((group) => (
                                        <div key={group.dateStr}>
                                            <h4 className="text-xs font-bold text-text-secondary mb-1">
                                                {group.dayName}, {group.dateStr}
                                            </h4>
                                            <div className="divide-y divide-border/70">
                                                {group.sessions.map((s) => (
                                                    <CompletedExamRow key={s.id} session={s} />
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </details>
                        </div>
                    )}

                    {/* All Completed State */}
                    {isAllDone && (
                        <div className="text-center py-10 flex flex-col items-center">
                            <div className="w-11 h-11 rounded-full bg-[var(--status-success-bg)] text-success border border-[var(--status-success-border)] flex items-center justify-center mb-3">
                                <CheckCircle2 size={22} strokeWidth={1.75} aria-hidden="true" />
                            </div>
                            <h3 className="text-base font-bold text-text-primary">
                                {t('exam.celebrationTitle', 'Chúc mừng!')}
                            </h3>
                            <p className="text-sm text-text-secondary mt-1">
                                {t(
                                    'exam.celebrationDesc',
                                    'Bạn đã hoàn thành tất cả các buổi coi thi.',
                                )}
                            </p>
                        </div>
                    )}
                </>
            )}

            <ConfirmModal
                isOpen={isModalOpen}
                title={t('exam.confirmClearTitle')}
                description={t('exam.confirmClearDesc')}
                confirmText={t('common.delete')}
                isDanger={true}
                onConfirm={() => {
                    clearExamData();
                    const hasSchedule = !!useScheduleStore.getState().data;
                    useUIStore.getState().setToast(t('exam.toast.deleted'));
                    setIsModalOpen(false);
                    navigate(hasSchedule ? '/today' : '/', { replace: true });
                }}
                onCancel={() => setIsModalOpen(false)}
            />
        </div>
    );
};

/**
 * ExamHeader — Minimalist header with title, lecturer name, and two-step clear action.
 */
const ExamHeader: React.FC<{
    hasData: boolean;
    onClear: () => void;
}> = ({ hasData, onClear }) => {
    const { t } = useTranslation();
    const teacherName = useExamStore((s) => s.data)?.teacherName || '';
    const [confirmDelete, setConfirmDelete] = useState(false);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        if (confirmDelete) timer = setTimeout(() => setConfirmDelete(false), 3000);
        return () => clearTimeout(timer);
    }, [confirmDelete]);

    return (
        <header className="px-2 pt-1 pb-4 flex justify-between items-start gap-3">
            <div className="flex flex-col gap-0.5 select-none min-w-0">
                <h1 className="text-[22px] md:text-2xl font-bold text-text-primary tracking-tight flex items-center gap-2">
                    <CalendarCheck size={21} strokeWidth={1.75} className="text-brand shrink-0" aria-hidden="true" />
                    <span className="truncate">{t('exam.title', 'Lịch coi thi')}</span>
                </h1>
                {teacherName && (
                    <p className="text-xs sm:text-sm font-medium text-text-secondary tracking-tight truncate">
                        {teacherName}
                    </p>
                )}
            </div>

            {hasData && (
                <button
                    type="button"
                    onClick={() => {
                        if (confirmDelete) onClear();
                        else setConfirmDelete(true);
                    }}
                    aria-label={
                        confirmDelete
                            ? t('settings.dangerZone.confirmButton', 'Xác nhận xóa dữ liệu thi')
                            : t('exam.clearData', 'Xóa dữ liệu thi')
                    }
                    className={`w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-control transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                        confirmDelete
                            ? 'text-white bg-danger hover:opacity-90'
                            : 'text-text-secondary hover:text-danger hover:bg-[var(--status-danger-bg)]'
                    }`}
                    title={t('exam.clearData', 'Xóa dữ liệu thi')}
                >
                    <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                </button>
            )}
        </header>
    );
};

export default ExamView;
