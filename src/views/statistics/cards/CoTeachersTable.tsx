/**
 * CoTeachersTable — Co-teacher list (Grouped by Teacher)
 * Displays co-teachers with their detailed class information and total periods.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import { useScheduleStore } from '@/core/stores';

const CoTeachersTable: React.FC = () => {
    const { t } = useTranslation();
    const metrics = useScheduleStore((s) => s.metrics);
    const abbreviations = useScheduleStore((s) => s.abbreviations);

    const sortedCoTeachers = React.useMemo(() => {
        if (!metrics) return [];
        return metrics.coTeachers.map((ct) => ({
            ...ct,
            details: [...ct.details].sort((a, b) => {
                const sA = (abbreviations[a.subject] || a.subject).localeCompare(abbreviations[b.subject] || b.subject);
                if (sA !== 0) return sA;
                const cA = a.class.localeCompare(b.class);
                if (cA !== 0) return cA;
                return a.group.localeCompare(b.group);
            }),
        }));
    }, [metrics, abbreviations]);

    if (!metrics || sortedCoTeachers.length === 0) return null;

    return (
        <div className="bg-surface rounded-container border border-border overflow-hidden flex flex-col">
            <div className="p-4 md:p-5 border-b border-border">
                <h2 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                    <Users size={16} className="text-brand shrink-0" /> {t('stats.coTeachers.title')}
                </h2>
            </div>

            {/* Mobile View */}
            <div className="md:hidden divide-y divide-border">
                {sortedCoTeachers.map((ct, i) => (
                    <div key={`${ct.name}-${i}`} className="p-4 flex flex-col gap-2">
                        <div className="flex justify-between items-center gap-2">
                            <span className="text-sm font-semibold text-text-primary truncate">
                                {ct.name}
                            </span>
                            <span className="text-sm font-bold font-num tabular-nums text-text-primary shrink-0">
                                {ct.periods}
                            </span>
                        </div>
                        <div className="space-y-2 pl-3 border-l-2 border-border">
                            {ct.details.map((detail, idx) => {
                                const subjectName = abbreviations[detail.subject] || detail.subject;
                                return (
                                    <div key={idx} className="flex flex-col gap-0.5">
                                        <div className="flex justify-between items-center gap-2 text-xs">
                                            <span className="font-medium text-text-secondary leading-snug truncate">
                                                {subjectName}
                                            </span>
                                            {ct.details.length > 1 && (
                                                <span className="text-xs font-semibold font-num tabular-nums text-text-muted shrink-0">
                                                    {detail.periods}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-text-muted truncate">
                                            {detail.class}
                                            {detail.group && ` • ${detail.group}`}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop View */}
            <div
                className="hidden md:block overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label={t('stats.coTeachers.title')}
            >
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-surface-subtle border-b border-border">
                        <tr>
                            <th className="pl-6 pr-2 py-3 font-semibold text-xs uppercase text-text-secondary tracking-wider w-10 text-center">
                                #
                            </th>
                            <th className="px-4 py-3 font-semibold text-xs uppercase text-text-secondary tracking-wider">
                                {t('stats.coTeachers.teacher')}
                            </th>
                            <th className="px-4 py-3 font-semibold text-xs uppercase text-text-secondary tracking-wider">
                                {t('stats.coTeachers.classDetail')}
                            </th>
                            <th className="pl-4 pr-6 py-3 font-semibold text-xs uppercase text-text-secondary tracking-wider text-right w-20">
                                {t('stats.coTeachers.total')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {sortedCoTeachers.map((ct, i) => (
                            <tr
                                key={`${ct.name}-${i}`}
                                className="hover:bg-surface-subtle/50 transition-colors"
                            >
                                <td className="pl-6 pr-2 py-4 text-center text-xs font-medium text-text-muted font-num align-top">
                                    {i + 1}
                                </td>
                                <td className="px-4 py-4 font-semibold text-sm text-text-primary align-top whitespace-nowrap">
                                    {ct.name}
                                </td>
                                <td className="px-4 py-4 align-top">
                                    <div className="space-y-1.5">
                                        {ct.details.map((detail, idx) => {
                                            const subjectName = abbreviations[detail.subject] || detail.subject;
                                            const classGroup = detail.group
                                                ? `${detail.class} - ${detail.group}`
                                                : detail.class;
                                            return (
                                                <div
                                                    key={idx}
                                                    className="flex items-baseline text-xs text-text-secondary leading-relaxed"
                                                >
                                                    <span className="font-medium text-text-primary">
                                                        {subjectName}
                                                    </span>
                                                    <span className="mx-2 text-border-strong">–</span>
                                                    <span>{classGroup}</span>
                                                    {ct.details.length > 1 && (
                                                        <span className="ml-auto pl-4 text-xs font-semibold text-text-muted font-num tabular-nums">
                                                            {detail.periods}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </td>
                                <td className="pl-4 pr-6 py-4 text-right align-top">
                                    <span className="font-bold text-text-primary text-sm font-num tabular-nums">
                                        {ct.periods}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default React.memo(CoTeachersTable);
