/**
 * FilterBar — Composite
 * Search + filter dropdown controls for schedule views (Design System vNext).
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import type { FilterState } from '@/core/schedule/schedule.utils';

interface FilterBarProps {
    filters: FilterState;
    onChange: (filters: FilterState) => void;
    uniqueRooms: string[];
    uniqueTeachers: string[];
    uniqueClasses: string[];
}

const selectClass =
    'min-h-[44px] md:min-h-[38px] px-3 bg-surface-subtle border border-border rounded-control text-xs font-medium text-text-primary outline-none focus:border-brand focus-visible:ring-2 focus-visible:ring-focus transition-colors duration-150 appearance-none cursor-pointer flex-1';

const FilterBar: React.FC<FilterBarProps> = ({ filters, onChange, uniqueRooms, uniqueTeachers, uniqueClasses }) => {
    const { t } = useTranslation();
    const hasActive = filters.search || filters.className || filters.room || filters.teacher;
    const reset = () => onChange({ search: '', className: '', room: '', teacher: '', sessionTime: '' });

    return (
        <div className="bg-surface p-3 md:p-4 rounded-container border border-border flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
            {/* Search Input */}
            <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={16} />
                <input
                    type="text"
                    aria-label={t('filter.searchPlaceholder', 'Tìm kiếm học phần, phòng, lớp...')}
                    placeholder={t('filter.searchPlaceholder')}
                    value={filters.search}
                    onChange={(e) => onChange({ ...filters, search: e.target.value })}
                    className="w-full pl-9 pr-4 min-h-[44px] md:min-h-[38px] bg-surface-subtle border border-border rounded-control text-xs text-text-primary placeholder:text-text-muted focus:border-brand focus-visible:ring-2 focus-visible:ring-focus outline-none transition-colors duration-150"
                />
            </div>

            {/* Dropdowns */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:flex flex-1 gap-2 items-center">
                <select
                    aria-label={t('filter.allClasses', 'Lọc theo lớp học')}
                    value={filters.className}
                    onChange={(e) => onChange({ ...filters, className: e.target.value })}
                    className={selectClass}
                >
                    <option value="">{t('filter.allClasses')}</option>
                    {uniqueClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                    aria-label={t('filter.allRooms', 'Lọc theo phòng học')}
                    value={filters.room}
                    onChange={(e) => onChange({ ...filters, room: e.target.value })}
                    className={selectClass}
                >
                    <option value="">{t('filter.allRooms')}</option>
                    {uniqueRooms.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>

                <select
                    aria-label={t('filter.allTeachers', 'Lọc theo giảng viên')}
                    value={filters.teacher}
                    onChange={(e) => onChange({ ...filters, teacher: e.target.value })}
                    className={`${selectClass} md:min-w-[150px]`}
                >
                    <option value="">{t('filter.allTeachers')}</option>
                    {uniqueTeachers.map((te) => <option key={te} value={te}>{te}</option>)}
                </select>

                {hasActive && (
                    <button
                        type="button"
                        onClick={reset}
                        aria-label={t('filter.clear', 'Xóa bộ lọc')}
                        className="min-h-[44px] md:min-h-[38px] min-w-[44px] md:min-w-[38px] px-3 flex items-center justify-center text-danger bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] rounded-control transition-colors duration-150 cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                        title={t('filter.clear')}
                    >
                        <X size={16} />
                    </button>
                )}
            </div>
        </div>
    );
};

export default React.memo(FilterBar);
