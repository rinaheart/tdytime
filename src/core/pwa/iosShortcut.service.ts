/**
 * Apple Shortcuts (iOS / iPadOS) Distribution, Plist Compiler & UMS Extractor Service
 *
 * Single source of truth for:
 * 1. Bookmarklet-grade UMS timetable JavaScript extractor for Apple Shortcuts v2.1.0
 *    (`Run JavaScript on Web Page` -> `completion(...)`) with:
 *    - Same-origin iframe scanning + `.hitec-td-tkbTuan` fallback
 *    - Auto-fetch fallback on `*.huemed-univ.edu.vn` + login-expiry detection
 *    - Auto-generated standardized filename (`NguyenVanAn-20262027-HK1-20261218.html`)
 *    - Full structured diagnostic logging + 8s safety timeout so `completion(...)` never hangs
 * 2. Deterministic Apple Shortcuts XML Property List (`WFWorkflowActions`) compiler
 *    building the unified "TdyTime UMS" shortcut:
 *    - Empty-result guard (`WFCondition: 101` with `WFStringContentItem` coercion) -> Alert + Log
 *    - `TDYTIME_ERR:` guard (`WFCondition: 8` with `WFStringContentItem` coercion + fixed
 *      `WFTextTokenString` input on `text.replace`) -> Copies error log to Clipboard + Alert -> Exit
 *    - Success Menu (4 options):
 *      1) Chuyển qua TdyTime (Safari)
 *      2) Chuyển qua TdyTime (PWA Màn hình chính) — visible Alert (never silent Notification)
 *      3) Lưu Lịch giảng HTML (auto-named `NguyenVanAn-20262027-HK1-20261218.html` via Files)
 *      4) Sao chép log chẩn đoán (Hỗ trợ lỗi)
 * 3. Hybrid distribution channel resolver (`icloud` > `signed-file` > `pending-sign`)
 *    guaranteeing iOS 15-18+ never receives an unsigned `.shortcut` payload.
 *
 * Invariant: Pure TypeScript with zero React/DOM/`@/*` imports so both browser bundles
 * and Node.js build/signing scripts can share the exact same logic.
 */

export const IOS_SHORTCUT_NAME = 'TdyTime UMS';
export const IOS_SHORTCUT_FILE_NAME = 'TdyTime-UMS.shortcut';
export const IOS_SHORTCUT_DOWNLOAD_PATH = '/shortcuts/TdyTime-UMS.shortcut';
export const IOS_SHORTCUT_MANIFEST_PATH = '/shortcuts/manifest.json';
export const IOS_SHORTCUT_VERSION = '2.1.0';
export const IOS_SHORTCUT_ERROR_PREFIX = 'TDYTIME_ERR:';
export const IOS_SHORTCUT_RELEASES_URL = 'https://github.com/rinaheart/tdytime/releases';
export const IOS_SHORTCUT_DEFAULT_ORIGIN = 'https://time.tdy.io.vn';

/**
 * Optional permanent iCloud Shortcut sharing link (`https://www.icloud.com/shortcuts/<id>`).
 * Can also be overridden at build time via `VITE_IOS_SHORTCUT_ICLOUD_URL` without editing source code.
 */
export const IOS_SHORTCUT_DEFAULT_ICLOUD_URL = '';

/** Deterministic uppercase UUIDs for byte-reproducible Apple Shortcuts action graphs */
export const IOS_SHORTCUT_UUIDS = {
    runJs: '1F4C9B8E-3D12-4A7C-9E5A-202612180001',
    ifEmptyGroup: '1F4C9B8E-3D12-4A7C-9E5A-202612180002',
    ifErrorGroup: '1F4C9B8E-3D12-4A7C-9E5A-202612180003',
    stripErrorPrefix: '1F4C9B8E-3D12-4A7C-9E5A-202612180004',
    menuGroup: '1F4C9B8E-3D12-4A7C-9E5A-202612180005',
    matchFileName: '1F4C9B8E-3D12-4A7C-9E5A-202612180006',
    cleanFileName: '1F4C9B8E-3D12-4A7C-9E5A-202612180007',
    namedHtmlFile: '1F4C9B8E-3D12-4A7C-9E5A-202612180008',
    matchDiagLog: '1F4C9B8E-3D12-4A7C-9E5A-202612180009',
    cleanDiagLog: '1F4C9B8E-3D12-4A7C-9E5A-202612180010',
} as const;

