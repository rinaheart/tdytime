/**
 * Mobile Quick Import, PWA Web Share Target & iOS Shortcut Handoff Service
 *
 * Zero-credential architecture:
 * - Android PWA Share Target: reads ephemeral Cache Storage payload written by `public/sw.js`
 *   on `POST /share-target`, validates size/TTL, and deletes it immediately after consumption.
 * - Android / Desktop PWA File Handlers: consumes `window.launchQueue` file handles safely.
 * - iOS Apple Shortcuts: provides ready-to-copy Safari JS snippet (`completion(...)`),
 *   same-origin deep-link (`/#/?import=clipboard`), and 1-tap user-gesture clipboard reader.
 */

export const SHARE_TARGET_CACHE = 'tdytime-share-target-v1';
export const SHARE_TARGET_KEY = '/__share-target-payload';
export const MAX_SHARE_IMPORT_BYTES = 2 * 1024 * 1024; // 2MB hard cap
export const SHARE_PAYLOAD_TTL_MS = 5 * 60 * 1000; // 5 minutes

export const IOS_SHORTCUT_JS_SNIPPET = 'completion(document.documentElement.outerHTML);';

export const BOOKMARKLET_READY_TYPE = 'TDYTIME_IMPORT_READY';
export const BOOKMARKLET_PAYLOAD_TYPE = 'TDYTIME_IMPORT_PAYLOAD';

export type MobileImportTrigger = 'share-target' | 'clipboard' | 'launch-file' | 'bookmarklet' | null;
export type MobilePlatform = 'ios' | 'android' | 'desktop';

export type BookmarkletReceiveResult =
    | { ok: true; content: string; sourceOrigin: string; trustedOrigin: boolean }
    | { ok: false; reason: 'no_opener' | 'too_large' | 'empty' | 'timeout' };

export type ShareConsumeResult =
    | { ok: true; content: string; fileName: string; mimeType: string }
    | { ok: false; reason: 'not_found' | 'empty' | 'too_large' | 'expired' };

export type ClipboardReadResult =
    | { ok: true; content: string }
    | { ok: false; reason: 'unsupported' | 'denied' | 'empty' | 'too_large' };

interface StoredSharePayload {
    status?: 'ok' | 'empty' | 'too_large';
    content?: unknown;
    fileName?: unknown;
    mimeType?: unknown;
    receivedAt?: unknown;
}

interface FileSystemFileHandleLike {
    kind?: string;
    getFile?: () => Promise<File>;
}

interface LaunchParamsLike {
    files?: FileSystemFileHandleLike[];
}

interface LaunchQueueLike {
    setConsumer: (consumer: (launchParams: LaunchParamsLike) => void | Promise<void>) => void;
}

const getUtf8ByteLength = (text: string): number => {
    if (typeof TextEncoder !== 'undefined') {
        return new TextEncoder().encode(text).length;
    }
    return text.length;
};

/** Parse mobile import trigger from React Router `location.search` (e.g. `?shareTarget=1`) */
export const getMobileImportTrigger = (search: string): MobileImportTrigger => {
    if (!search) return null;
    const params = new URLSearchParams(search);
    if (params.get('shareTarget') === '1') return 'share-target';
    if (params.get('import') === 'clipboard') return 'clipboard';
    if (params.get('import') === 'bookmarklet') return 'bookmarklet';
    if (params.get('launchFile') === '1') return 'launch-file';
    return null;
};

/** Detect mobile OS to default the setup guide to the user's device */
export const detectMobilePlatform = (): MobilePlatform => {
    if (typeof navigator === 'undefined') return 'desktop';
    const ua = navigator.userAgent || '';
    const isIpadOS =
        /Macintosh/i.test(ua) &&
        typeof navigator.maxTouchPoints === 'number' &&
        navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || isIpadOS) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
};

/** Resolve a validated http/https app origin with production fallback */
export const resolveSafeAppOrigin = (originOverride?: string): string => {
    const rawOrigin =
        originOverride ||
        (typeof window !== 'undefined' && window.location?.origin
            ? window.location.origin
            : 'https://time.tdy.io.vn');

    try {
        const parsed = new URL(rawOrigin);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.origin;
        }
    } catch {
        // Fall through to canonical production origin
    }
    return 'https://time.tdy.io.vn';
};

/** Build safe same-origin deep-link URL for Apple Shortcuts "Open URLs" action */
export const buildIosShortcutImportUrl = (originOverride?: string): string => {
    return `${resolveSafeAppOrigin(originOverride)}/#/?import=clipboard`;
};

/**
 * Build a zero-credential, cross-platform Bookmarklet (`javascript:...`) that reads the live
 * UMS timetable DOM directly in the user's browser (no HTML file download required), opens
 * TdyTime, verifies `event.origin === appOrigin` before sending the HTML via `postMessage`,
 * and falls back to Clipboard copy if popups are blocked.
 */
