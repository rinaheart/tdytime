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

export const MAX_HASH_PAYLOAD_CHARS = 64000;

export type MobileImportTrigger = 'share-target' | 'clipboard' | 'launch-file' | 'bookmarklet' | 'hash' | null;
export type MobilePlatform = 'ios' | 'android' | 'desktop';

export type BookmarkletReceiveResult =
    | { ok: true; content: string; sourceOrigin: string; trustedOrigin: boolean }
    | { ok: false; reason: 'no_opener' | 'too_large' | 'empty' | 'timeout' };

export type HashDecodeResult =
    | { ok: true; content: string }
    | { ok: false; reason: 'invalid' | 'too_large' | 'unsupported' };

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
    if (params.get('import') === 'hash') return 'hash';
    if (params.get('launchFile') === '1') return 'launch-file';
    return null;
};

/** Detect when clipboard/paste text is the Bookmarklet snippet itself rather than UMS timetable HTML */
export const isBookmarkletCodeText = (content: string): boolean => {
    return /^\s*javascript:/i.test(content);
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

const BASE64URL_REGEX = /^[A-Za-z0-9_-]+$/;

const readStreamWithByteCap = async (
    readable: ReadableStream<Uint8Array>,
    maxBytes: number,
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; reason: 'too_large' | 'invalid' }> => {
    try {
        const reader = readable.getReader();
        const chunks: Uint8Array[] = [];
        let totalBytes = 0;

        let next = await reader.read();
        while (!next.done) {
            if (next.value) {
                totalBytes += next.value.byteLength;
                if (totalBytes > maxBytes) {
                    await reader.cancel().catch(() => {});
                    return { ok: false, reason: 'too_large' };
                }
                chunks.push(next.value);
            }
            next = await reader.read();
        }

        const merged = new Uint8Array(totalBytes);
        let offset = 0;
        for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
        }
        return { ok: true, bytes: merged };
    } catch {
        return { ok: false, reason: 'invalid' };
    }
};

/** Encode minimal timetable HTML into a gzip + base64url fragment payload (stays 100% client-side in URL `#`) */
export const encodeHashSchedulePayload = async (html: string): Promise<string | null> => {
    if (!html || !html.trim() || typeof CompressionStream !== 'function') return null;
    try {
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        const writePromise = writer.write(new TextEncoder().encode(html)).then(() => writer.close());
        const readResult = await readStreamWithByteCap(cs.readable, MAX_SHARE_IMPORT_BYTES);
        await writePromise;
        if (!readResult.ok) return null;

        let binary = '';
        for (let i = 0; i < readResult.bytes.length; i++) {
            binary += String.fromCharCode(readResult.bytes[i]);
        }
        return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch {
        return null;
    }
};

/**
 * Decode a gzip + base64url timetable payload from `/#/?import=hash&p=...`.
 * Uses streaming decompression with a hard 2MB byte cap to prevent zip-bomb memory exhaustion.
 */
export const decodeHashSchedulePayload = async (encoded: string): Promise<HashDecodeResult> => {
    const trimmed = typeof encoded === 'string' ? encoded.trim() : '';
    if (!trimmed || !BASE64URL_REGEX.test(trimmed)) {
        return { ok: false, reason: 'invalid' };
    }
    if (trimmed.length > MAX_HASH_PAYLOAD_CHARS) {
        return { ok: false, reason: 'too_large' };
    }
    if (typeof DecompressionStream !== 'function') {
        return { ok: false, reason: 'unsupported' };
    }

    try {
        const padded =
            trimmed.replace(/-/g, '+').replace(/_/g, '/') +
            '='.repeat((4 - (trimmed.length % 4)) % 4);
        const binary = atob(padded);
        const compressed = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            compressed[i] = binary.charCodeAt(i);
        }

        const ds = new DecompressionStream('gzip');
        const writer = ds.writable.getWriter();
        const writePromise = writer
            .write(compressed)
            .then(() => writer.close())
            .catch(() => {});
        const readResult = await readStreamWithByteCap(ds.readable, MAX_SHARE_IMPORT_BYTES);
        await writePromise;

        if (!readResult.ok) {
            return { ok: false, reason: readResult.reason };
        }

        const content = new TextDecoder('utf-8').decode(readResult.bytes);
        if (!content.trim()) {
            return { ok: false, reason: 'invalid' };
        }
        return { ok: true, content };
    } catch {
        return { ok: false, reason: 'invalid' };
    }
};

