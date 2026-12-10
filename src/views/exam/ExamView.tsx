import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
    Play,
    LayoutList,
    Trash2,
    TableProperties,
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

const STT_COL_CLASS =
    'w-7 h-7 shrink-0 flex items-center justify-center transition-all duration-500';
const TIME_COL_CLASS =
    'w-[60px] text-right shrink-0 font-bold font-mono tabular-nums text-[13px] leading-none';
const RIGHT_COL_CLASS = 'w-[60px] shrink-0 flex flex-col items-end gap-0.5';

const ExamRow = React.memo(function ExamRow({
    session,
    viewMode,
    isNext,
    globalIndex,
}: {
    session: ExamSessionWithStatus;
    viewMode: 'table' | 'table-detailed';
    isNext: boolean;
    globalIndex: number;
}) {
    const isOngoing = session.status === 'ongoing';
    return (
        <div
            className={`flex flex-col py-2.5 min-h-[52px] ${
                session.status === 'past' ? 'opacity-50' : ''
            }`}
            role="article"
        >
            <div className="flex items-center gap-3">
                <div className={STT_COL_CLASS}>
                    {isNext ? (
                        <span
                            className={`relative w-7 h-7 rounded-full flex items-center justify-center font-bold text-[12px] font-num ${
                                isOngoing
                                    ? 'bg-brand-action text-brand-on-action animate-pulse ring-2 ring-brand ring-offset-2 ring-offset-surface'
                                    : 'bg-brand-subtle text-brand border border-brand-200 dark:border-brand-400/30'
                            }`}
                        >
                            {String(globalIndex).padStart(2, '0')}
                            {isOngoing && (
                                <>
                                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand border-2 border-surface z-10" />
                                    <span className="sr-only">Trạng thái: Đang thi</span>
                                </>
                            )}
                            {isNext && !isOngoing && (
                                <span className="sr-only">Trạng thái: Sắp diễn ra</span>
                            )}
                        </span>
                    ) : (
                        <span className="text-[12px] font-bold text-text-muted font-num">
                            {String(globalIndex).padStart(2, '0')}.
                        </span>
                    )}
                </div>
                <p
                    className={`flex-1 min-w-0 text-sm text-text-primary ${
                        viewMode === 'table-detailed'
                            ? 'font-semibold line-clamp-2 break-words leading-tight'
                            : 'font-medium truncate'
                    }`}
                    title={session.courseName}
                >
                    {session.courseName}
                </p>
                <div className={TIME_COL_CLASS}>
                    <span className={`font-bold ${isOngoing ? 'text-brand' : 'text-text-primary'}`}>
                        {session.timeStr}
                    </span>
                </div>
            </div>
            <div className="flex items-center gap-3 ml-10 -mt-0.5">
                <div className="flex-1 min-w-0 h-4 flex items-center">
                    {viewMode === 'table-detailed' && (
                        <p className="text-xs text-text-secondary flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
                            <span className="font-num font-semibold">{session.duration}&apos;</span>
                            <span className="hidden md:inline text-border-strong">•</span>
                            <span className="hidden md:inline normal-case lowercase">
                                {session.role}
                            </span>
                            <span className="hidden md:inline text-border-strong">•</span>
                            <span
                                className="hidden md:inline normal-case lowercase truncate"
                                title={session.format}
                            >
                                {session.format}
                            </span>
                        </p>
                    )}
                </div>
                <div className="w-[60px] text-right shrink-0">
                    <span className="text-sm font-bold text-brand leading-none">
                        {session.room}
                    </span>
                </div>
            </div>
        </div>
    );
});

const CompletedExamRow = React.memo(function CompletedExamRow({
    session,
}: {
    session: ExamSessionWithStatus;
}) {
    return (
        <div className="flex items-center gap-3 py-2 text-sm opacity-75 hover:opacity-100 transition-opacity">
            <div className="w-7 text-center shrink-0 text-xs font-bold text-text-muted font-num">
                {String(session.globalIndex).padStart(2, '0')}
            </div>
            <div className="flex-1 min-w-0">
                <span
                    className="font-medium text-text-secondary truncate block"
                    title={session.courseName}
                >
                    {session.courseName}
                </span>
            </div>
            <div className={RIGHT_COL_CLASS}>
                <span className={`${TIME_COL_CLASS} text-text-muted`}>{session.timeStr}</span>
                <span className="text-xs uppercase font-bold text-text-muted leading-none">
                    {session.room}
                </span>
            </div>
        </div>
    );
});