export const IOS_SHORTCUT_MENU_LABELS = {
    prompt: 'Đã lấy lịch giảng UMS! Chọn thao tác:',
    safari: 'Chuyển qua TdyTime (Safari)',
    pwa: 'Chuyển qua TdyTime (PWA Màn hình chính)',
    saveHtml: 'Lưu Lịch giảng HTML (vào Tệp)',
    copyLog: 'Sao chép log chẩn đoán (Hỗ trợ lỗi)',
} as const;

export interface IosShortcutManifest {
    version: string;
    name: string;
    fileName: string;
    downloadPath: string;
    signed: boolean;
    icloudUrl: string;
    sha256: string;
    updatedAt: string;
}

export type IosShortcutDistributionMode = 'icloud' | 'signed-file' | 'pending-sign';

export interface IosShortcutDistribution {
    mode: IosShortcutDistributionMode;
    version: string;
    primaryUrl: string | null;
    icloudUrl: string | null;
    signedDownloadUrl: string | null;
    releasesUrl: string;
    fileName: string;
    sha256: string;
    updatedAt: string;
}

const ICLOUD_SHORTCUT_PATH_REGEX = /^\/shortcuts\/[A-Za-z0-9_-]{8,64}\/?$/;

/** Resolve a safe http/https origin with canonical production fallback */
const normalizeOrigin = (originOverride?: string): string => {
    const raw = (originOverride || '').trim();
    if (raw) {
        try {
            const parsed = new URL(raw);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                return parsed.origin;
            }
        } catch {
            // Fall through to default production origin
        }
    }
    return IOS_SHORTCUT_DEFAULT_ORIGIN;
};

/**
 * Strictly validate an official Apple iCloud Shortcut sharing URL.
 * Accepts only `https://www.icloud.com/shortcuts/<id>` or `https://icloud.com/shortcuts/<id>`.
 */
export const isValidIcloudShortcutUrl = (candidate: unknown): candidate is string => {
    if (typeof candidate !== 'string') return false;
    const trimmed = candidate.trim();
    if (!trimmed) return false;

    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase();
        if (host !== 'www.icloud.com' && host !== 'icloud.com') return false;
        if (parsed.username || parsed.password || parsed.port) return false;
        if (!ICLOUD_SHORTCUT_PATH_REGEX.test(parsed.pathname)) return false;
        return true;
    } catch {
        return false;
    }
};

/**
 * Build the upgraded Bookmarklet-grade UMS timetable extraction script for Apple Shortcuts v2.1.0
 * (`Run JavaScript on Web Page`).
 *
 * Capabilities:
 * 1. Scans active document & same-origin iframes for `table.table-bordered` or fallback `.hitec-td-tkbTuan`.
 * 2. Auto-fetches `/giangvien/Teaching/TimeTable` on `*.huemed-univ.edu.vn` with login expiry detection.
 * 3. Wraps output as standalone UTF-8 HTML preceded by compact HTML comments carrying the exact
 *    auto-generated filename (`TDYTIME_FILE:<Name>.html`) and JSON diagnostic log (`TDYTIME_LOG:{...}`).
 * 4. Guarantees `completion(...)` invocation (including an 8-second timeout guard) and prefixes all
 *    errors with `TDYTIME_ERR:` plus the full diagnostic log so iOS Shortcuts never fails silently.
 */