export const buildBookmarkletCode = (originOverride?: string): string => {
    const originLiteral = JSON.stringify(resolveSafeAppOrigin(originOverride));
    return (
        'javascript:(function(){' +
        `var o=${originLiteral},h=document.documentElement.outerHTML,d=false;` +
        'function tip(m){var b=document.createElement("div");b.textContent=m;b.style.cssText="position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#0f172a;color:#fff;padding:10px 14px;border-radius:12px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:90vw;text-align:center";document.body.appendChild(b);setTimeout(function(){b.remove();},4500);}' +
        'function fb(){if(d)return;d=true;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(h).then(function(){tip("Đã chép lịch UMS! Mở TdyTime và bấm Dán & Cập nhật.");}).catch(function(){tip("Trình duyệt chặn cửa sổ bật lên. Hãy cho phép popup rồi thử lại.");});}else{tip("Trình duyệt chặn cửa sổ bật lên. Hãy cho phép popup rồi thử lại.");}}' +
        'var w=window.open(o+"/#/?import=bookmarklet","tdytime_import");' +
        'if(!w){fb();return;}' +
        `function onM(e){if(e.origin!==o||e.source!==w||!e.data||e.data.type!=="${BOOKMARKLET_READY_TYPE}")return;d=true;window.removeEventListener("message",onM);w.postMessage({type:"${BOOKMARKLET_PAYLOAD_TYPE}",nonce:e.data.nonce,html:h},o);tip("Đã gửi lịch giảng sang TdyTime!");}` +
        'window.addEventListener("message",onM);' +
        'setTimeout(function(){if(!d){window.removeEventListener("message",onM);tip("TdyTime phản hồi chậm. Hãy mở tab TdyTime hoặc bấm lại Bookmarklet.");}},8000);' +
        '})();'
    );
};

/**
 * Determine whether a `postMessage` sender origin belongs to the trusted UMS portal or self.
 * Untrusted origins require explicit 1-tap user confirmation before overwriting existing schedules.
 */
export const isTrustedScheduleOrigin = (origin: string, selfOrigin?: string): boolean => {
    try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
        const resolvedSelf = resolveSafeAppOrigin(selfOrigin);
        if (parsed.origin === resolvedSelf) return true;
        const host = parsed.hostname.toLowerCase();
        return (
            parsed.protocol === 'https:' &&
            (host === 'cd.huemed-univ.edu.vn' || host.endsWith('.huemed-univ.edu.vn'))
        );
    } catch {
        return false;
    }
};

const createHandshakeNonce = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
};

/**
 * Initiate a secure, single-use `window.postMessage` handshake with `window.opener`
 * when TdyTime is launched at `/#/?import=bookmarklet`.
 *
 * Returns a cleanup function to detach listeners on unmount.
 */
export const startBookmarkletHandshake = (
    onResult: (result: BookmarkletReceiveResult) => void,
    timeoutMs = 8000,
): (() => void) => {
    if (typeof window === 'undefined' || !window.opener) {
        onResult({ ok: false, reason: 'no_opener' });
        return () => {};
    }

    const opener = window.opener as Window;
    const nonce = createHandshakeNonce();
    let settled = false;

    const finish = (result: BookmarkletReceiveResult) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', handleMessage);
        window.clearTimeout(timer);
        onResult(result);
    };

    const handleMessage = (event: MessageEvent) => {
        if (event.source !== opener) return;
        const data = event.data as { type?: unknown; nonce?: unknown; html?: unknown } | null;
        if (!data || typeof data !== 'object') return;
        if (data.type !== BOOKMARKLET_PAYLOAD_TYPE || data.nonce !== nonce) return;

        // Reject opaque/non-HTTP(S) origins (e.g. `null`, `javascript:`, `data:`)
        let validOrigin = '';
        try {
            const parsed = new URL(event.origin);
            if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
            validOrigin = parsed.origin;
        } catch {
            return;
        }

        const html = typeof data.html === 'string' ? data.html : '';
        if (!html.trim()) {
            finish({ ok: false, reason: 'empty' });
            return;
        }

        if (html.length > MAX_SHARE_IMPORT_BYTES || getUtf8ByteLength(html) > MAX_SHARE_IMPORT_BYTES) {
            finish({ ok: false, reason: 'too_large' });
            return;
        }

        finish({
            ok: true,
            content: html,
            sourceOrigin: validOrigin,
            trustedOrigin: isTrustedScheduleOrigin(validOrigin),
        });
    };

    window.addEventListener('message', handleMessage);

    const timer = window.setTimeout(() => {
        finish({ ok: false, reason: 'timeout' });
    }, timeoutMs);

    try {
        opener.postMessage({ type: BOOKMARKLET_READY_TYPE, nonce }, '*');
    } catch {
        finish({ ok: false, reason: 'no_opener' });
    }

    return () => {
        if (!settled) {
            settled = true;
            window.removeEventListener('message', handleMessage);
            window.clearTimeout(timer);
        }
    };
};

