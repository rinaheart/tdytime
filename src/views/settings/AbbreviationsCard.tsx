import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Type, RotateCcw, Save, Search, Wand2 } from 'lucide-react';
import { Card } from '@/ui/primitives/Card';
import { useUIStore } from '@/core/stores/ui.store';
import type { AggregatedCourse } from '@/core/schedule/schedule.types';

interface AbbreviationsCardProps {
    courses: AggregatedCourse[];
    abbrevMap: Record<string, string>;
    onSave: (newMap: Record<string, string>) => void;
    onReset: () => void;
}

function generateAutoAbbreviation(courseName: string): string {
    return courseName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word[0].toUpperCase())
        .join('');
}

const AbbreviationsCard: React.FC<AbbreviationsCardProps> = ({
    courses,
    abbrevMap,
    onSave,
    onReset,
}) => {
    const { t } = useTranslation();
    const setToast = useUIStore((s) => s.setToast);

    const uniqueCourses = useMemo(() => {
        const seen = new Set<string>();
        const list: AggregatedCourse[] = [];
        for (const c of courses) {
            if (!seen.has(c.name)) {
                seen.add(c.name);
                list.push(c);
            }
        }
        return list;
    }, [courses]);

    const [localAbbrevMap, setLocalAbbrevMap] = useState<Record<string, string>>(() => ({
        ...abbrevMap,
    }));
    const [searchQuery, setSearchQuery] = useState('');

    // Re-sync local state when parent abbrevMap changes
    const [prevAbbrevMap, setPrevAbbrevMap] = useState(abbrevMap);
    if (abbrevMap !== prevAbbrevMap) {
        setPrevAbbrevMap(abbrevMap);
        setLocalAbbrevMap({ ...abbrevMap });
    }

    const isDirty = useMemo(() => {
        return uniqueCourses.some(
            (c) => (localAbbrevMap[c.name] ?? '') !== (abbrevMap[c.name] ?? '')
        );
    }, [uniqueCourses, localAbbrevMap, abbrevMap]);

    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return uniqueCourses;
        return uniqueCourses.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                c.code.toLowerCase().includes(q) ||
                (localAbbrevMap[c.name] || '').toLowerCase().includes(q)
        );
    }, [uniqueCourses, searchQuery, localAbbrevMap]);

    const handleAutoSuggest = () => {
        const next: Record<string, string> = { ...localAbbrevMap };
        for (const course of uniqueCourses) {
            next[course.name] = generateAutoAbbreviation(course.name);
        }
        setLocalAbbrevMap(next);
        setToast(t('settings.toast.abbreviationsSuggested'), 'info');
    };

    const handleResetClick = () => {
        setLocalAbbrevMap({});
        onReset();
    };

    const handleSaveClick = () => {
        const cleaned: Record<string, string> = {};
        for (const [k, v] of Object.entries(localAbbrevMap)) {
            const trimmed = v.trim();
            if (trimmed) {
                cleaned[k] = trimmed;
            }
        }
        onSave(cleaned);
    };

    return (
        <Card noPadding className="overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-border flex items-start justify-between gap-2 bg-surface-subtle">
                <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0 mt-0.5">
                        <Type size={16} />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-text-primary">
                            {t('settings.abbreviations.title')}
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            {t('settings.abbreviations.description')}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleAutoSuggest}
                    className="min-h-[32px] px-2.5 py-1 rounded-control bg-surface hover:bg-brand-subtle border border-border text-brand text-[11px] font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                    <Wand2 size={13} />
                    <span>{t('settings.abbreviations.autoSuggest', 'Gợi ý viết tắt')}</span>
                </button>
            </div>

            {/* Search Filter (shown when > 4 courses) */}
            {uniqueCourses.length > 4 && (
                <div className="px-4 pt-3 pb-1">
                    <div className="relative">
                        <Search
                            size={14}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label={t('filter.searchPlaceholder', 'Tìm tên hoặc mã học phần...')}
                            placeholder={t('filter.searchPlaceholder', 'Tìm tên hoặc mã học phần...')}
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-border rounded-control text-text-primary focus:ring-2 focus:ring-focus outline-none"
                        />
                    </div>
                </div>
            )}

            {/* Scrollable Course List */}
            <div className="p-4 space-y-2.5 max-h-[340px] overflow-y-auto custom-scrollbar">
                {filteredCourses.map((course) => (
                    <div
                        key={course.name}
                        className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 p-2.5 rounded-control bg-surface-subtle border border-border"
                    >
                        <div className="flex-1 min-w-0">
                            <label
                                htmlFor={`abbrev-${course.code}`}
                                className="text-xs font-semibold text-text-primary block truncate"
                                title={course.name}
                            >
                                {course.name}
                            </label>
                            <span className="text-[11px] text-text-secondary font-mono">
                                {course.code}
                            </span>
                        </div>
                        <input
                            id={`abbrev-${course.code}`}
                            type="text"
                            value={localAbbrevMap[course.name] || ''}
                            onChange={(e) =>
                                setLocalAbbrevMap((prev) => ({
                                    ...prev,
                                    [course.name]: e.target.value,
                                }))
                            }
                            placeholder={t('settings.abbreviations.placeholder', 'Viết tắt...')}
                            aria-label={course.name}
                            className="sm:w-36 px-2.5 py-1.5 text-xs font-mono font-bold bg-surface border border-border rounded-control text-brand focus:ring-2 focus:ring-focus outline-none"
                        />
                    </div>
                ))}
            </div>

            {/* Compact Footer Actions */}
            <div className="px-4 py-3 border-t border-border bg-surface-subtle flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={handleResetClick}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface border border-transparent hover:border-border rounded-control transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                    <RotateCcw size={13} /> {t('settings.abbreviations.reset', 'Mặc định')}
                </button>
                <button
                    type="button"
                    onClick={handleSaveClick}
                    className={`min-h-[36px] px-4 py-1.5 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors flex items-center gap-1.5 cursor-pointer ${
                        isDirty ? 'ring-2 ring-focus' : ''
                    }`}
                >
                    <Save size={13} /> {t('settings.abbreviations.save', 'Lưu')}
                </button>
            </div>
        </Card>
    );
};

export default React.memo(AbbreviationsCard);
