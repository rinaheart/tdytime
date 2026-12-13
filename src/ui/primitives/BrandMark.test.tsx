import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n/config';
import { BrandMark } from './BrandMark';
import AppLayout from '@/app/layout/AppLayout';

describe('BrandMark & mobile header Today navigation', () => {
    it('renders Royal Cobalt (#0A3EC9) SVG icon with decorative aria-hidden by default', () => {
        const { container } = render(<BrandMark size={22} />);
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute('aria-hidden')).toBe('true');
        expect(svg?.innerHTML).toContain('#0A3EC9');
        expect(svg?.innerHTML).toContain('#ba1a1a');
    });

    it('AppLayout mobile header renders BrandMark before TdyTime and navigates to /today via SPA router without full reload', () => {
        render(
            <MemoryRouter initialEntries={['/settings']}>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route path="/today" element={<div data-testid="today-route">Today Route</div>} />
                        <Route path="/settings" element={<div data-testid="settings-route">Settings Route</div>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(screen.getByTestId('settings-route')).toBeDefined();

        const brandBtn = screen.getByRole('button', { name: /TdyTime/i });
        expect(brandBtn).toBeDefined();

        const svg = brandBtn.querySelector('svg');
        const label = brandBtn.querySelector('span');
        expect(svg).not.toBeNull();
        expect(label?.textContent).toBe('TdyTime');
        // Verify SVG icon appears before the app name text in DOM order
        expect(svg!.compareDocumentPosition(label!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        fireEvent.click(brandBtn);
        expect(screen.getByTestId('today-route')).toBeDefined();
    });
});