export const buildIosShortcutJsCode = (): string => {
    const errPrefix = JSON.stringify(IOS_SHORTCUT_ERROR_PREFIX);
    return (
        '(function(){' +
        `var P=${errPrefix};` +
        'var D={v:"2.1.0",ts:new Date().toISOString(),url:(location.origin||"")+(location.pathname||""),title:(document.title||"").slice(0,80),ua:(navigator.userAgent||"").slice(0,140),ready:document.readyState,tables:0,tkbCells:0,iframes:0,iframeErr:0,fetchInfo:"",htmlLen:0,fileName:"",steps:[],err:""};' +
        'var done=false,timer=null;' +
        'function st(s){if(D.steps.length<25)D.steps.push(s);}' +
        'function fin(v){if(done)return;done=true;if(timer)clearTimeout(timer);completion(v);}' +
        'function fail(msg){D.err=D.err?D.err+" | "+msg:msg;st("fail");fin(P+msg+"\\n\\n[TdyTime iOS Shortcut Log v"+D.v+"]\\n"+JSON.stringify(D));}' +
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
        'D.fileName=fn;D.htmlLen=raw.length;st("ext_ok");' +
        'var safeLog=JSON.stringify(D).replace(/--/g,"- -");' +
        'return "<!--TDYTIME_FILE:"+fn+"-->\\n<!--TDYTIME_LOG:"+safeLog+"-->\\n<!DOCTYPE html><html lang=\\"vi\\"><head><meta charset=\\"utf-8\\"><title>"+fn.replace(/\\.html$/,"")+"</title></head><body>"+raw+"</body></html>";' +
        '}' +
        'var fs=doc.querySelectorAll("iframe");' +
        'for(var j=0;j<fs.length;j++){' +
        'try{var fd=fs[j].contentDocument;if(fd){var r=ext(fd,false);if(r){st("iframe_"+j);return r;}}}catch(fe){D.iframeErr++;}' +
        '}' +
        '}catch(e){D.err="ext:"+(e&&e.message?e.message:String(e));}' +
        'return "";' +
        '}' +
        'try{' +
        'st("init");' +
        'timer=setTimeout(function(){fail("Quá thời gian đọc trang lịch UMS (8 giây). Hãy tải lại trang rồi chạy lại phím tắt.");},8000);' +
        'var h=ext(document,true);' +
        'if(h){fin(h);return;}' +
        'if(/(^|\\.)huemed-univ\\.edu\\.vn$/i.test(location.hostname)){' +
        'st("fetch_start");' +
        'fetch("/giangvien/Teaching/TimeTable",{credentials:"include"})' +
        '.then(function(r){D.fetchInfo="status="+r.status+" path="+(r.url?r.url.replace(/^https?:\\/\\/[^/]+/,"").split("?")[0]:"");if(!r.ok)throw new Error("HTTP_"+r.status);return r.text().then(function(t){return {u:r.url||"",t:t};});})' +
        '.then(function(res){' +
        'var d=new DOMParser().parseFromString(res.t,"text/html"),eh=ext(d,false);' +
        'if(eh){st("fetch_ok");fin(eh);return;}' +
        'if(/login|dangnhap|account/i.test(res.u)||d.querySelector("input[type=\\"password\\"]")){' +
        'fail("Phiên đăng nhập UMS đã hết hạn. Hãy đăng nhập lại trên Safari rồi chạy lại phím tắt.");return;' +
        '}' +
        'fail("Chưa thấy bảng lịch giảng UMS. Hãy mở mục Lịch trình giảng dạy rồi thử lại.");' +
        '})' +
        '.catch(function(fe){D.err="fetch:"+(fe&&fe.message?fe.message:String(fe));fail("Không tải được lịch UMS. Hãy mở mục Lịch trình giảng dạy rồi thử lại.");});' +
        'return;' +
        '}' +
        'fail("Trang này chưa có bảng lịch giảng UMS. Hãy mở trang Lịch trình giảng dạy UMS trên Safari rồi bấm Chia sẻ -> TdyTime UMS.");' +
        '}catch(err){' +
        'fail("Không thể đọc trang lịch UMS: "+(err&&err.message?err.message:String(err)));' +
        '}' +
        '})();'
    );
};