let activeConsumePromise: Promise<ShareConsumeResult> | null = null;

/**
 * Consume and immediately purge the single-use PWA Share Target payload stored by `public/sw.js`.
 * Deduplicates concurrent calls (e.g. React StrictMode double-effect in development).
 */
export const consumeSharedPayload = async (): Promise<ShareConsumeResult> => {
    if (activeConsumePromise) {
        return activeConsumePromise;
    }

    const run = async (): Promise<ShareConsumeResult> => {
        if (typeof caches === 'undefined') {
            return { ok: false, reason: 'not_found' };
        }

        let cache: Cache | null = null;
        try {
            cache = await caches.open(SHARE_TARGET_CACHE);
            const response = await cache.match(SHARE_TARGET_KEY);
            if (!response) {
                return { ok: false, reason: 'not_found' };
            }

            const raw = (await response.json().catch(() => null)) as StoredSharePayload | null;
            if (!raw || typeof raw !== 'object') {
                return { ok: false, reason: 'empty' };
            }

            if (raw.status === 'too_large') {
                return { ok: false, reason: 'too_large' };
            }

            const receivedAt = typeof raw.receivedAt === 'number' ? raw.receivedAt : 0;
            if (receivedAt <= 0 || Date.now() - receivedAt > SHARE_PAYLOAD_TTL_MS) {
                return { ok: false, reason: 'expired' };
            }

            const content = typeof raw.content === 'string' ? raw.content : '';
            if (!content.trim()) {
                return { ok: false, reason: 'empty' };
            }

            if (content.length > MAX_SHARE_IMPORT_BYTES || getUtf8ByteLength(content) > MAX_SHARE_IMPORT_BYTES) {
                return { ok: false, reason: 'too_large' };
            }

            return {
                ok: true,
                content,
                fileName: typeof raw.fileName === 'string' ? raw.fileName : '',
                mimeType: typeof raw.mimeType === 'string' ? raw.mimeType : '',
            };
        } catch {
            return { ok: false, reason: 'empty' };
        } finally {
            if (cache) {
                await cache.delete(SHARE_TARGET_KEY).catch(() => {});
            }
        }
    };

    activeConsumePromise = run().finally(() => {
        activeConsumePromise = null;
    });

    return activeConsumePromise;
};

/** Read timetable HTML/JSON/text from system clipboard on an explicit user tap gesture */
export const readClipboardScheduleText = async (): Promise<ClipboardReadResult> => {
    if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.readText !== 'function'
    ) {
        return { ok: false, reason: 'unsupported' };
    }

    try {
        const text = await navigator.clipboard.readText();
        if (!text || !text.trim()) {
            return { ok: false, reason: 'empty' };
        }
        if (text.length > MAX_SHARE_IMPORT_BYTES || getUtf8ByteLength(text) > MAX_SHARE_IMPORT_BYTES) {
            return { ok: false, reason: 'too_large' };
        }
        return { ok: true, content: text };
    } catch {
        return { ok: false, reason: 'denied' };
    }
};

/** Copy helper snippets (JS / Shortcut URL) with graceful fallback */
export const copyTextToClipboard = async (text: string): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to textarea fallback
        }
    }

    if (typeof document === 'undefined') return false;
    try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        return copied;
    } catch {
        return false;
    }
};

/** Register PWA File Handlers consumer (`window.launchQueue`) for direct .html/.json opening */
export const registerFileLaunchConsumer = (
    onContent: (content: string) => void | Promise<void>,
    onError?: (reason: 'too_large' | 'empty') => void,
): boolean => {
    if (typeof window === 'undefined') return false;
    const win = window as Window & { launchQueue?: LaunchQueueLike };
    if (!win.launchQueue || typeof win.launchQueue.setConsumer !== 'function') {
        return false;
    }

    win.launchQueue.setConsumer(async (launchParams) => {
        const files = launchParams?.files;
        if (!Array.isArray(files) || files.length === 0) return;

        const firstHandle = files[0];
        if (!firstHandle || typeof firstHandle.getFile !== 'function') return;

        try {
            const file = await firstHandle.getFile();
            if (file.size > MAX_SHARE_IMPORT_BYTES) {
                onError?.('too_large');
                return;
            }
            const text = await file.text();
            if (!text.trim()) {
                onError?.('empty');
                return;
            }
            if (text.length > MAX_SHARE_IMPORT_BYTES || getUtf8ByteLength(text) > MAX_SHARE_IMPORT_BYTES) {
                onError?.('too_large');
                return;
            }
            await onContent(text);
        } catch {
            onError?.('empty');
        }
    });

    return true;
};