/**
 * Build a zero-credential, cross-platform Bookmarklet (`javascript:...`) designed for
 * Android Chrome + Installed PWA (WebAPK), iOS Safari, and Desktop browsers:
 * 1. Extracts ONLY minimal timetable DOM (`.hitec-information h5`, `.hitec-year`, `table.table-bordered`
 *    containing `.hitec-td-tkbTuan`) across the main document and each same-origin iframe independently
 *    (auto-fetching `/giangvien/Teaching/TimeTable` with `response.ok` and login-page checks if invoked
 *    from another page on `*.huemed-univ.edu.vn`).
 * 2. Copies the minimal HTML to Clipboard and tracks actual success/failure before showing copy notices.
 * 3. Pre-opens a target window synchronously on the click gesture before async `CompressionStream('gzip')`
 *    to avoid browser popup blockers, then navigates it to `/#/?import=hash&p=...` (~4–6 KB client-side
 *    URL fragment that works even when Android WebAPK strips `window.opener`), with a clickable on-page
 *    action button if popups are blocked and automatic `postMessage` fallback if needed.
 * Note: Intentionally avoids literal `%` characters so browser bookmark URL parsers never corrupt the code.
 */
export const buildBookmarkletCode = (originOverride?: string): string => {
    const originLiteral = JSON.stringify(resolveSafeAppOrigin(originOverride));
    return (
        'javascript:(function(){' +
        `var o=${originLiteral};` +
        'function tip(m,u){var old=document.getElementById("tdytime-bm-tip");if(old)old.remove();var b=document.createElement("div");b.id="tdytime-bm-tip";b.style.cssText="position:fixed;bottom:16px;left:16px;right:16px;margin:0 auto;max-width:420px;z-index:2147483647;background:#0f172a;color:#fff;padding:12px 14px;border-radius:14px;font:600 13px/1.45 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.32);text-align:center";var s=document.createElement("div");s.textContent=m;b.appendChild(s);if(u){var a=document.createElement("a");a.href=u;a.target="_blank";a.rel="noopener";a.textContent="Mở TdyTime ngay";a.style.cssText="display:inline-block;margin-top:8px;padding:8px 16px;background:#2563eb;color:#fff;border-radius:10px;text-decoration:none;font-weight:700";a.onclick=function(){setTimeout(function(){b.remove();},300);};b.appendChild(a);}document.body.appendChild(b);setTimeout(function(){b.remove();},u?15000:5000);}' +
        'function cp(t){var ok=false;try{var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.cssText="position:fixed;top:-9999px;opacity:0";document.body.appendChild(a);a.select();ok=!!document.execCommand("copy");a.remove();}catch(e){}if(ok)return Promise.resolve(true);if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(function(){return true;}).catch(function(){return false;});}return Promise.resolve(false);}' +
        'function ext(doc){try{var ts=doc.querySelectorAll("table.table-bordered"),tbl=null;for(var i=0;i<ts.length;i++){if(ts[i].querySelector(".hitec-td-tkbTuan")){tbl=ts[i];break;}}if(tbl){var h5=doc.querySelector(".hitec-information h5")||document.querySelector(".hitec-information h5");var yr=doc.querySelector(".hitec-year")||document.querySelector(".hitec-year");return (h5?"<div class=\\"hitec-information\\">"+h5.outerHTML+"</div>":"")+(yr?yr.outerHTML:"")+tbl.outerHTML;}var fs=doc.querySelectorAll("iframe");for(var j=0;j<fs.length;j++){try{var fd=fs[j].contentDocument;if(fd){var r=ext(fd);if(r)return r;}}catch(fe){}}}catch(e){}return "";}' +
        'function nav(w,u){if(w&&!w.closed){try{w.location.replace(u);return w;}catch(e){}}return window.open(u,"_blank");}' +
        `function openPm(h,cpP,pw){var d=false,u=o+"/#/?import=bookmarklet",w=nav(pw,u);if(!w){cpP.then(function(ok){tip(ok?"Đã chép lịch UMS! Chạm nút bên dưới để mở TdyTime:":"Chạm nút bên dưới để mở TdyTime:",o+"/#/?import=clipboard");});return;}function onM(e){if(e.origin!==o||e.source!==w||!e.data||e.data.type!=="${BOOKMARKLET_READY_TYPE}")return;d=true;window.removeEventListener("message",onM);w.postMessage({type:"${BOOKMARKLET_PAYLOAD_TYPE}",nonce:e.data.nonce,html:h},o);tip("Đã gửi lịch giảng sang TdyTime!");}window.addEventListener("message",onM);setTimeout(function(){if(!d){window.removeEventListener("message",onM);cpP.then(function(ok){tip(ok?"Đã chép lịch UMS vào Clipboard! Nếu TdyTime chưa tự nạp, bấm Dán mã HTML từ Clipboard.":"Nếu TdyTime chưa tự nạp, hãy thử chạy lại Bookmarklet trên trang lịch UMS.",o+"/#/?import=clipboard");});}},6000);}` +
        'function send(h,pw){var cpP=cp(h);if(typeof CompressionStream==="function"){try{var cs=new CompressionStream("gzip"),wr=cs.writable.getWriter();wr.write(new TextEncoder().encode(h));wr.close();new Response(cs.readable).arrayBuffer().then(function(buf){var u=new Uint8Array(buf),s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);var p=btoa(s).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");if(p.length<=32000){var url=o+"/#/?import=hash&p="+p;var w=nav(pw,url);if(w){tip("Đang mở TdyTime với lịch giảng mới...");}else{tip("Đã lấy lịch UMS! Chạm nút bên dưới để mở TdyTime:",url);}}else{openPm(h,cpP,pw);}}).catch(function(){openPm(h,cpP,pw);});return;}catch(e){}}openPm(h,cpP,pw);}' +
        'var h=ext(document);if(h){var pw=null;try{pw=window.open("","_blank");}catch(e){}send(h,pw);return;}' +
        'if(/(^|\\.)huemed-univ\\.edu\\.vn$/i.test(location.hostname)){tip("Đang tải Lịch trình giảng dạy toàn học kỳ...");fetch("/giangvien/Teaching/TimeTable",{credentials:"include"}).then(function(r){if(!r.ok)throw new Error("http");return r.text().then(function(t){return {u:r.url||"",t:t};});}).then(function(res){var d=new DOMParser().parseFromString(res.t,"text/html"),eh=ext(d);if(eh){send(eh,null);}else if(/login|dangnhap|account/i.test(res.u)||d.querySelector("input[type=\\"password\\"]")){tip("Phiên đăng nhập UMS đã hết hạn. Hãy đăng nhập lại rồi bấm Bookmarklet.");}else{tip("Chưa thấy bảng lịch giảng UMS. Hãy mở mục Lịch trình giảng dạy rồi bấm lại.");}}).catch(function(){tip("Không tải được lịch UMS. Hãy mở mục Lịch trình giảng dạy rồi bấm lại.");});}else{tip("Chưa thấy bảng lịch giảng UMS trên trang này. Hãy mở trang Lịch trình giảng dạy UMS rồi bấm lại.");}' +
        '})();'
    );
};

export const TRUSTED_UMS_HOSTS = new Set(['cd.huemed-univ.edu.vn']);

/**
 * Determine whether a `postMessage` sender origin belongs to a confirmed trusted UMS portal or self.
 * Untrusted origins require explicit 1-tap user confirmation before overwriting existing schedules.
 */
export const isTrustedScheduleOrigin = (origin: string, selfOrigin?: string): boolean => {
    try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
        const resolvedSelf = resolveSafeAppOrigin(selfOrigin);
        if (parsed.origin === resolvedSelf) return true;
        const host = parsed.hostname.toLowerCase();
        return parsed.protocol === 'https:' && TRUSTED_UMS_HOSTS.has(host);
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
