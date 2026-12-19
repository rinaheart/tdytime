import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Layers } from 'lucide-react';
import i18n from '@/i18n/config';
import RankingListCard from './RankingListCard';
import type { RankingItem } from './ranking.utils';

const makeItems = (): RankingItem[] => [
    { key: '1', label: 'QLHS', fullLabel: 'Quản lý Hộ sinh', value: 60 },
    { key: '2', label: 'ĐDCB', fullLabel: 'Điều dưỡng cơ bản', value: 50 },
    { key: '3', label: 'GPSL', fullLabel: 'Giải phẫu sinh lý', value: 40 },
    { key: '4', label: 'VS', fullLabel: 'Vi sinh y học', value: 30 },
    { key: '5', label: 'DL', fullLabel: 'Dược lý lâm sàng', value: 20 },
    { key: '6', label: 'BM', fullLabel: 'Bệnh học nội khoa', value: 10 },
];

describe('RankingListCard — Unified Card + Sortable Full-List Modal', () => {
    beforeEach(async () => {
        await i18n.changeLanguage('vi');
    });

    it('hides the expand button when all items fit within defaultLimit', () => {
        render(
            <RankingListCard
                title="Top Môn Giảng Dạy"
                icon={Layers}
                items={makeItems().slice(0, 5)}
                defaultLimit={5}
                totalValue={200}
                labelColumnHeader="Môn học"
            />,
        );

        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.getByText('QLHS')).toBeInTheDocument();
        expect(screen.getByText('DL')).toBeInTheDocument();
    });

    it('opens full modal without search input, sorts by column headers (label & metric), resets on close, and closes on Escape', () => {
        const items = makeItems(); // sum = 210
        render(
            <RankingListCard
                title="Top Môn Giảng Dạy"
                icon={Layers}
                items={items}
                defaultLimit={5}
                totalValue={210}
                labelColumnHeader="Môn học"
            />,
        );

        // Preview shows only first 5 items
        expect(screen.getByText('QLHS')).toBeInTheDocument();
        expect(screen.queryByText('BM')).toBeNull();

        // Top-right expand button displays "5/6"
        const expandBtn = screen.getByRole('button', {
            name: /Mở rộng toàn bộ Top Môn Giảng Dạy \(6 mục\)/i,
        });
        expect(expandBtn).toHaveTextContent('5/6');

        // Open modal
        fireEvent.click(expandBtn);
        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeInTheDocument();

        // Search input is removed
        expect(within(dialog).queryByRole('textbox')).toBeNull();
        expect(within(dialog).queryByRole('searchbox')).toBeNull();

        // Full list renders all 6 items with fullLabel and share %
        expect(within(dialog).getByText('Quản lý Hộ sinh')).toBeInTheDocument();
        expect(within(dialog).getByText('Bệnh học nội khoa')).toBeInTheDocument();
        expect(within(dialog).getByText('28.6%')).toBeInTheDocument(); // 60/210 = 28.57%

        const labelSortBtn = within(dialog).getByRole('button', { name: /Môn học/i });
        const metricSortBtn = within(dialog).getByRole('button', { name: /Số tiết · %/i });
        const [labelTh, metricTh] = within(dialog).getAllByRole('columnheader');

        expect(labelTh).toHaveAttribute('scope', 'col');
        expect(metricTh).toHaveAttribute('scope', 'col');

        // Default active sort is metric descending
        expect(metricSortBtn).toHaveAttribute('aria-pressed', 'true');
        expect(labelSortBtn).toHaveAttribute('aria-pressed', 'false');
        expect(metricTh).toHaveAttribute('aria-sort', 'descending');
        expect(labelTh).toHaveAttribute('aria-sort', 'none');

        const getRowTitles = () =>
            Array.from(dialog.querySelectorAll('span.break-words')).map((el) =>
                el.textContent?.trim(),
            );

        expect(getRowTitles()[0]).toBe('Quản lý Hộ sinh');
        expect(getRowTitles()[5]).toBe('Bệnh học nội khoa');

        // Click metric header -> reverses to ascending (lowest first)
        fireEvent.click(metricSortBtn);
        expect(metricTh).toHaveAttribute('aria-sort', 'ascending');
        expect(labelTh).toHaveAttribute('aria-sort', 'none');
        expect(getRowTitles()[0]).toBe('Bệnh học nội khoa');
        expect(getRowTitles()[5]).toBe('Quản lý Hộ sinh');

        // Click label header -> switches to label ascending (A -> Z Vietnamese)
        fireEvent.click(labelSortBtn);
        expect(labelSortBtn).toHaveAttribute('aria-pressed', 'true');
        expect(metricSortBtn).toHaveAttribute('aria-pressed', 'false');
        expect(labelTh).toHaveAttribute('aria-sort', 'ascending');
        expect(metricTh).toHaveAttribute('aria-sort', 'none');
        expect(getRowTitles()[0]).toBe('Bệnh học nội khoa');
        expect(getRowTitles()[5]).toBe('Vi sinh y học');

        // Click label header again -> reverses to Z -> A
        fireEvent.click(labelSortBtn);
        expect(labelTh).toHaveAttribute('aria-sort', 'descending');
        expect(metricTh).toHaveAttribute('aria-sort', 'none');
        expect(getRowTitles()[0]).toBe('Vi sinh y học');
        expect(getRowTitles()[5]).toBe('Bệnh học nội khoa');

        // Escape closes dialog
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();

        // Re-opening resets to default metric descending
        fireEvent.click(expandBtn);
        const reopenedDialog = screen.getByRole('dialog');
        const reopenedTitles = Array.from(reopenedDialog.querySelectorAll('span.break-words')).map(
            (el) => el.textContent?.trim(),
        );
        expect(reopenedTitles[0]).toBe('Quản lý Hộ sinh');
    });

    it('renders unified empty state cleanly when items array is empty', () => {
        render(
            <RankingListCard
                title="Giảng Đường Chính"
                icon={Layers}
                items={[]}
                defaultLimit={6}
                totalValue={0}
                labelColumnHeader="Phòng học"
            />,
        );

        expect(screen.getByText('Không có dữ liệu')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
    });
});
