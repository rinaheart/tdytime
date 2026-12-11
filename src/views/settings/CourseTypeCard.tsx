import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, RotateCcw, Save, Search } from 'lucide-react';
import { Card } from '@/ui/primitives/Card';
import { CourseType, type AggregatedCourse } from '@/core/schedule/schedule.types';

interface CourseTypeCardProps {
    courses: AggregatedCourse[];
    typeMap: Record<string, CourseType>;
    onSave: (newMap: Record<string, CourseType>) => void;
    onReset: () => void;
}

const CourseTypeCard: React.FC<CourseTypeCardProps> = ({
    courses,
    typeMap,
    onSave,
    onReset,
}) => {
    const { t } = useTranslation();

    const defaultTypeMap = useMemo(() => {
        const defaults: Record<string, CourseType> = {};
        courses.forEach((c) => {
            defaults[c.code] = c.types?.[0] === CourseType.TH ? CourseType.TH : CourseType.LT;
        });
        return defaults;
    }, [courses]);

    const [localTypeMap, setLocalTypeMap] = useState<Record<string, CourseType>>(() => ({
        ...defaultTypeMap,
        ...typeMap,
    }));
    const [searchQuery, setSearchQuery] = useState('');

    // Re-sync when parent typeMap changes
    const [prevTypeMap, setPrevTypeMap] = useState(typeMap);
    if (typeMap !== prevTypeMap) {
        setPrevTypeMap(typeMap);
        setLocalTypeMap({ ...defaultTypeMap, ...typeMap });
    }

    const isDirty = useMemo(() => {
        return courses.some(
            (c) =>
                (localTypeMap[c.code] || defaultTypeMap[c.code] || CourseType.LT) !==
                (typeMap[c.code] || defaultTypeMap[c.code] || CourseType.LT)
        );
    }, [courses, localTypeMap, typeMap, defaultTypeMap]);

    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return courses;
        return courses.filter(
            (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
        );
    }, [courses, searchQuery]);

    const handleResetClick = () => {
        setLocalTypeMap(defaultTypeMap);
        onReset();
    };

    const handleSaveClick = () => {
        onSave(localTypeMap);
    };

    const setCourseType = (courseCode: string, nextType: CourseType) => {
        setLocalTypeMap((prev) => ({
            ...prev,
            [courseCode]: nextType,
        }));
    };

    return (
        <Card noPadding className="overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-border flex items-start justify-between gap-2 bg-surface-subtle">
                <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-control bg-brand-subtle flex items-center justify-center text-brand shrink-0 mt-0.5">
                        <BookOpen size={16} />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-text-primary">
                            {t('settings.courseType.title')}
                        </h2>
                        <p className="text-xs text-text-secondary mt-0.5">
                            {t('settings.courseType.description')}
                        </p>
                    </div>
                </div>
                <span className="px-2 py-0.5 rounded-badge bg-surface border border-border text-text-secondary text-[11px] font-bold font-num shrink-0">
                    {courses.length}
                </span>
            </div>

            {/* Search Filter (shown when > 4 courses) */}
            {courses.length > 4 && (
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

            {/* Scrollable Course List with Segmented LT / TH Pills */}
            <div className="p-4 space-y-2.5 max-h-[340px] overflow-y-auto custom-scrollbar">
                {filteredCourses.map((course) => {
                    const currentType = localTypeMap[course.code] || defaultTypeMap[course.code] || CourseType.LT;
                    const isLT = currentType === CourseType.LT;
                    const isTH = currentType === CourseType.TH;

                    return (
                        <div
                            key={course.code}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-control bg-surface-subtle border border-border"
                        >
                            <div className="flex-1 min-w-0">
                                <span
                                    className="text-xs font-semibold text-text-primary block truncate"
                                    title={course.name}
                                >
                                    {course.name}
                                </span>
                                <span className="text-[11px] text-text-secondary font-mono">
                                    {course.code}
                                    {course.classes?.length ? ` · ${course.classes.join(', ')}` : ''}
                                    {course.groups?.length ? ` (${course.groups.join(', ')})` : ''}
                                </span>
                            </div>

                            <div
                                role="group"
                                aria-label={course.name}
                                className="inline-flex p-0.5 rounded-control bg-surface border border-border shrink-0"
                            >
                                <button
                                    type="button"
                                    aria-pressed={isLT}
                                    aria-label={`LT — Lý thuyết cho ${course.name}`}
                                    onClick={() => setCourseType(course.code, CourseType.LT)}
                                    className={`min-w-[42px] h-7 px-2.5 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                        isLT
                                            ? 'bg-brand-action text-brand-on-action'
                                            : 'text-text-secondary hover:text-text-primary'
                                    }`}
                                >
                                    LT
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={isTH}
                                    aria-label={`TH — Thực hành cho ${course.name}`}
                                    onClick={() => setCourseType(course.code, CourseType.TH)}
                                    className={`min-w-[42px] h-7 px-2.5 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                                        isTH
                                            ? 'bg-slate-600 text-white'
                                            : 'text-text-secondary hover:text-text-primary'
                                    }`}
                                >
                                    TH
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Compact Footer Actions */}
            <div className="px-4 py-3 border-t border-border bg-surface-subtle flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={handleResetClick}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface border border-transparent hover:border-border rounded-control transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                    <RotateCcw size={13} /> {t('settings.courseType.reset', 'Mặc định')}
                </button>
                <button
                    type="button"
                    onClick={handleSaveClick}
                    className={`min-h-[36px] px-4 py-1.5 bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold rounded-control transition-colors flex items-center gap-1.5 cursor-pointer ${
                        isDirty ? 'ring-2 ring-focus' : ''
                    }`}
                >
                    <Save size={13} /> {t('common.save', 'Lưu')}
                </button>
            </div>
        </Card>
    );
};

export default React.memo(CourseTypeCard);
