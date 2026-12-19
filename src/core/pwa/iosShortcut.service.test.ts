import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    IOS_SHORTCUT_DOWNLOAD_PATH,
    IOS_SHORTCUT_ERROR_PREFIX,
    IOS_SHORTCUT_FILE_NAME,
    IOS_SHORTCUT_JS_SNIPPET,
    IOS_SHORTCUT_MENU_LABELS,
    IOS_SHORTCUT_RELEASES_URL,
    IOS_SHORTCUT_UUIDS,
    buildIosShortcutJsCode,
    buildIosShortcutPlistXml,
    buildIosShortcutWorkflowObject,
    isValidIcloudShortcutUrl,
    parseIosShortcutManifest,
    resolveIosShortcutDistribution,
} from './iosShortcut.service';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../../..');

const SAMPLE_UMS_HTML =
    '<div class="hitec-information"><h5>TS. Nguyễn Văn A</h5></div>' +
    '<span class="hitec-year">Học kỳ: 1, năm học: 2026-2027</span>' +
    '<table class="table-bordered"><tbody><tr><td class="hitec-td-tkbTuan">07/09/2026 - 13/09/2026</td></tr></tbody></table>';

describe('iosShortcut.service', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('builds syntactically valid Bookmarklet-grade UMS extraction JS for Apple Shortcuts', () => {
        const js = buildIosShortcutJsCode();
        expect(js).toBe(IOS_SHORTCUT_JS_SNIPPET);
        expect(js).toContain('completion(v)');
        expect(js).toContain('table.table-bordered');
        expect(js).toContain('.hitec-td-tkbTuan');
        expect(js).toContain('iframe');
        expect(js).toContain('/giangvien/Teaching/TimeTable');
        expect(js).toContain(IOS_SHORTCUT_ERROR_PREFIX);
        expect(() => new Function('completion', js)).not.toThrow();
    });

    it('extracts standalone UMS HTML with standardized auto-filename and diagnostic log comments', () => {
        document.body.innerHTML = `<div class="nav-bloat">Menu</div>${SAMPLE_UMS_HTML}<footer>Footer</footer>`;
        let output = '';
        const run = new Function('completion', buildIosShortcutJsCode());
        run((val: string) => {
            output = val;
        });

        expect(output.startsWith(IOS_SHORTCUT_ERROR_PREFIX)).toBe(false);
        expect(output).toContain('<!DOCTYPE html>');
        expect(output).toMatch(/<!--TDYTIME_FILE:NguyenVanA-20262027-HK1-\d{8}\.html-->/);
        expect(output).toMatch(/<!--TDYTIME_LOG:\{.*\}-->/);
        expect(output).toContain('TS. Nguyễn Văn A');
        expect(output).toContain('hitec-td-tkbTuan');
        expect(output).not.toContain('nav-bloat');
        expect(output).not.toContain('Footer');
    });

    it('extracts UMS timetable HTML nested inside a same-origin iframe', () => {
        const iframe = document.createElement('iframe');
        document.body.appendChild(iframe);
        const iframeDoc = iframe.contentDocument!;
        iframeDoc.open();
        iframeDoc.write(`<!doctype html><html><body>${SAMPLE_UMS_HTML}</body></html>`);
        iframeDoc.close();

        let output = '';
        const run = new Function('completion', buildIosShortcutJsCode());
        run((val: string) => {
            output = val;
        });

        expect(output.startsWith(IOS_SHORTCUT_ERROR_PREFIX)).toBe(false);
        expect(output).toContain('TS. Nguyễn Văn A');
        expect(output).toContain('table-bordered');
        expect(output).toContain('<!--TDYTIME_FILE:');
    });

    it('returns a structured TDYTIME_ERR message with diagnostic JSON log when run on a non-UMS webpage', () => {
        document.body.innerHTML = '<main><h1>Random Website</h1></main>';
        let output = '';
        const run = new Function('completion', buildIosShortcutJsCode());
        run((val: string) => {
            output = val;
        });

        expect(output.startsWith(IOS_SHORTCUT_ERROR_PREFIX)).toBe(true);
        expect(output).toContain('UMS');
        expect(output).toContain('[TdyTime iOS Shortcut Log v2.1.0]');
    });

    it('compiles a valid Apple Shortcuts v2.1.0 workflow graph and XML plist with empty-output guard, string coercion, visible alerts, Save HTML, and diagnostic log copy', () => {
        const workflow = buildIosShortcutWorkflowObject('https://time.tdy.io.vn');
        expect(workflow.WFWorkflowTypes).toEqual(['ActionExtension']);
        expect(workflow.WFWorkflowInputContentItemClasses).toEqual(['WFSafariWebPageContentItem']);

        const actions = workflow.WFWorkflowActions as Array<{
            WFWorkflowActionIdentifier: string;
            WFWorkflowActionParameters: Record<string, unknown>;
        }>;
        const ids = actions.map((a) => a.WFWorkflowActionIdentifier);

        // Must never rely on silent notifications (always visible alerts)
        expect(ids).not.toContain('is.workflow.actions.notification');
        expect(ids[0]).toBe('is.workflow.actions.runjavascriptonwebpage');
        expect(ids).toContain('is.workflow.actions.alert');
        expect(ids).toContain('is.workflow.actions.openurl');
        expect(ids).toContain('is.workflow.actions.setitemname');
        expect(ids).toContain('is.workflow.actions.documentpicker.save');
        expect(ids).toContain('is.workflow.actions.text.match');

        // Verify paired GroupingIdentifier & WFControlFlowMode for BOTH conditional guards (empty & error)
        const conds = actions.filter((a) => a.WFWorkflowActionIdentifier === 'is.workflow.actions.conditional');
        const emptyConds = conds.filter((c) => c.WFWorkflowActionParameters.GroupingIdentifier === IOS_SHORTCUT_UUIDS.ifEmptyGroup);
        const errConds = conds.filter((c) => c.WFWorkflowActionParameters.GroupingIdentifier === IOS_SHORTCUT_UUIDS.ifErrorGroup);
        expect(emptyConds.map((c) => c.WFWorkflowActionParameters.WFControlFlowMode)).toEqual([0, 2]);
        expect(emptyConds[0].WFWorkflowActionParameters.WFCondition).toBe(101);
        expect(errConds.map((c) => c.WFWorkflowActionParameters.WFControlFlowMode)).toEqual([0, 2]);
        expect(errConds[0].WFWorkflowActionParameters.WFCondition).toBe(8);

        // Verify WFStringContentItem coercion aggrandizement on conditional inputs
        const errInput = errConds[0].WFWorkflowActionParameters.WFInput as {
            Variable: { Value: { Aggrandizements?: Array<{ CoercionItemClass?: string }> } };
        };
        expect(errInput.Variable.Value.Aggrandizements?.[0]?.CoercionItemClass).toBe('WFStringContentItem');

        // Verify text.replace uses WFTextTokenString (not WFTextTokenAttachment)
        const stripErr = actions.find(
            (a) => a.WFWorkflowActionParameters.UUID === IOS_SHORTCUT_UUIDS.stripErrorPrefix
        );
        expect((stripErr?.WFWorkflowActionParameters.WFInput as { WFSerializationType?: string })?.WFSerializationType).toBe(
            'WFTextTokenString'
        );

        // Verify 4-option Choose from Menu (0 -> 1 -> 1 -> 1 -> 1 -> 2)
        const menus = actions.filter((a) => a.WFWorkflowActionIdentifier === 'is.workflow.actions.choosefrommenu');
        expect(menus.map((m) => m.WFWorkflowActionParameters.WFControlFlowMode)).toEqual([0, 1, 1, 1, 1, 2]);
        expect(new Set(menus.map((m) => m.WFWorkflowActionParameters.GroupingIdentifier))).toEqual(
            new Set([IOS_SHORTCUT_UUIDS.menuGroup])
        );
        expect(menus[0].WFWorkflowActionParameters.WFMenuItems).toEqual([
            IOS_SHORTCUT_MENU_LABELS.safari,
            IOS_SHORTCUT_MENU_LABELS.pwa,
            IOS_SHORTCUT_MENU_LABELS.saveHtml,
            IOS_SHORTCUT_MENU_LABELS.copyLog,
        ]);

        // Verify Open URLs targets canonical safe origin
        const openUrl = actions.find((a) => a.WFWorkflowActionIdentifier === 'is.workflow.actions.openurl');
        expect(openUrl?.WFWorkflowActionParameters.WFInput).toBe('https://time.tdy.io.vn/#/?import=clipboard');

        // Verify XML plist escaping and unsafe origin fallback
        const xml = buildIosShortcutPlistXml('javascript:alert(1)');
        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
        expect(xml).toContain('<plist version="1.0">');
        expect(xml).toContain('</plist>');
        expect(xml).toContain('https://time.tdy.io.vn/#/?import=clipboard');
        expect(xml).not.toContain('alert(1)');
        expect(xml).toContain('&lt;div');
        expect(xml).toContain('TDYTIME_FILE');
    });

    it('strictly validates official iCloud Shortcut URLs and rejects unsafe or spoofed URLs', () => {
        expect(isValidIcloudShortcutUrl('https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef')).toBe(true);
        expect(isValidIcloudShortcutUrl('https://icloud.com/shortcuts/abcd1234efgh5678/')).toBe(true);

        expect(isValidIcloudShortcutUrl('')).toBe(false);
        expect(isValidIcloudShortcutUrl('http://www.icloud.com/shortcuts/0123456789abcdef')).toBe(false);
        expect(isValidIcloudShortcutUrl('https://evil-icloud.com/shortcuts/0123456789abcdef')).toBe(false);
        expect(isValidIcloudShortcutUrl('https://www.icloud.com/notes/0123456789abcdef')).toBe(false);
        expect(isValidIcloudShortcutUrl('javascript:alert(1)')).toBe(false);
    });

    it('resolves hybrid distribution channels with icloud > signed-file > pending-sign priority and never leaks unsigned files', () => {
        const unsignedManifest = parseIosShortcutManifest({
            version: '2.0.0',
            name: 'TdyTime UMS',
            fileName: IOS_SHORTCUT_FILE_NAME,
            downloadPath: IOS_SHORTCUT_DOWNLOAD_PATH,
            signed: false,
            icloudUrl: '',
            sha256: '',
            updatedAt: '',
        });

        const pending = resolveIosShortcutDistribution(unsignedManifest, '');
        expect(pending.mode).toBe('pending-sign');
        expect(pending.primaryUrl).toBeNull();
        expect(pending.signedDownloadUrl).toBeNull();
        expect(pending.releasesUrl).toBe(IOS_SHORTCUT_RELEASES_URL);

        const signedManifest = parseIosShortcutManifest({
            ...unsignedManifest,
            signed: true,
            sha256: 'abc123',
        });
        const signedOnly = resolveIosShortcutDistribution(signedManifest, '');
        expect(signedOnly.mode).toBe('signed-file');
        expect(signedOnly.primaryUrl).toBe(IOS_SHORTCUT_DOWNLOAD_PATH);
        expect(signedOnly.signedDownloadUrl).toBe(IOS_SHORTCUT_DOWNLOAD_PATH);

        const icloudUrl = 'https://www.icloud.com/shortcuts/0123456789abcdef0123456789abcdef';
        const hybrid = resolveIosShortcutDistribution(signedManifest, icloudUrl);
        expect(hybrid.mode).toBe('icloud');
        expect(hybrid.primaryUrl).toBe(icloudUrl);
        expect(hybrid.signedDownloadUrl).toBe(IOS_SHORTCUT_DOWNLOAD_PATH);

        // Invalid env override must be ignored cleanly
        const ignoredBadEnv = resolveIosShortcutDistribution(signedManifest, 'https://evil.example/shortcuts/12345678');
        expect(ignoredBadEnv.mode).toBe('signed-file');
    });

    it('enforces pinned SHAs in sign-ios-shortcut.yml (headless HubSign), application/x-shortcut MIME headers, and verified AEA1 signed artifact parity', () => {
        const workflowPath = resolve(ROOT_DIR, '.github/workflows/sign-ios-shortcut.yml');
        expect(existsSync(workflowPath)).toBe(true);
        const yaml = readFileSync(workflowPath, 'utf-8');
        expect(yaml).toContain('runs-on: ubuntu-latest');
        expect(yaml).toContain('https://hubsign.routinehub.services/sign');
        expect(yaml).toContain('--finalize-signed');
        expect(yaml).not.toContain('shortcuts sign --mode anyone');

        const usesMatches = Array.from(yaml.matchAll(/uses:\s*([^\s#]+)/g)).map((m) => m[1]);
        expect(usesMatches.length).toBeGreaterThan(0);
        for (const actionRef of usesMatches) {
            expect(actionRef).toMatch(/^[^@]+@[0-9a-f]{40}$/);
        }

        const vercelConfig = readFileSync(resolve(ROOT_DIR, 'vercel.json'), 'utf-8');
        const cfHeaders = readFileSync(resolve(ROOT_DIR, 'public/_headers'), 'utf-8');
        expect(vercelConfig).toContain('application/x-shortcut');
        expect(cfHeaders).toContain('application/x-shortcut');

        // Verify committed signed .shortcut binary and manifest.json integrity
        const signedPath = resolve(ROOT_DIR, 'public/shortcuts/TdyTime-UMS.shortcut');
        const manifestPath = resolve(ROOT_DIR, 'public/shortcuts/manifest.json');
        expect(existsSync(signedPath)).toBe(true);
        expect(existsSync(manifestPath)).toBe(true);

        const signedBytes = readFileSync(signedPath);
        expect(signedBytes.subarray(0, 4).toString('ascii')).toBe('AEA1');
        expect(signedBytes.toString('latin1')).toContain('Apple Root CA');

        const manifest = parseIosShortcutManifest(JSON.parse(readFileSync(manifestPath, 'utf-8')));
        expect(manifest?.signed).toBe(true);
        expect(manifest?.sha256).toMatch(/^[0-9a-f]{64}$/);
    });
});
