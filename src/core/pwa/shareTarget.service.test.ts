import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    SHARE_TARGET_CACHE,
    SHARE_TARGET_KEY,
    MAX_SHARE_IMPORT_BYTES,
    SHARE_PAYLOAD_TTL_MS,
    BOOKMARKLET_READY_TYPE,
    BOOKMARKLET_PAYLOAD_TYPE,
    MAX_HASH_PAYLOAD_CHARS,
    buildBookmarkletCode,
    buildIosShortcutImportUrl,
    consumeSharedPayload,
    decodeHashSchedulePayload,
    encodeHashSchedulePayload,
    getMobileImportTrigger,
    isBookmarkletCodeText,
    isTrustedScheduleOrigin,
    readClipboardScheduleText,
    startBookmarkletHandshake,
} from './shareTarget.service';

class MemoryCache {
    private store = new Map<string, Response>();
    async match(key: string) {
        return this.store.get(key) ?? undefined;
    }
    async put(key: string, res: Response) {
        this.store.set(key, res);
    }
    async delete(key: string) {
        return this.store.delete(key);
    }
}

describe('shareTarget.service', () => {
    let cacheMap: Map<string, MemoryCache>;
    const originalCaches = globalThis.caches;
    const originalOpenerDescriptor = Object.getOwnPropertyDescriptor(window, 'opener');

    beforeEach(() => {
        cacheMap = new Map();
        const mockCaches = {
            open: async (name: string) => {
                if (!cacheMap.has(name)) cacheMap.set(name, new MemoryCache());
                return cacheMap.get(name)!;
            },
        };
        Object.defineProperty(globalThis, 'caches', {
            value: mockCaches,
            configurable: true,
            writable: true,
        });
    });

    afterEach(() => {
        Object.defineProperty(globalThis, 'caches', {
            value: originalCaches,
            configurable: true,
            writable: true,
        });
        if (originalOpenerDescriptor) {
            Object.defineProperty(window, 'opener', originalOpenerDescriptor);
        } else {
            Object.defineProperty(window, 'opener', {
                value: null,
                configurable: true,
                writable: true,
            });
        }
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('parses mobile import triggers from query string', () => {
        expect(getMobileImportTrigger('?shareTarget=1')).toBe('share-target');
        expect(getMobileImportTrigger('?import=clipboard')).toBe('clipboard');
        expect(getMobileImportTrigger('?import=bookmarklet')).toBe('bookmarklet');
        expect(getMobileImportTrigger('?import=hash&p=H4sI')).toBe('hash');
        expect(getMobileImportTrigger('?launchFile=1')).toBe('launch-file');
        expect(getMobileImportTrigger('?foo=bar')).toBeNull();
        expect(getMobileImportTrigger('')).toBeNull();
    });

    it('detects accidental bookmarklet code text in clipboard/paste', () => {
        expect(isBookmarkletCodeText('javascript:(function(){})()')).toBe(true);
        expect(isBookmarkletCodeText('  JAVASCRIPT:void(0)')).toBe(true);
        expect(isBookmarkletCodeText('<table class="table-bordered"></table>')).toBe(false);
    });

    it('builds safe http/https deep-link URLs and rejects unsafe schemes', () => {
        expect(buildIosShortcutImportUrl('https://time.tdy.io.vn')).toBe(
            'https://time.tdy.io.vn/#/?import=clipboard'
        );
        expect(buildIosShortcutImportUrl('javascript:alert(1)')).toBe(
            'https://time.tdy.io.vn/#/?import=clipboard'
        );
    });

    it('builds a strict RFC 3986 pure-ASCII iOS-safe Bookmarklet with action chooser modal, auto-named Save HTML, and diagnostic log export', () => {
        const snippet = buildBookmarkletCode('https://time.tdy.io.vn');
        // Must be strictly pure-ASCII RFC 3986 URI (no raw spaces, quotes, braces, newlines, or non-ASCII bytes)
        expect(snippet).toMatch(/^javascript:[A-Za-z0-9_.!~*'()%-]+$/);
        expect(snippet).not.toContain('\n');

        const decodedJs = decodeURIComponent(snippet.slice('javascript:'.length));
        expect(decodedJs.startsWith('(function(){')).toBe(true);
        // Decoded JS body must itself be pure ASCII (all Vietnamese strings escaped as \uXXXX)
        for (let i = 0; i < decodedJs.length; i += 1) {
            expect(decodedJs.charCodeAt(i)).toBeLessThan(128);
        }

        expect(decodedJs).toContain('"https://time.tdy.io.vn"');
        expect(decodedJs).toContain('e.origin!==o||e.source!==w');
        expect(decodedJs).toContain('/#/?import=hash&p=');
        expect(decodedJs).toContain('CompressionStream');
        expect(decodedJs).toContain('/giangvien/Teaching/TimeTable');
        expect(decodedJs).toContain('input[type=\\"password\\"]');
        expect(decodedJs).toContain('tdytime-bm-modal');
        expect(decodedJs).toContain('TdyTime Bookmarklet Log v');
        expect(decodedJs).toContain(BOOKMARKLET_READY_TYPE);
        expect(decodedJs).toContain(BOOKMARKLET_PAYLOAD_TYPE);

        // Verify the decoded JS body parses cleanly as valid ES5 JavaScript
        expect(() => new Function(decodedJs)).not.toThrow();

        // Unsafe origin falls back to canonical production origin
        const safeFallback = decodeURIComponent(
            buildBookmarkletCode('javascript:alert(1)').slice('javascript:'.length)
        );
        expect(safeFallback).toContain('"https://time.tdy.io.vn"');
        expect(safeFallback).not.toContain('alert(1)');
    });

    it('executes decoded Bookmarklet in JSDOM on UMS DOM to open action modal with Open TdyTime/PWA, auto-named Save HTML, and diagnostic log', () => {
        document.body.innerHTML =
            '<div class="hitec-information"><h5>TS. Nguyễn Văn An</h5></div>' +
            '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
            '<table class="table-bordered"><tbody><tr><td class="hitec-td-tkbTuan">07/09/2026 - 13/09/2026</td></tr></tbody></table>';

        const decodedJs = decodeURIComponent(
            buildBookmarkletCode('https://time.tdy.io.vn').slice('javascript:'.length)
        );
        new Function(decodedJs)();

        const modal = document.getElementById('tdytime-bm-modal');
        expect(modal).not.toBeNull();
        const text = modal?.textContent || '';
        expect(text).toContain('Chuyển qua ứng dụng TdyTime / PWA');
        expect(text).toContain('Lưu Lịch giảng HTML');
        expect(text).toMatch(/NguyenVanAn-20262027-HK1-\d{8}\.html/);
        expect(text).toContain('Sao chép log chẩn đoán');

        modal?.remove();
        document.body.innerHTML = '';
    });

    it('executes decoded Bookmarklet in JSDOM on a non-UMS page to render error modal with diagnostic log', () => {
        document.body.innerHTML = '<main><h1>Not UMS</h1></main>';

        const decodedJs = decodeURIComponent(
            buildBookmarkletCode('https://time.tdy.io.vn').slice('javascript:'.length)
        );
        new Function(decodedJs)();

        const modal = document.getElementById('tdytime-bm-modal');
        expect(modal).not.toBeNull();
        const text = modal?.textContent || '';
        expect(text).toContain('Chưa lấy được lịch');
        expect(text).toContain('TdyTime Bookmarklet Log v2.1.0');
        expect(text).toContain('Sao chép log lỗi gửi hỗ trợ');

        modal?.remove();
        document.body.innerHTML = '';
    });

    it('round-trips minimal UMS HTML through gzip base64url hash encoding and rejects invalid or oversized payloads', async () => {
        const sampleHtml =
            '<div class="hitec-information"><h5>TS. Nguyễn Văn A</h5></div>' +
            '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
            '<table class="table-bordered"><tbody><tr><td class="hitec-td-tkbTuan">07/09/2026 - 13/09/2026</td></tr></tbody></table>';

        const encoded = await encodeHashSchedulePayload(sampleHtml);
        expect(encoded).not.toBeNull();
        expect(encoded!).toMatch(/^[A-Za-z0-9_-]+$/);

        const decoded = await decodeHashSchedulePayload(encoded!);
        expect(decoded).toEqual({ ok: true, content: sampleHtml });

        // Reject invalid characters / empty / corrupted gzip
        expect(await decodeHashSchedulePayload('')).toEqual({ ok: false, reason: 'invalid' });
        expect(await decodeHashSchedulePayload('not+valid/base64=')).toEqual({ ok: false, reason: 'invalid' });
        expect(await decodeHashSchedulePayload('AAAA')).toEqual({ ok: false, reason: 'invalid' });
        expect(await decodeHashSchedulePayload('a'.repeat(MAX_HASH_PAYLOAD_CHARS + 1))).toEqual({
            ok: false,
            reason: 'too_large',
        });
    });

    it('classifies confirmed trusted UMS and self origins accurately while requiring confirmation for arbitrary subdomains', () => {
        expect(isTrustedScheduleOrigin('https://cd.huemed-univ.edu.vn', 'https://time.tdy.io.vn')).toBe(true);
        expect(isTrustedScheduleOrigin('https://time.tdy.io.vn', 'https://time.tdy.io.vn')).toBe(true);
        // Unconfirmed subdomains should not be auto-trusted without explicit confirmation
        expect(isTrustedScheduleOrigin('https://ums.huemed-univ.edu.vn', 'https://time.tdy.io.vn')).toBe(false);
        expect(isTrustedScheduleOrigin('http://cd.huemed-univ.edu.vn', 'https://time.tdy.io.vn')).toBe(false);
        expect(isTrustedScheduleOrigin('https://evil-huemed-univ.edu.vn', 'https://time.tdy.io.vn')).toBe(false);
        expect(isTrustedScheduleOrigin('https://example.com', 'https://time.tdy.io.vn')).toBe(false);
        expect(isTrustedScheduleOrigin('null', 'https://time.tdy.io.vn')).toBe(false);
    });

    it('completes postMessage bookmarklet handshake only with matching opener and nonce', () => {
        let sentNonce = '';
        const fakeOpener = {
            postMessage: vi.fn((msg: { type: string; nonce: string }) => {
                if (msg.type === BOOKMARKLET_READY_TYPE) {
                    sentNonce = msg.nonce;
                }
            }),
        } as unknown as Window;

        Object.defineProperty(window, 'opener', {
            value: fakeOpener,
            configurable: true,
            writable: true,
        });

        const onResult = vi.fn();
        const cleanup = startBookmarkletHandshake(onResult, 5000);

        expect(fakeOpener.postMessage).toHaveBeenCalledTimes(1);
        expect(sentNonce.length).toBeGreaterThan(4);

        // Wrong source is ignored
        window.dispatchEvent(
            new MessageEvent('message', {
                origin: 'https://cd.huemed-univ.edu.vn',
                source: {} as Window,
                data: { type: BOOKMARKLET_PAYLOAD_TYPE, nonce: sentNonce, html: '<html>spoof</html>' },
            })
        );
        expect(onResult).not.toHaveBeenCalled();

        // Wrong nonce is ignored
        window.dispatchEvent(
            new MessageEvent('message', {
                origin: 'https://cd.huemed-univ.edu.vn',
                source: fakeOpener,
                data: { type: BOOKMARKLET_PAYLOAD_TYPE, nonce: 'wrong-nonce', html: '<html>spoof</html>' },
            })
        );
        expect(onResult).not.toHaveBeenCalled();

        // Valid opener + matching nonce succeeds
        window.dispatchEvent(
            new MessageEvent('message', {
                origin: 'https://cd.huemed-univ.edu.vn',
                source: fakeOpener,
                data: { type: BOOKMARKLET_PAYLOAD_TYPE, nonce: sentNonce, html: '<html>live-ums</html>' },
            })
        );
        expect(onResult).toHaveBeenCalledTimes(1);
        expect(onResult).toHaveBeenCalledWith({
            ok: true,
            content: '<html>live-ums</html>',
            sourceOrigin: 'https://cd.huemed-univ.edu.vn',
            trustedOrigin: true,
        });

        cleanup();
    });

    it('rejects bookmarklet handshake when opener is missing, payload > 2MB, or timed out', () => {
        // Missing opener
        Object.defineProperty(window, 'opener', { value: null, configurable: true, writable: true });
        const noOpenerCb = vi.fn();
        startBookmarkletHandshake(noOpenerCb, 1000);
        expect(noOpenerCb).toHaveBeenCalledWith({ ok: false, reason: 'no_opener' });

        // Oversized payload > 2MB
        let nonce = '';
        const fakeOpener = {
            postMessage: vi.fn((msg: { nonce: string }) => {
                nonce = msg.nonce;
            }),
        } as unknown as Window;
        Object.defineProperty(window, 'opener', { value: fakeOpener, configurable: true, writable: true });

        const oversizedCb = vi.fn();
        const cleanupLarge = startBookmarkletHandshake(oversizedCb, 5000);
        window.dispatchEvent(
            new MessageEvent('message', {
                origin: 'https://cd.huemed-univ.edu.vn',
                source: fakeOpener,
                data: {
                    type: BOOKMARKLET_PAYLOAD_TYPE,
                    nonce,
                    html: 'x'.repeat(MAX_SHARE_IMPORT_BYTES + 10),
                },
            })
        );
        expect(oversizedCb).toHaveBeenCalledWith({ ok: false, reason: 'too_large' });
        cleanupLarge();

        // Timeout
        vi.useFakeTimers();
        const timeoutCb = vi.fn();
        const cleanupTimeout = startBookmarkletHandshake(timeoutCb, 2000);
        vi.advanceTimersByTime(2001);
        expect(timeoutCb).toHaveBeenCalledWith({ ok: false, reason: 'timeout' });
        cleanupTimeout();
    });

    it('consumes a valid shared payload once and deletes it immediately from Cache Storage', async () => {
        const cache = await globalThis.caches.open(SHARE_TARGET_CACHE);
        await cache.put(
            SHARE_TARGET_KEY,
            new Response(
                JSON.stringify({
                    status: 'ok',
                    content: '<table class="table-bordered"><tr><td class="hitec-td-tkbTuan">07/09/2026 - 13/09/2026</td></tr></table>',
                    fileName: 'tkb.html',
                    mimeType: 'text/html',
                    receivedAt: Date.now(),
                })
            )
        );

        const first = await consumeSharedPayload();
        expect(first.ok).toBe(true);
        if (first.ok) {
            expect(first.fileName).toBe('tkb.html');
            expect(first.content).toContain('hitec-td-tkbTuan');
        }

        expect(await cache.match(SHARE_TARGET_KEY)).toBeUndefined();
        const second = await consumeSharedPayload();
        expect(second).toEqual({ ok: false, reason: 'not_found' });
    });

    it('rejects expired payloads (> 5 minutes) and purges them', async () => {
        const cache = await globalThis.caches.open(SHARE_TARGET_CACHE);
        await cache.put(
            SHARE_TARGET_KEY,
            new Response(
                JSON.stringify({
                    status: 'ok',
                    content: '<html>old</html>',
                    receivedAt: Date.now() - SHARE_PAYLOAD_TTL_MS - 1000,
                })
            )
        );

        const res = await consumeSharedPayload();
        expect(res).toEqual({ ok: false, reason: 'expired' });
        expect(await cache.match(SHARE_TARGET_KEY)).toBeUndefined();
    });

    it('rejects oversized payloads (> 2MB) from both Share Target and Clipboard', async () => {
        const cache = await globalThis.caches.open(SHARE_TARGET_CACHE);
        await cache.put(
            SHARE_TARGET_KEY,
            new Response(
                JSON.stringify({
                    status: 'too_large',
                    content: '',
                    receivedAt: Date.now(),
                })
            )
        );

        const shareRes = await consumeSharedPayload();
        expect(shareRes).toEqual({ ok: false, reason: 'too_large' });

        const hugeText = 'a'.repeat(MAX_SHARE_IMPORT_BYTES + 10);
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue(hugeText) },
            configurable: true,
        });
        const clipRes = await readClipboardScheduleText();
        expect(clipRes).toEqual({ ok: false, reason: 'too_large' });
    });

    it('classifies clipboard empty, denied, and valid reads accurately', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue('   ') },
            configurable: true,
        });
        expect(await readClipboardScheduleText()).toEqual({ ok: false, reason: 'empty' });

        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockRejectedValue(new DOMException('Denied')) },
            configurable: true,
        });
        expect(await readClipboardScheduleText()).toEqual({ ok: false, reason: 'denied' });

        Object.defineProperty(navigator, 'clipboard', {
            value: { readText: vi.fn().mockResolvedValue('<html>valid</html>') },
            configurable: true,
        });
        expect(await readClipboardScheduleText()).toEqual({ ok: true, content: '<html>valid</html>' });
    });
});
