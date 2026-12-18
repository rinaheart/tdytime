import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Layers } from 'lucide-react';
import i18n from '@/i18n/config';
import RankingListCard from './RankingListCard';
import type { RankingItem } from './ranking.utils';

const makeItems = (count: number): RankingItem[] =>
    Array.from({ length: count }, (_, idx) => ({
        key: `item-${idx + 1}`,
        label: `M${idx + 1}`,
        fullLabel: idx === 7 ? 'Điều dưỡng ngoại khoa 8' : `Môn học đầy đủ ${idx + 1}`,
        value: (count - idx) * 5,
    }));

describe('RankingListCard — Unified Card + Expandable Full-List Modal', () => {
    beforeEach(async () => {
        await i18n.changeLanguage('vi');
    });

    it('hides the expand button when all items fit within defaultLimit', () => {
        render(
            <RankingListCard
                title="Top Môn Giảng Dạy"
                icon={Layers}
                items={makeItems(5)}
                defaultLimit={5}
                totalValue={75}
            />,
        );

        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.getByText('M1')).toBeInTheDocument();
        expect(screen.getByText('M5')).toBeInTheDocument();
    });

    it('shows compact default preview, opens full modal with share % and full names, searches diacritic-insensitively, and closes on Escape', () => {
        const items = makeItems(12); // sum = 5*(12*13/2) = 390
        render(
            <RankingListCard
                title="Top Môn Giảng Dạy"
                icon={Layers}
                items={items}
                defaultLimit={5}
                totalValue={390}
            />,
        );

        // Preview shows only first 5 items
        expect(screen.getByText('M1')).toBeInTheDocument();
        expect(screen.getByText('M5')).toBeInTheDocument();
        expect(screen.queryByText('M6')).toBeNull();

        // Top-right expand button displays "5/12"
        const expandBtn = screen.getByRole('button', {
            name: /Mở rộng toàn bộ Top Môn Giảng Dạy \(12 mục\)/i,
        });
        expect(expandBtn).toHaveTextContent('5/12');

        // Open modal
        fireEvent.click(expandBtn);
        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeInTheDocument();

        // Full list renders all 12 items with fullLabel and share %
        expect(within(dialog).getByText('Môn học đầy đủ 1')).toBeInTheDocument();
        expect(within(dialog).getByText('Môn học đầy đủ 12')).toBeInTheDocument();
        expect(within(dialog).getByText('15.4%')).toBeInTheDocument(); // 60 / 390 = 15.38% -> 15.4%

        // Diacritic-insensitive search filters to item #8 while preserving its rank
        const searchInput = within(dialog).getByPlaceholderText('Tìm kiếm trong danh sách...');
        fireEvent.change(searchInput, { target: { value: 'dieu duong' } });
        expect(within(dialog).getByText('Điều dưỡng ngoại khoa 8')).toBeInTheDocument();
        expect(within(dialog).queryByText('Môn học đầy đủ 1')).toBeNull();
        expect(within(dialog).getByText('Hiển thị 1/12')).toBeInTheDocument();

        // Non-matching search shows empty state with clear button
        fireEvent.change(searchInput, { target: { value: 'khong ton tai xyz' } });
        expect(within(dialog).getByText('Không tìm thấy mục phù hợp.')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByText('Xóa tìm kiếm'));
        expect(within(dialog).getByText('Môn học đầy đủ 1')).toBeInTheDocument();

        // Escape closes dialog
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('renders unified empty state cleanly when items array is empty', () => {
        render(
            <RankingListCard
                title="Giảng Đường Chính"
                icon={Layers}
                items={[]}
                defaultLimit={6}
                totalValue={0}
            />,
        );

        expect(screen.getByText('Không có dữ liệu')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
    });
});
