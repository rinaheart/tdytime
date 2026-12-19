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

export { IOS_SHORTCUT_JS_SNIPPET } from './iosShortcut.service';
import { toPureAsciiJs } from './bookmarklet.utils';
export {
    BOOKMARKLET_DEFAULT_NAME_VI,
    BOOKMARKLET_DEFAULT_NAME_EN,
    BOOKMARK_EXPORT_FILENAME,
    buildNetscapeBookmarkHtml,
    buildScheduleExportFilename,
} from './bookmarklet.utils';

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
 * Build a zero-credential, cross-platform Bookmarklet (`javascript:...`) v2.1 designed for
 * Chrome Desktop, Chrome Android + Installed PWA (WebAPK), iOS Safari, and Chrome iOS:
 *
 * Key iOS & UX upgrades (v2.1):
 * 1. Pure ES5 + 100% pure-ASCII `\uXXXX` strings + RFC 3986 `encodeURIComponent` URI encoding so
 *    iOS Safari `NSURL` never rejects raw spaces, quotes, or Vietnamese UTF-8 characters.
 * 2. Robust UMS extractor scanning `table.table-bordered` + `.hitec-td-tkbTuan` fallback across the
 *    main document and same-origin iframes (with auto-fetch fallback on `*.huemed-univ.edu.vn`).
 * 3. Renders a clean in-page Cobalt Contrast action modal directly on UMS with two choices:
 *    - "Chuyển qua ứng dụng TdyTime / PWA" (copies to clipboard + opens `/#/?import=hash&p=...`
 *      or `postMessage` handshake inside a genuine user click gesture so iOS Safari never blocks it)
 *    - "Lưu Lịch giảng HTML" (auto-named `<TeacherAscii>-<Year>-<HKn>-<YYYYMMDD>.html`,
 *      e.g. `NguyenVanAn-20262027-HK1-20261218.html`)
 * 4. Built-in structured diagnostic logger with 1-tap "Sao chép log chẩn đoán / log lỗi" on both
 *    success and error states so users on iPhone can send exact diagnostics if anything fails.
 */