/** Upgraded single-source JS snippet used in both the signed `.shortcut` file and manual fallback */
export const IOS_SHORTCUT_JS_SNIPPET = buildIosShortcutJsCode();

type PlistPrimitive = string | number | boolean;
export type PlistValue = PlistPrimitive | PlistValue[] | { [key: string]: PlistValue };

/** Minimal XML escaper for Apple Property List serialization */
const escapeXml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

/** Serialize a JS value tree into deterministic, Apple-valid XML Property List nodes */
export const serializePlistNode = (value: PlistValue, indent = '\t'): string => {
    if (typeof value === 'string') {
        return `${indent}<string>${escapeXml(value)}</string>`;
    }
    if (typeof value === 'boolean') {
        return `${indent}<${value ? 'true' : 'false'}/>`;
    }
    if (typeof value === 'number') {
        if (Number.isInteger(value)) {
            return `${indent}<integer>${value}</integer>`;
        }
        return `${indent}<real>${value}</real>`;
    }
    if (Array.isArray(value)) {
        if (value.length === 0) {
            return `${indent}<array/>`;
        }
        const items = value.map((item) => serializePlistNode(item, `${indent}\t`)).join('\n');
        return `${indent}<array>\n${items}\n${indent}</array>`;
    }
    const entries = Object.entries(value);
    if (entries.length === 0) {
        return `${indent}<dict/>`;
    }
    const body = entries
        .map(([k, v]) => `${indent}\t<key>${escapeXml(k)}</key>\n${serializePlistNode(v, `${indent}\t`)}`)
        .join('\n');
    return `${indent}<dict>\n${body}\n${indent}</dict>`;
};

const makeTokenAttachment = (
    outputUUID: string,
    outputName: string,
    coerceAsString = false,
): { [key: string]: PlistValue } => {
    const inner: { [key: string]: PlistValue } = {
        OutputName: outputName,
        OutputUUID: outputUUID,
        Type: 'ActionOutput',
    };
    if (coerceAsString) {
        inner.Aggrandizements = [
            {
                CoercionItemClass: 'WFStringContentItem',
                Type: 'WFCoercionVariableAggrandizement',
            },
        ];
    }
    return {
        Value: inner,
        WFSerializationType: 'WFTextTokenAttachment',
    };
};

const makeTokenString = (
    outputUUID: string,
    outputName: string,
    prefix = '',
    suffix = '',
): { [key: string]: PlistValue } => {
    const objectReplacementChar = '\uFFFC';
    const rangeKey = `{${prefix.length}, 1}`;
    return {
        Value: {
            attachmentsByRange: {
                [rangeKey]: {
                    OutputName: outputName,
                    OutputUUID: outputUUID,
                    Type: 'ActionOutput',
                },
            },
            string: `${prefix}${objectReplacementChar}${suffix}`,
        },
        WFSerializationType: 'WFTextTokenString',
    };
};

/**
 * Build the structured Apple Shortcuts workflow dictionary (`WFWorkflowActions` + metadata)
 * for the unified **TdyTime UMS** v2.1.0 Shortcut:
 * 1. Run JavaScript on Safari Web Page (`WFSafariWebPageContentItem` input)
 * 2. Guard 1: If result has no value (`WFCondition: 101`, coerced to String) ->
 *    Copy diagnostic hint to Clipboard -> Show Alert -> Stop
 * 3. Guard 2: If result begins with `TDYTIME_ERR:` (`WFCondition: 8`, coerced to String) ->
 *    Strip prefix (valid `WFTextTokenString` input) -> Copy full error+log to Clipboard -> Show Alert -> Stop
 * 4. Copy extracted HTML to Clipboard
 * 5. Choose from Menu:
 *    - Chuyển qua TdyTime (Safari) -> Open URL `/#/?import=clipboard`
 *    - Chuyển qua TdyTime (PWA Màn hình chính) -> Show visible Alert confirming clipboard ready
 *    - Lưu Lịch giảng HTML (vào Tệp) -> Extract `TDYTIME_FILE:...` -> Set Name -> Save File (`Files`)
 *    - Sao chép log chẩn đoán (Hỗ trợ lỗi) -> Extract `TDYTIME_LOG:...` -> Copy to Clipboard -> Show Alert
 */
