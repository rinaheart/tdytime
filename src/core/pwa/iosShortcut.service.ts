/**
 * Apple Shortcuts (iOS / iPadOS) Distribution, Plist Compiler & UMS Extractor Service
 *
 * Single source of truth for:
 * 1. Bookmarklet-grade UMS timetable JavaScript extractor for Apple Shortcuts
 *    (`Run JavaScript on Web Page` -> `completion(...)`) with same-origin iframe scanning,
 *    auto-fetch fallback on `*.huemed-univ.edu.vn`, and login-expiry detection.
 * 2. Deterministic Apple Shortcuts XML Property List (`WFWorkflowActions`) compiler
 *    building the unified "TdyTime UMS" shortcut (Error guard -> Clipboard -> Safari/PWA menu).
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
export const IOS_SHORTCUT_VERSION = '2.0.0';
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
    runJs: '1F4C9B8E-3D12-4A7C-9E5A-202612130001',
    ifErrorGroup: '1F4C9B8E-3D12-4A7C-9E5A-202612130002',
    stripErrorPrefix: '1F4C9B8E-3D12-4A7C-9E5A-202612130003',
    menuGroup: '1F4C9B8E-3D12-4A7C-9E5A-202612130004',
} as const;

export const IOS_SHORTCUT_MENU_LABELS = {
    prompt: 'Đã sao chép lịch giảng UMS! Chọn cách mở TdyTime:',
    safari: 'Mở TdyTime trên Safari',
    pwa: 'Dùng PWA Màn hình chính (Đã chép xong)',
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
 * Build the upgraded Bookmarklet-grade UMS timetable extraction script for Apple Shortcuts
 * (`Run JavaScript on Web Page`).
 *
 * Capabilities:
 * 1. Scans the active document and every same-origin `iframe` independently for `table.table-bordered`
 *    containing `.hitec-td-tkbTuan`, returning ONLY minimal timetable HTML (header + semester + table).
 * 2. If invoked from another page on `*.huemed-univ.edu.vn`, automatically fetches
 *    `/giangvien/Teaching/TimeTable` with session cookies (`credentials: 'include'`) and detects
 *    expired login sessions (`input[type="password"]` or login redirect URL).
 * 3. Always invokes `completion(...)` (mandatory for Apple Shortcuts) — prefixing errors with
 *    `TDYTIME_ERR:` so the Shortcut `If` guard alerts cleanly without overwriting the user's Clipboard.
 */