export const buildBookmarkletCode = (originOverride?: string): string => {
    const originLiteral = JSON.stringify(resolveSafeAppOrigin(originOverride));
    const rawBody =
        '(function(){' +
        `var o=${originLiteral};` +
        'var D={v:"2.1.0",ts:new Date().toISOString(),url:(location.origin||"")+(location.pathname||""),title:(document.title||"").slice(0,80),ua:(navigator.userAgent||"").slice(0,140),vw:window.innerWidth+"x"+window.innerHeight,ready:document.readyState,tables:0,tkbCells:0,iframes:0,iframeErr:0,fetchInfo:"",htmlLen:0,fileName:"",steps:[],err:""};' +
        'function st(s){if(D.steps.length<25)D.steps.push(s);}' +
        'function logText(){return "[TdyTime Bookmarklet Log v"+D.v+"]\\n"+JSON.stringify(D,null,2);}' +
        'function mkName(teacher,yr){' +
        'var t=(teacher||"").replace(/^\\s+|\\s+$/g,"");' +
        't=t.replace(/^(?:(?:P?GS|TS|ThS|BS|CKII|CKI|CK2|CK1|CN|KS|GV|ĐD|DD|Cô|Thầy)\\.?\\s*)+/i,"").replace(/^\\s+|\\s+$/g,"")||t;' +
        'try{t=t.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");}catch(e){}' +
        't=t.replace(/Đ/g,"D").replace(/đ/g,"d");' +
        'var ws=t.split(/[^A-Za-z0-9]+/),slug="";' +
        'for(var i=0;i<ws.length;i++){if(ws[i])slug+=ws[i].charAt(0).toUpperCase()+ws[i].slice(1).toLowerCase();}' +
        'if(!slug)slug="GiangVien";' +
        'var now=new Date(),yNow=now.getFullYear(),yTxt=yr||"";' +
        'var ym=yTxt.match(/(\\d{4})\\s*[-–—]\\s*(\\d{4})/);' +
        'var yTag=ym?(ym[1]+ym[2]):(String(yNow)+String(yNow+1));' +
        'var sm=yTxt.match(/h[ọo]c\\s*k[ỳy]\\s*:?\\s*(\\d+|h[èe])/i)||yTxt.match(/\\bHK\\s*(\\d+|h[èe])\\b/i);' +
        'var sTag="HK0";' +
        'if(sm&&sm[1]){sTag=/^h[èe]$/i.test(sm[1])?"HKHe":"HK"+sm[1];}' +
        'var mm=String(now.getMonth()+1),dd=String(now.getDate());' +
        'if(mm.length<2)mm="0"+mm;if(dd.length<2)dd="0"+dd;' +
        'return slug+"-"+yTag+"-"+sTag+"-"+String(yNow)+mm+dd+".html";' +
        '}' +
        'function cp(t){' +
        'var ok=false;' +
        'try{var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.cssText="position:fixed;top:-9999px;left:-9999px;opacity:0";document.body.appendChild(a);a.focus();a.select();try{a.setSelectionRange(0,t.length);}catch(se){}ok=!!document.execCommand("copy");a.remove();}catch(e){}' +
        'if(ok)return Promise.resolve(true);' +
        'if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(function(){return true;}).catch(function(){return false;});}' +
        'return Promise.resolve(false);' +
        '}' +
        'function findTbl(doc){' +
        'var ts=doc.querySelectorAll("table.table-bordered");' +
        'for(var i=0;i<ts.length;i++){if(ts[i].querySelector(".hitec-td-tkbTuan"))return ts[i];}' +
        'var cell=doc.querySelector(".hitec-td-tkbTuan");' +
        'if(cell){var p=cell.parentNode;while(p&&p.tagName!=="TABLE"){p=p.parentNode;}if(p&&p.tagName==="TABLE")return p;}' +
        'return null;' +
        '}' +
        'function ext(doc,top){' +
        'try{' +
        'if(top){D.tables=doc.querySelectorAll("table").length;D.tkbCells=doc.querySelectorAll(".hitec-td-tkbTuan").length;D.iframes=doc.querySelectorAll("iframe").length;}' +
        'var tbl=findTbl(doc);' +
        'if(tbl){' +
        'var h5=doc.querySelector(".hitec-information h5")||document.querySelector(".hitec-information h5");' +
        'var yr=doc.querySelector(".hitec-year")||document.querySelector(".hitec-year");' +
        'var teacher=h5?(h5.textContent||"").replace(/^\\s+|\\s+$/g,""):"";' +
        'var yrTxt=yr?(yr.textContent||"").replace(/^\\s+|\\s+$/g,""):"";' +
        'var fn=mkName(teacher,yrTxt);' +
        'var raw=(h5?"<div class=\\"hitec-information\\">"+h5.outerHTML+"</div>":"")+(yr?yr.outerHTML:"")+tbl.outerHTML;' +
        'var full="<!DOCTYPE html><html lang=\\"vi\\"><head><meta charset=\\"utf-8\\"><title>"+fn.replace(/\\.html$/,"")+"</title></head><body>"+raw+"</body></html>";' +
        'D.htmlLen=full.length;D.fileName=fn;' +
        'return {html:full,raw:raw,teacher:teacher,yrTxt:yrTxt,fileName:fn};' +
        '}' +
        'var fs=doc.querySelectorAll("iframe");' +
        'for(var j=0;j<fs.length;j++){try{var fd=fs[j].contentDocument;if(fd){var r=ext(fd,false);if(r){st("iframe_"+j);return r;}}}catch(fe){D.iframeErr++;}}' +
        '}catch(e){D.err="ext:"+(e&&e.message?e.message:String(e));}' +
        'return null;' +
        '}' +
        'function mkOverlay(title,sub,isErr){' +
        'var old=document.getElementById("tdytime-bm-modal");if(old)old.remove();' +
        'var wrap=document.createElement("div");wrap.id="tdytime-bm-modal";' +
        'wrap.style.cssText="position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box";' +
        'var card=document.createElement("div");' +
        'card.style.cssText="width:100%;max-width:410px;background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;box-sizing:border-box";' +
        'var hd=document.createElement("div");' +
        'hd.style.cssText="padding:14px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;background:"+(isErr?"#fef2f2":"#f8fafc");' +
        'var hInfo=document.createElement("div");hInfo.style.cssText="min-width:0;flex:1";' +
        'var hT=document.createElement("div");hT.textContent=title;hT.style.cssText="font-size:14px;font-weight:700;color:"+(isErr?"#b91c1c":"#0f172a")+";line-height:1.35";hInfo.appendChild(hT);' +
        'if(sub){var hS=document.createElement("div");hS.textContent=sub;hS.style.cssText="font-size:12px;color:#475569;margin-top:2px;word-break:break-word;line-height:1.4";hInfo.appendChild(hS);}' +
        'var xBtn=document.createElement("button");xBtn.type="button";xBtn.textContent="×";xBtn.setAttribute("aria-label","Đóng");' +
        'xBtn.style.cssText="width:32px;height:32px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;border-radius:8px;font-size:18px;line-height:1;cursor:pointer;flex-shrink:0";' +
        'function close(){wrap.remove();document.removeEventListener("keydown",onKey);}' +
        'function onKey(ev){if(ev.key==="Escape")close();}' +
        'document.addEventListener("keydown",onKey);' +
        'xBtn.onclick=close;wrap.onclick=function(ev){if(ev.target===wrap)close();};' +
        'hd.appendChild(hInfo);hd.appendChild(xBtn);card.appendChild(hd);' +
        'var body=document.createElement("div");body.style.cssText="padding:14px 16px;display:flex;flex-direction:column;gap:10px";card.appendChild(body);' +
        'wrap.appendChild(card);document.body.appendChild(wrap);' +
        'return {body:body,close:close};' +
        '}' +
        'function showStatus(el,msg,tone){el.style.display="block";el.textContent=msg;el.style.color=tone==="ok"?"#047857":tone==="err"?"#b91c1c":"#334155";el.style.background=tone==="ok"?"#f0fdf4":tone==="err"?"#fef2f2":"#f1f5f9";el.style.borderColor=tone==="ok"?"#bbf7d0":tone==="err"?"#fecaca":"#cbd5e1";}' +
        'function showErr(msg){' +
        'D.err=D.err?D.err+" | "+msg:msg;st("err_ui");' +
        'var ui=mkOverlay("TdyTime — Chưa lấy được lịch",msg,true);' +
        'var pre=document.createElement("pre");pre.textContent=logText();' +
        'pre.style.cssText="margin:0;padding:10px;max-height:140px;overflow:auto;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font:11px/1.4 monospace;color:#334155;white-space:pre-wrap;word-break:break-all";' +
        'ui.body.appendChild(pre);' +
        'var stBox=document.createElement("div");stBox.style.cssText="display:none;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;font-weight:600";ui.body.appendChild(stBox);' +
        'var cBtn=document.createElement("button");cBtn.type="button";cBtn.textContent="Sao chép log lỗi gửi hỗ trợ";' +
        'cBtn.style.cssText="width:100%;min-height:42px;padding:10px 14px;border:none;border-radius:8px;background:#0a3ec9;color:#ffffff;font-size:13px;font-weight:700;cursor:pointer";' +
        'cBtn.onclick=function(){cp(logText()).then(function(ok){showStatus(stBox,ok?"Đã sao chép log lỗi! Bạn có thể dán gửi cho nhà phát triển.":"Không chép được tự động — hãy bôi đen khung log ở trên để chép.",ok?"ok":"err");});};' +
        'ui.body.appendChild(cBtn);' +
        '}' +
        'function nav(w,u){if(w&&!w.closed){try{w.location.replace(u);return w;}catch(e){}}return window.open(u,"_blank");}' +
        `function openPm(h,cpP,pw,stBox,fallbackLink){var d=false,u=o+"/#/?import=bookmarklet",w=nav(pw,u);if(!w){cpP.then(function(ok){showStatus(stBox,ok?"Trình duyệt chặn tab mới — đã chép lịch vào Clipboard! Chạm liên kết bên dưới để mở TdyTime:":"Trình duyệt chặn tab mới — chạm liên kết bên dưới để mở TdyTime:",ok?"ok":"err");fallbackLink.href=o+"/#/?import=clipboard";fallbackLink.style.display="block";});return;}function onM(e){if(e.origin!==o||e.source!==w||!e.data||e.data.type!=="${BOOKMARKLET_READY_TYPE}")return;d=true;window.removeEventListener("message",onM);w.postMessage({type:"${BOOKMARKLET_PAYLOAD_TYPE}",nonce:e.data.nonce,html:h},o);st("pm_ok");showStatus(stBox,"Đã gửi lịch giảng sang TdyTime!","ok");}window.addEventListener("message",onM);setTimeout(function(){if(!d){window.removeEventListener("message",onM);cpP.then(function(ok){showStatus(stBox,ok?"Đã chép lịch UMS vào Clipboard! Nếu TdyTime (hoặc PWA trên iOS) chưa tự nạp, hãy mở TdyTime và bấm Dán mã HTML từ Clipboard.":"Nếu TdyTime chưa tự nạp, hãy thử tải tệp HTML hoặc sao chép log chẩn đoán.",ok?"ok":"err");});}},5500);}` +
        'function showChooser(res){' +
        'st("chooser_ui");' +
        'var sub=[res.teacher,res.yrTxt].filter(Boolean).join(" · ")||res.fileName;' +
        'var ui=mkOverlay("Cập nhật Lịch giảng TdyTime",sub,false);' +
        'var hashUrl="";' +
        'if(typeof CompressionStream==="function"){' +
        'try{var cs=new CompressionStream("gzip"),wr=cs.writable.getWriter();wr.write(new TextEncoder().encode(res.raw));wr.close();' +
        'new Response(cs.readable).arrayBuffer().then(function(buf){var u=new Uint8Array(buf),s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);var p=btoa(s).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");if(p.length<=32000){hashUrl=o+"/#/?import=hash&p="+p;st("gzip_ok");}}).catch(function(){st("gzip_err");});' +
        '}catch(ge){st("gzip_catch");}' +
        '}' +
        'var stBox=document.createElement("div");stBox.style.cssText="display:none;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;line-height:1.45;font-weight:500";' +
        'var fbLink=document.createElement("a");fbLink.target="_blank";fbLink.rel="noopener";fbLink.textContent="Mở TdyTime ngay";' +
        'fbLink.style.cssText="display:none;text-align:center;padding:10px 14px;border-radius:8px;background:#0a3ec9;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none";' +
        'var openBtn=document.createElement("button");openBtn.type="button";openBtn.textContent="Chuyển qua ứng dụng TdyTime / PWA";' +
        'openBtn.style.cssText="width:100%;min-height:44px;padding:10px 14px;border:none;border-radius:8px;background:#0a3ec9;color:#ffffff;font-size:13px;font-weight:700;cursor:pointer";' +
        'openBtn.onclick=function(){' +
        'st("click_open");var cpP=cp(res.html);' +
        'if(hashUrl){var w=window.open(hashUrl,"_blank");if(w){st("hash_open");showStatus(stBox,"Đang mở TdyTime với lịch mới! (Đã sao chép dự phòng vào Clipboard cho PWA iOS.)","ok");}else{fbLink.href=hashUrl;fbLink.style.display="block";showStatus(stBox,"Trình duyệt chặn mở tab mới — chạm nút bên dưới để mở TdyTime:","err");}return;}' +
        'var pw=null;try{pw=window.open("","_blank");}catch(pe){}' +
        'openPm(res.html,cpP,pw,stBox,fbLink);' +
        '};' +
        'var dlBtn=document.createElement("button");dlBtn.type="button";' +
        'dlBtn.style.cssText="width:100%;min-height:44px;padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#0f172a;font-size:13px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px";' +
        'var dlMain=document.createElement("span");dlMain.textContent="Lưu Lịch giảng HTML";' +
        'var dlSub=document.createElement("span");dlSub.textContent=res.fileName;dlSub.style.cssText="font:500 11px/1.3 monospace;color:#475569;word-break:break-all";' +
        'dlBtn.appendChild(dlMain);dlBtn.appendChild(dlSub);' +
        'dlBtn.onclick=function(){' +
        'st("click_dl");' +
        'try{var blob=new Blob([res.html],{type:"text/html;charset=utf-8"});var bu=URL.createObjectURL(blob);var a=document.createElement("a");a.href=bu;a.download=res.fileName;a.style.display="none";document.body.appendChild(a);a.click();setTimeout(function(){a.remove();try{URL.revokeObjectURL(bu);}catch(re){}},1500);st("dl_ok");showStatus(stBox,"Đã xuất tệp: "+res.fileName,"ok");}' +
        'catch(de){D.err="dl:"+(de&&de.message?de.message:String(de));showStatus(stBox,"Không tải được tệp trên trình duyệt này. Bạn có thể chọn Chuyển qua TdyTime hoặc Sao chép log.","err");}' +
        '};' +
        'var logBtn=document.createElement("button");logBtn.type="button";logBtn.textContent="Sao chép log chẩn đoán (khi cần báo lỗi)";' +
        'logBtn.style.cssText="width:100%;min-height:36px;padding:6px 10px;border:none;border-radius:6px;background:transparent;color:#64748b;font-size:11px;font-weight:600;cursor:pointer;text-decoration:underline";' +
        'logBtn.onclick=function(){cp(logText()).then(function(ok){showStatus(stBox,ok?"Đã sao chép log chẩn đoán vào Clipboard!":"Không sao chép được log.",ok?"ok":"err");});};' +
        'ui.body.appendChild(openBtn);ui.body.appendChild(dlBtn);ui.body.appendChild(stBox);ui.body.appendChild(fbLink);ui.body.appendChild(logBtn);' +
        '}' +
        'try{' +
        'st("init");' +
        'var found=ext(document,true);' +
        'if(found){st("found_main");showChooser(found);return;}' +
        'if(/(^|\\.)huemed-univ\\.edu\\.vn$/i.test(location.hostname)){' +
        'st("fetch_start");' +
        'var loading=mkOverlay("Cập nhật Lịch giảng TdyTime","Đang tải Lịch trình giảng dạy toàn học kỳ từ UMS...",false);' +
        'fetch("/giangvien/Teaching/TimeTable",{credentials:"include"})' +
        '.then(function(r){D.fetchInfo="status="+r.status+" path="+(r.url?r.url.replace(/^https?:\\/\\/[^/]+/,"").split("?")[0]:"");if(!r.ok)throw new Error("HTTP_"+r.status);return r.text().then(function(t){return {u:r.url||"",t:t};});})' +
        '.then(function(res){' +
        'var d=new DOMParser().parseFromString(res.t,"text/html"),eh=ext(d,false);' +
        'if(eh){st("fetch_ok");loading.close();showChooser(eh);return;}' +
        'loading.close();' +
        'if(/login|dangnhap|account/i.test(res.u)||d.querySelector("input[type=\\"password\\"]")){showErr("Phiên đăng nhập UMS đã hết hạn. Hãy đăng nhập lại rồi bấm Bookmarklet.");return;}' +
        'showErr("Chưa thấy bảng lịch giảng UMS. Hãy mở mục Lịch trình giảng dạy rồi bấm lại.");' +
        '}).catch(function(fe){loading.close();D.err="fetch:"+(fe&&fe.message?fe.message:String(fe));showErr("Không tải được lịch UMS. Hãy mở mục Lịch trình giảng dạy rồi bấm lại.");});' +
        'return;' +
        '}' +
        'showErr("Chưa thấy bảng lịch giảng UMS trên trang này. Hãy mở trang Lịch trình giảng dạy UMS rồi bấm lại.");' +
        '}catch(err){showErr("Lỗi khi đọc trang lịch UMS: "+(err&&err.message?err.message:String(err)));}' +
        '})();';

    return `javascript:${encodeURIComponent(toPureAsciiJs(rawBody))}`;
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