export const buildIosShortcutWorkflowObject = (originOverride?: string): { [key: string]: PlistValue } => {
    const safeOrigin = normalizeOrigin(originOverride);
    const clipboardImportUrl = `${safeOrigin}/#/?import=clipboard`;

    const jsOutputToken = makeTokenAttachment(IOS_SHORTCUT_UUIDS.runJs, 'JavaScript Result', false);
    const jsOutputStringToken = makeTokenAttachment(IOS_SHORTCUT_UUIDS.runJs, 'JavaScript Result', true);
    const jsOutputTextString = makeTokenString(IOS_SHORTCUT_UUIDS.runJs, 'JavaScript Result');

    const strippedErrorToken = makeTokenAttachment(IOS_SHORTCUT_UUIDS.stripErrorPrefix, 'Updated Text', false);
    const strippedErrorAlertString = makeTokenString(
        IOS_SHORTCUT_UUIDS.stripErrorPrefix,
        'Updated Text',
        '',
        '\n\n(Log lỗi đã được tự động chép vào Clipboard để bạn gửi hỗ trợ.)',
    );

    const matchedFileTextString = makeTokenString(IOS_SHORTCUT_UUIDS.matchFileName, 'Matches');
    const cleanFileNameString = makeTokenString(IOS_SHORTCUT_UUIDS.cleanFileName, 'Updated Text');
    const namedFileToken = makeTokenAttachment(IOS_SHORTCUT_UUIDS.namedHtmlFile, 'Renamed Item', false);

    const matchedLogTextString = makeTokenString(IOS_SHORTCUT_UUIDS.matchDiagLog, 'Matches');
    const cleanLogToken = makeTokenAttachment(IOS_SHORTCUT_UUIDS.cleanDiagLog, 'Updated Text', false);

    const emptyDiagMessage =
        '[TdyTime iOS Shortcut Log v2.1.0] ERR_EMPTY_JS_RESULT: Safari không trả về dữ liệu JavaScript. Kiểm tra: (1) Đang mở UMS bằng Safari (không phải Chrome), (2) Cài đặt iOS -> Phím tắt -> Nâng cao -> bật Cho phép chạy tập lệnh.';

    return {
        WFWorkflowClientVersion: '2700.0',
        WFWorkflowHasOutputFallback: false,
        WFWorkflowHasShortcutInputVariables: true,
        WFWorkflowIcon: {
            WFWorkflowIconGlyphNumber: 59771,
            WFWorkflowIconStartColor: 431817727,
        },
        WFWorkflowImportQuestions: [],
        WFWorkflowInputContentItemClasses: ['WFSafariWebPageContentItem'],
        WFWorkflowMinimumClientVersion: 900,
        WFWorkflowMinimumClientVersionString: '900',
        WFWorkflowNoInputBehavior: {
            Name: 'WFWorkflowNoInputBehaviorShowError',
            Parameters: {
                Error: 'Hãy mở trang Lịch trình giảng dạy UMS trên Safari (không chạy trực tiếp trong ứng dụng Phím tắt), bấm Chia sẻ rồi chọn TdyTime UMS.',
            },
        },
        WFWorkflowOutputContentItemClasses: [],
        WFWorkflowTypes: ['ActionExtension'],
        WFWorkflowActions: [
            // 1. Run Bookmarklet-grade UMS extraction JavaScript on the Safari web page
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.runjavascriptonwebpage',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.runJs,
                    WFInput: {
                        Value: {
                            Type: 'ExtensionInput',
                        },
                        WFSerializationType: 'WFTextTokenAttachment',
                    },
                    WFJavaScript: buildIosShortcutJsCode(),
                },
            },
            // 2. Empty-output guard: If JavaScript Result does not have any value (WFCondition = 101)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifEmptyGroup,
                    WFCondition: 101,
                    WFControlFlowMode: 0,
                    WFInput: {
                        Type: 'Variable',
                        Variable: jsOutputStringToken,
                    },
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setclipboard',
                WFWorkflowActionParameters: {
                    WFInput: emptyDiagMessage,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.alert',
                WFWorkflowActionParameters: {
                    WFAlertActionCancelButtonShown: false,
                    WFAlertActionMessage:
                        'TdyTime UMS không nhận được phản hồi từ Safari.\n\nHãy kiểm tra:\n1. Mở UMS bằng Safari (không phải Chrome iOS).\n2. Cài đặt iOS → Phím tắt → Nâng cao → bật "Cho phép chạy tập lệnh".\n\n(Log lỗi đã được chép vào Clipboard.)',
                    WFAlertActionTitle: `${IOS_SHORTCUT_NAME} — Lỗi thực thi`,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.exit',
                WFWorkflowActionParameters: {},
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifEmptyGroup,
                    WFControlFlowMode: 2,
                },
            },
            // 3. Error guard: If result begins with TDYTIME_ERR: (WFCondition = 8, coerced to String)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifErrorGroup,
                    WFCondition: 8,
                    WFConditionalActionString: IOS_SHORTCUT_ERROR_PREFIX,
                    WFControlFlowMode: 0,
                    WFInput: {
                        Type: 'Variable',
                        Variable: jsOutputStringToken,
                    },
                },
            },
            // 3a. Strip TDYTIME_ERR: prefix using valid WFTextTokenString WFInput
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.replace',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.stripErrorPrefix,
                    WFInput: jsOutputTextString,
                    WFReplaceTextCaseSensitive: true,
                    WFReplaceTextFind: IOS_SHORTCUT_ERROR_PREFIX,
                    WFReplaceTextRegularExpression: false,
                    WFReplaceTextReplace: '',
                },
            },
            // 3b. Copy full Vietnamese reason + diagnostic JSON log to Clipboard for support
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setclipboard',
                WFWorkflowActionParameters: {
                    WFInput: strippedErrorToken,
                },
            },
            // 3c. Show visible alert with exact reason + diagnostic log
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.alert',
                WFWorkflowActionParameters: {
                    WFAlertActionCancelButtonShown: false,
                    WFAlertActionMessage: strippedErrorAlertString,
                    WFAlertActionTitle: `${IOS_SHORTCUT_NAME} — Chưa lấy được lịch`,
                },
            },
            // 3d. Stop Shortcut immediately
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.exit',
                WFWorkflowActionParameters: {},
            },
            // 3e. End If
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifErrorGroup,
                    WFControlFlowMode: 2,
                },
            },
            // 4. Copy extracted standalone UMS HTML to Clipboard
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setclipboard',
                WFWorkflowActionParameters: {
                    WFInput: jsOutputToken,
                },
            },
            // 5. Action Chooser Menu (Safari / PWA / Save HTML File / Copy Diagnostic Log)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 0,
                    WFMenuItems: [
                        IOS_SHORTCUT_MENU_LABELS.safari,
                        IOS_SHORTCUT_MENU_LABELS.pwa,
                        IOS_SHORTCUT_MENU_LABELS.saveHtml,
                        IOS_SHORTCUT_MENU_LABELS.copyLog,
                    ],
                    WFMenuPrompt: IOS_SHORTCUT_MENU_LABELS.prompt,
                },
            },
            // 5a. Branch 1: Open TdyTime in Safari at /#/?import=clipboard
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 1,
                    WFMenuItemTitle: IOS_SHORTCUT_MENU_LABELS.safari,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.openurl',
                WFWorkflowActionParameters: {
                    WFInput: clipboardImportUrl,
                },
            },
            // 5b. Branch 2: Home Screen PWA — show guaranteed visible Alert (never silent notification)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 1,
                    WFMenuItemTitle: IOS_SHORTCUT_MENU_LABELS.pwa,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.alert',
                WFWorkflowActionParameters: {
                    WFAlertActionCancelButtonShown: false,
                    WFAlertActionMessage:
                        'Đã sao chép lịch giảng UMS vào Clipboard!\nHãy mở biểu tượng TdyTime trên Màn hình chính rồi bấm "Dán mã HTML từ Clipboard".',
                    WFAlertActionTitle: 'TdyTime — Đã sao chép lịch UMS',
                },
            },
            // 5c. Branch 3: Save auto-named HTML file (`NguyenVanAn-20262027-HK1-20261218.html`) to Files
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 1,
                    WFMenuItemTitle: IOS_SHORTCUT_MENU_LABELS.saveHtml,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.match',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.matchFileName,
                    WFMatchTextCaseSensitive: true,
                    WFMatchTextPattern: 'TDYTIME_FILE:[A-Za-z0-9._-]+',
                    text: jsOutputTextString,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.replace',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.cleanFileName,
                    WFInput: matchedFileTextString,
                    WFReplaceTextCaseSensitive: true,
                    WFReplaceTextFind: 'TDYTIME_FILE:',
                    WFReplaceTextRegularExpression: false,
                    WFReplaceTextReplace: '',
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setitemname',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.namedHtmlFile,
                    WFDontIncludeFileExtension: true,
                    WFInput: jsOutputToken,
                    WFName: cleanFileNameString,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.documentpicker.save',
                WFWorkflowActionParameters: {
                    WFAskWhereToSave: true,
                    WFInput: namedFileToken,
                },
            },
            // 5d. Branch 4: Copy Diagnostic Log to Clipboard + Alert confirmation
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 1,
                    WFMenuItemTitle: IOS_SHORTCUT_MENU_LABELS.copyLog,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.match',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.matchDiagLog,
                    WFMatchTextCaseSensitive: true,
                    WFMatchTextPattern: 'TDYTIME_LOG:\\{[^\\n]+\\}',
                    text: jsOutputTextString,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.replace',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.cleanDiagLog,
                    WFInput: matchedLogTextString,
                    WFReplaceTextCaseSensitive: true,
                    WFReplaceTextFind: 'TDYTIME_LOG:',
                    WFReplaceTextRegularExpression: false,
                    WFReplaceTextReplace: '',
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setclipboard',
                WFWorkflowActionParameters: {
                    WFInput: cleanLogToken,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.alert',
                WFWorkflowActionParameters: {
                    WFAlertActionCancelButtonShown: false,
                    WFAlertActionMessage:
                        'Đã sao chép log chẩn đoán vào Clipboard! Bạn có thể dán gửi cho nhà phát triển để kiểm tra.',
                    WFAlertActionTitle: 'TdyTime — Log chẩn đoán',
                },
            },
            // 5e. End Menu
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 2,
                },
            },
        ],
    };
};