export const buildIosShortcutJsCode = (): string => {
    const errPrefix = JSON.stringify(IOS_SHORTCUT_ERROR_PREFIX);
    return (
        '(function(){' +
        `var P=${errPrefix};` +
        'var done=false;' +
        'function fin(v){if(done)return;done=true;completion(v);}' +
        'function ext(doc){' +
        'try{' +
        'var ts=doc.querySelectorAll("table.table-bordered"),tbl=null;' +
        'for(var i=0;i<ts.length;i++){if(ts[i].querySelector(".hitec-td-tkbTuan")){tbl=ts[i];break;}}' +
        'if(tbl){' +
        'var h5=doc.querySelector(".hitec-information h5")||document.querySelector(".hitec-information h5");' +
        'var yr=doc.querySelector(".hitec-year")||document.querySelector(".hitec-year");' +
        'return (h5?"<div class=\\"hitec-information\\">"+h5.outerHTML+"</div>":"")+(yr?yr.outerHTML:"")+tbl.outerHTML;' +
        '}' +
        'var fs=doc.querySelectorAll("iframe");' +
        'for(var j=0;j<fs.length;j++){' +
        'try{var fd=fs[j].contentDocument;if(fd){var r=ext(fd);if(r)return r;}}catch(fe){}' +
        '}' +
        '}catch(e){}' +
        'return "";' +
        '}' +
        'try{' +
        'var h=ext(document);' +
        'if(h){fin(h);return;}' +
        'if(/(^|\\.)huemed-univ\\.edu\\.vn$/i.test(location.hostname)){' +
        'fetch("/giangvien/Teaching/TimeTable",{credentials:"include"})' +
        '.then(function(r){if(!r.ok)throw new Error("http");return r.text().then(function(t){return {u:r.url||"",t:t};});})' +
        '.then(function(res){' +
        'var d=new DOMParser().parseFromString(res.t,"text/html"),eh=ext(d);' +
        'if(eh){fin(eh);return;}' +
        'if(/login|dangnhap|account/i.test(res.u)||d.querySelector("input[type=\\"password\\"]")){' +
        'fin(P+"Phiên đăng nhập UMS đã hết hạn. Hãy đăng nhập lại trên Safari rồi chạy lại phím tắt.");return;' +
        '}' +
        'fin(P+"Chưa thấy bảng lịch giảng UMS. Hãy mở mục Lịch trình giảng dạy rồi thử lại.");' +
        '})' +
        '.catch(function(){fin(P+"Không tải được lịch UMS. Hãy mở mục Lịch trình giảng dạy rồi thử lại.");});' +
        'return;' +
        '}' +
        'fin(P+"Trang này chưa có bảng lịch giảng UMS. Hãy mở trang Lịch trình giảng dạy UMS trên Safari rồi bấm Chia sẻ -> TdyTime UMS.");' +
        '}catch(err){' +
        'fin(P+"Không thể đọc trang lịch UMS. Hãy tải lại trang rồi thử lại.");' +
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

/**
 * Build the structured Apple Shortcuts workflow dictionary (`WFWorkflowActions` + metadata)
 * for the unified **TdyTime UMS** Shortcut:
 * 1. Run JavaScript on Safari Web Page (`WFSafariWebPageContentItem` input)
 * 2. If result begins with `TDYTIME_ERR:` -> strip prefix -> Show Alert -> Stop Shortcut
 * 3. Copy extracted timetable HTML to Clipboard
 * 4. Choose from Menu:
 *    - Open TdyTime in Safari (`/#/?import=clipboard`)
 *    - Home Screen PWA mode (Show Notification prompting user to open PWA & tap Paste)
 */
export const buildIosShortcutWorkflowObject = (originOverride?: string): { [key: string]: PlistValue } => {
    const safeOrigin = normalizeOrigin(originOverride);
    const clipboardImportUrl = `${safeOrigin}/#/?import=clipboard`;
    const objectReplacementChar = '\uFFFC';

    const jsOutputToken: { [key: string]: PlistValue } = {
        Value: {
            OutputName: 'JavaScript Result',
            OutputUUID: IOS_SHORTCUT_UUIDS.runJs,
            Type: 'ActionOutput',
        },
        WFSerializationType: 'WFTextTokenAttachment',
    };

    const strippedErrorTokenString: { [key: string]: PlistValue } = {
        Value: {
            attachmentsByRange: {
                '{0, 1}': {
                    OutputName: 'Updated Text',
                    OutputUUID: IOS_SHORTCUT_UUIDS.stripErrorPrefix,
                    Type: 'ActionOutput',
                },
            },
            string: objectReplacementChar,
        },
        WFSerializationType: 'WFTextTokenString',
    };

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
                Error: 'Hãy mở trang Lịch trình giảng dạy UMS trên Safari, bấm Chia sẻ rồi chọn TdyTime UMS.',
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
            // 2. Error guard: If result begins with TDYTIME_ERR: (WFCondition = 8)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifErrorGroup,
                    WFCondition: 8,
                    WFConditionalActionString: IOS_SHORTCUT_ERROR_PREFIX,
                    WFControlFlowMode: 0,
                    WFInput: {
                        Type: 'Variable',
                        Variable: jsOutputToken,
                    },
                },
            },
            // 2a. Strip TDYTIME_ERR: prefix for clean user-facing error alert
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.text.replace',
                WFWorkflowActionParameters: {
                    UUID: IOS_SHORTCUT_UUIDS.stripErrorPrefix,
                    WFInput: jsOutputToken,
                    WFReplaceTextCaseSensitive: true,
                    WFReplaceTextFind: IOS_SHORTCUT_ERROR_PREFIX,
                    WFReplaceTextRegularExpression: false,
                    WFReplaceTextReplace: '',
                },
            },
            // 2b. Alert lecturer with exact Vietnamese reason
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.alert',
                WFWorkflowActionParameters: {
                    WFAlertActionCancelButtonShown: false,
                    WFAlertActionMessage: strippedErrorTokenString,
                    WFAlertActionTitle: IOS_SHORTCUT_NAME,
                },
            },
            // 2c. Stop Shortcut immediately so Clipboard is never overwritten on error
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.exit',
                WFWorkflowActionParameters: {},
            },
            // 2d. End If
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.conditional',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.ifErrorGroup,
                    WFControlFlowMode: 2,
                },
            },
            // 3. Copy minimal UMS timetable HTML to Clipboard
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.setclipboard',
                WFWorkflowActionParameters: {
                    WFInput: jsOutputToken,
                },
            },
            // 4. Unified Safari vs Home Screen PWA Menu (Start)
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 0,
                    WFMenuItems: [IOS_SHORTCUT_MENU_LABELS.safari, IOS_SHORTCUT_MENU_LABELS.pwa],
                    WFMenuPrompt: IOS_SHORTCUT_MENU_LABELS.prompt,
                },
            },
            // 4a. Branch 1: Open TdyTime directly in Safari at /#/?import=clipboard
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
            // 4b. Branch 2: Keep clipboard for isolated iOS Home Screen PWA storage
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.choosefrommenu',
                WFWorkflowActionParameters: {
                    GroupingIdentifier: IOS_SHORTCUT_UUIDS.menuGroup,
                    WFControlFlowMode: 1,
                    WFMenuItemTitle: IOS_SHORTCUT_MENU_LABELS.pwa,
                },
            },
            {
                WFWorkflowActionIdentifier: 'is.workflow.actions.notification',
                WFWorkflowActionParameters: {
                    WFNotificationActionBody:
                        'Mở biểu tượng TdyTime trên Màn hình chính rồi bấm "Dán mã HTML từ Clipboard".',
                    WFNotificationActionSound: true,
                    WFNotificationActionTitle: 'TdyTime — Đã sao chép lịch UMS',
                },
            },
            // 4c. End Menu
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
