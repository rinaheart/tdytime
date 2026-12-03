import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');

describe('Mobile PWA Web Share Target & File Handlers Contract', () => {
    it('declares share_target (POST multipart/form-data) and file_handlers in public/manifest.webmanifest', () => {
        const manifest = JSON.parse(
            readFileSync(resolve(ROOT_DIR, 'public/manifest.webmanifest'), 'utf-8')
        );

        expect(manifest.share_target).toBeDefined();
        expect(manifest.share_target.action).toBe('/share-target');
        expect(manifest.share_target.method).toBe('POST');
        expect(manifest.share_target.enctype).toBe('multipart/form-data');
        expect(manifest.share_target.params.files).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    name: 'schedule',
                    accept: expect.arrayContaining(['text/html', '.html', 'application/json', '.json']),
                }),
            ])
        );

        expect(manifest.file_handlers).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    action: '/#/?launchFile=1',
                }),
            ])
        );
    });

    it('handles POST /share-target in public/sw.js with 2MB cap, isolated cache, and fixed 303 redirect', () => {
        const swCode = readFileSync(resolve(ROOT_DIR, 'public/sw.js'), 'utf-8');

        expect(swCode).toContain("const SHARE_TARGET_CACHE = 'tdytime-share-target-v1';");
        expect(swCode).toContain("const SHARE_TARGET_KEY = '/__share-target-payload';");
        expect(swCode).toContain('const MAX_SHARE_TARGET_BYTES = 2 * 1024 * 1024;');
        expect(swCode).toContain("url.pathname === '/share-target'");
        expect(swCode).toContain("request.method === 'POST'");
        expect(swCode).toContain("Response.redirect('/#/?shareTarget=1', 303)");
        expect(swCode).toContain('key !== CACHE_NAME && key !== SHARE_TARGET_CACHE');
    });
});