/** Compile the complete Apple Shortcuts XML Property List document string */
export const buildIosShortcutPlistXml = (originOverride?: string): string => {
    const workflow = buildIosShortcutWorkflowObject(originOverride);
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
        '<plist version="1.0">\n' +
        `${serializePlistNode(workflow, '')}\n` +
        '</plist>\n'
    );
};

/** Parse and sanitize static `/shortcuts/manifest.json` payload defensively */
export const parseIosShortcutManifest = (raw: unknown): IosShortcutManifest | null => {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const version = typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : IOS_SHORTCUT_VERSION;
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : IOS_SHORTCUT_NAME;
    const fileName = typeof obj.fileName === 'string' && obj.fileName.trim() ? obj.fileName.trim() : IOS_SHORTCUT_FILE_NAME;
    const rawPath = typeof obj.downloadPath === 'string' ? obj.downloadPath.trim() : '';
    const downloadPath = rawPath.startsWith('/shortcuts/') && rawPath.endsWith('.shortcut')
        ? rawPath
        : IOS_SHORTCUT_DOWNLOAD_PATH;
    const signed = obj.signed === true;
    const icloudUrl = isValidIcloudShortcutUrl(obj.icloudUrl) ? obj.icloudUrl.trim() : '';
    const sha256 = typeof obj.sha256 === 'string' ? obj.sha256.trim() : '';
    const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt.trim() : '';

    return {
        version,
        name,
        fileName,
        downloadPath,
        signed,
        icloudUrl,
        sha256,
        updatedAt,
    };
};