const ExamView: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const examData = useExamStore((s) => s.data);
    const clearExamData = useExamStore((s) => s.clearExamData);
    const [viewMode, setViewMode] = useState<'table' | 'table-detailed'>('table');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const currentTimeTs = useCalculatedTime(10000).getTime();

    const isEmpty = !examData || examData.sessions.length === 0;
    const { sessions = [] } = examData || {};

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
    const completedCount = sessionsWithStatus.filter((s) => s.status === 'past').length;
    const activeSessions = sessionsWithStatus.filter((s) => s.status !== 'past');
    const completedSessions = sessionsWithStatus.filter((s) => s.status === 'past');
    const nextExam = activeSessions[0];
    const isAllDone = completedCount === total && total > 0;
    const ongoingCount = sessionsWithStatus.filter((s) => s.status === 'ongoing').length;

    const getDayName = (dateStr: string) => {
        const [d, m, y] = dateStr.split('/').map(Number);
        const date = new Date(y, m - 1, d);
        const dayIdx = date.getDay() === 0 ? 6 : date.getDay() - 1;
        return t(`days.${dayIdx}`);
    };

    const getPeriod = (timeStr: string): 'morning' | 'afternoon' | 'evening' => {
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

    return (
        <div className="max-w-3xl mx-auto pb-6 animate-in fade-in duration-300">
            <ExamHeader
                viewMode={viewMode}
                onToggleView={() =>
                    setViewMode((prev) => (prev === 'table' ? 'table-detailed' : 'table'))
                }
                onClear={() => setIsModalOpen(true)}
            />

            <div className="mt-0">
                {isEmpty ? (
                    <div className="mt-8">
                        <EmptyState type="NO_DATA" />
                    </div>
                ) : (
                    <>
                        <div className="px-2 mb-4">
                            <div className="flex flex-wrap items-center justify-between gap-y-1">
                                <div className="flex items-center gap-2">
                                    <Play
                                        size={12}
                                        fill="currentColor"
                                        className={!isAllDone ? 'text-brand' : 'text-text-muted'}
                                    />
                                    <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                                        {isAllDone
                                            ? t('exam.summaryDone', {
                                                  defaultValue: `✓ ${total} buổi — Hoàn thành`,
                                                  total,
                                              })
                                            : t('exam.summaryActive', {
                                                  defaultValue: `${total} buổi coi thi`,
                                                  total,
                                                  done: completedCount,
                                              })}
                                    </h2>
                                </div>
                                {!isAllDone && activeSessions.length > 0 && (
                                    <div className="flex items-center gap-2 text-xs ml-auto">
                                        <span className="text-text-muted font-medium whitespace-nowrap">
                                            {ongoingCount > 0
                                                ? t('exam.liveCount', {
                                                      defaultValue: `${ongoingCount} đang diễn ra`,
                                                      count: ongoingCount,
                                                  })
                                                : t('exam.pendingCount', {
                                                      defaultValue: `${activeSessions.length} sắp tới`,
                                                      count: activeSessions.length,
                                                  })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {tableGroups.length > 0 && (
                            <div className="bg-surface border border-border rounded-container overflow-hidden mx-2">
                                {tableGroups.map((group, gIdx) => (
                                    <LazyRender
                                        key={group.dateStr}
                                        placeholderHeight={100}
                                        rootMargin="1000px"
                                    >
                                        <div className={gIdx > 0 ? 'border-t border-border' : ''}>
                                            <div className="px-4 py-3 bg-surface-subtle border-b border-border">
                                                <h3 className="text-base font-bold text-text-primary leading-tight">
                                                    {group.dayName}, {group.dateStr}
                                                </h3>
                                            </div>
                                            {(['morning', 'afternoon', 'evening'] as const).map(
                                                (periodKey) => {
                                                    const sessionsInPeriod = group[periodKey];
                                                    if (sessionsInPeriod.length === 0) return null;
                                                    return (
                                                        <div key={periodKey} className="px-4">
                                                            <div className="flex items-center gap-3 pt-3 pb-1">
                                                                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary whitespace-nowrap">
                                                                    {t(`shifts.${periodKey}`)}
                                                                </span>
                                                                <div className="h-px flex-1 bg-border" />
                                                            </div>
                                                            <div className="divide-y divide-border/70">
                                                                {sessionsInPeriod.map((s) => (
                                                                    <ExamRow
                                                                        key={s.id}
                                                                        session={s}
                                                                        viewMode={viewMode}
                                                                        isNext={s.id === nextExam?.id}
                                                                        globalIndex={s.globalIndex}
                                                                    />
                                                                ))}
                                                            </div>
                                                        </div>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </LazyRender>
                                ))}
                            </div>
                        )}

                        {completedSessions.length > 0 && (
                            <div className="bg-surface-subtle border border-border rounded-container p-5 mt-6 mx-2">
                                <details className="group" open={completedSessions.length < 5}>
                                    <summary className="list-none flex items-center justify-between cursor-pointer rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
                                        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                                            {t('common.completedItem')} ({completedSessions.length})
                                        </h3>
                                        <ChevronDown
                                            size={14}
                                            className="text-text-muted group-open:rotate-180 transition-transform duration-300"
                                        />
                                    </summary>
                                    <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                        {completedGroups.map((group) => (
                                            <div key={group.dateStr} className="mt-4 first:mt-0">
                                                <h4 className="text-xs font-bold text-text-secondary mb-2 mt-3 first:mt-0">
                                                    {group.dayName}, {group.dateStr}
                                                </h4>
                                                <div className="space-y-1">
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

                        {isAllDone && (
                            <div className="text-center py-12 flex flex-col items-center">
                                <div className="w-12 h-12 rounded-full bg-[var(--status-success-bg)] text-success border border-[var(--status-success-border)] flex items-center justify-center mb-4">
                                    <CheckCircle2 size={24} strokeWidth={1.75} />
                                </div>
                                <h3 className="text-lg font-bold text-text-primary">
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
            </div>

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
 * ExamHeader — Toggle between Standard and Detailed Table
 */
const ExamHeader: React.FC<{
    onClear: () => void;
    viewMode: 'table' | 'table-detailed';
    onToggleView: () => void;
}> = ({ onClear, viewMode, onToggleView }) => {
    const { t } = useTranslation();
    const teacherName = useExamStore((s) => s.data)?.teacherName || '';
    const [confirmDelete, setConfirmDelete] = useState(false);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        if (confirmDelete) timer = setTimeout(() => setConfirmDelete(false), 3000);
        return () => clearTimeout(timer);
    }, [confirmDelete]);

    return (
        <header className="px-2 pt-1 pb-6 flex justify-between items-start">
            <div className="flex flex-col gap-0.5 select-none">
                <h1 className="text-[22px] md:text-2xl font-semibold text-text-primary tracking-tight flex items-center gap-2">
                    <CalendarCheck size={22} strokeWidth={1.5} className="text-brand" />
                    {t('exam.title', 'Lịch coi thi')}
                </h1>
                {teacherName && (
                    <p className="text-sm font-medium text-text-secondary tracking-tight">
                        {teacherName}
                    </p>
                )}
            </div>
            <div className="flex items-center gap-2 mt-1">
                <button
                    type="button"
                    onClick={onToggleView}
                    aria-label={
                        viewMode === 'table'
                            ? t('exam.detailedView', 'Chế độ chi tiết')
                            : t('exam.compactView', 'Chế độ gọn')
                    }
                    className={`flex items-center gap-2 px-3 min-h-[38px] py-1.5 rounded-control border transition-colors active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                        viewMode === 'table-detailed'
                            ? 'bg-brand-subtle border-brand text-brand'
                            : 'bg-surface border-border text-text-secondary hover:border-border-strong hover:text-text-primary'
                    }`}
                    title={
                        viewMode === 'table'
                            ? t('exam.detailedView', 'Chế độ chi tiết')
                            : t('exam.compactView', 'Chế độ gọn')
                    }
                >
                    {viewMode === 'table' ? (
                        <LayoutList size={16} strokeWidth={2} />
                    ) : (
                        <TableProperties size={16} strokeWidth={2} />
                    )}
                    <span className="text-xs font-semibold uppercase tracking-wider hidden sm:inline">
                        {viewMode === 'table'
                            ? t('exam.detail', 'Chi tiết')
                            : t('exam.compact', 'Gọn')}
                    </span>
                </button>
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
                    className={`w-11 h-11 md:w-9 md:h-9 flex items-center justify-center rounded-control transition-colors duration-200 relative overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                        confirmDelete
                            ? 'text-white bg-red-600 hover:bg-red-700'
                            : 'text-text-muted hover:text-danger hover:bg-[var(--status-danger-bg)]'
                    }`}
                    title={t('exam.clearData', 'Xóa dữ liệu thi')}
                >
                    <Trash2 size={18} strokeWidth={1.5} />
                </button>
            </div>
        </header>
    );
};

export default ExamView;
