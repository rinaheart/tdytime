/**
 * TopSubjectsCard — Top 5 subjects by period count with unified RankingListCard & full-list modal.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react';
import { useScheduleStore } from '@/core/stores';
import RankingListCard from './RankingListCard';
import type { RankingItem } from './ranking.utils';

const DEFAULT_SUBJECTS_LIMIT = 5;

const TopSubjectsCard: React.FC = () => {
    const { t } = useTranslation();
    const metrics = useScheduleStore((s) => s.metrics);
    const abbreviations = useScheduleStore((s) => s.abbreviations);

    const items: RankingItem[] = useMemo(() => {
        if (!metrics) return [];
        return metrics.subjectDistribution.map((s, i) => ({
            key: `${s.name}-${i}`,
            label: abbreviations[s.name] || s.name,
            fullLabel: s.name,
            value: s.periods,
            sessions: s.sessions,
        }));
    }, [metrics, abbreviations]);

    if (!metrics) return null;

    return (
        <RankingListCard
            title={t('stats.topSubjects')}
            icon={Layers}
            items={items}
            defaultLimit={DEFAULT_SUBJECTS_LIMIT}
            totalValue={metrics.totalHours}
            labelColumnHeader={t('stats.ranking.columns.subject', 'Môn học')}
            testId="ranking-card-subjects"
        />
    );
};

export default React.memo(TopSubjectsCard);