/**
 * Resolve the active iOS Shortcut installation channel using hybrid priority:
 * 1. Official iCloud Shortcut Link (env override -> manifest -> default constant)
 * 2. Apple-signed `.shortcut` file hosted at `/shortcuts/TdyTime-UMS.shortcut` (`signed === true`)
 * 3. `pending-sign` fallback (never exposes an unsigned `.shortcut` file to iOS 15-18+)
 */
export const resolveIosShortcutDistribution = (
    manifest: IosShortcutManifest | null,
    envIcloudUrl?: string,
): IosShortcutDistribution => {
    const resolvedIcloudUrl =
        (isValidIcloudShortcutUrl(envIcloudUrl) && envIcloudUrl.trim()) ||
        (manifest && isValidIcloudShortcutUrl(manifest.icloudUrl) && manifest.icloudUrl.trim()) ||
        (isValidIcloudShortcutUrl(IOS_SHORTCUT_DEFAULT_ICLOUD_URL) && IOS_SHORTCUT_DEFAULT_ICLOUD_URL.trim()) ||
        null;

    const signedDownloadUrl = manifest?.signed ? manifest.downloadPath : null;
    const version = manifest?.version || IOS_SHORTCUT_VERSION;
    const fileName = manifest?.fileName || IOS_SHORTCUT_FILE_NAME;
    const sha256 = manifest?.sha256 || '';
    const updatedAt = manifest?.updatedAt || '';

    if (resolvedIcloudUrl) {
        return {
            mode: 'icloud',
            version,
            primaryUrl: resolvedIcloudUrl,
            icloudUrl: resolvedIcloudUrl,
            signedDownloadUrl,
            releasesUrl: IOS_SHORTCUT_RELEASES_URL,
            fileName,
            sha256,
            updatedAt,
        };
    }

    if (signedDownloadUrl) {
        return {
            mode: 'signed-file',
            version,
            primaryUrl: signedDownloadUrl,
            icloudUrl: null,
            signedDownloadUrl,
            releasesUrl: IOS_SHORTCUT_RELEASES_URL,
            fileName,
            sha256,
            updatedAt,
        };
    }

    return {
        mode: 'pending-sign',
        version,
        primaryUrl: null,
        icloudUrl: null,
        signedDownloadUrl: null,
        releasesUrl: IOS_SHORTCUT_RELEASES_URL,
        fileName,
        sha256,
        updatedAt,
    };
};

/** Fetch `/shortcuts/manifest.json` safely with zero throw on offline/missing states */
export const fetchIosShortcutManifest = async (signal?: AbortSignal): Promise<IosShortcutManifest | null> => {
    if (typeof fetch !== 'function') return null;
    try {
        const res = await fetch(IOS_SHORTCUT_MANIFEST_PATH, {
            cache: 'no-cache',
            signal,
        });
        if (!res.ok) return null;
        const json = await res.json();
        return parseIosShortcutManifest(json);
    } catch {
        return null;
    }
};
