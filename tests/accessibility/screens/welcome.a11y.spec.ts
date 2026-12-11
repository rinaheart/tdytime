import { test } from '@playwright/test';
import { runAxeScan } from '../helpers/axe';
import {
    AXE_VIEWPORTS,
    THEMES,
    assertNoHorizontalOverflow,
    openRoute,
} from '../helpers/navigation';

test.describe('Welcome screen accessibility', () => {
    for (const theme of THEMES) {
        for (const viewport of AXE_VIEWPORTS) {
            const isSmoke = viewport.name === '360x800' || viewport.name === '1280x800';
            const tag = isSmoke ? ' @smoke' : '';

            test(`Welcome default [${theme}] [${viewport.name}]${tag}`, async ({ page }) => {
                await openRoute(page, { route: '/', theme, viewport });
                await assertNoHorizontalOverflow(page, `/ default ${theme} ${viewport.name}`);
                await runAxeScan(page, {
                    route: '/',
                    state: 'default',
                    theme,
                    viewport: viewport.name,
                });
            });
        }

        test(`Welcome paste panel opened [${theme}] [360x800]`, async ({ page }) => {
            await openRoute(page, {
                route: '/',
                theme,
                viewport: { name: '360x800', width: 360, height: 800 },
            });

            const pasteToggle = page.getByRole('button', { name: /dán|paste/i }).first();
            if (await pasteToggle.isVisible()) {
                await pasteToggle.click();
                await page.locator('textarea').first().waitFor({ state: 'visible' });
                await assertNoHorizontalOverflow(page, `/ paste-open ${theme} 360x800`);
                await runAxeScan(page, {
                    route: '/',
                    state: 'paste-open',
                    theme,
                    viewport: '360x800',
                });
            }
        });
    }
});
