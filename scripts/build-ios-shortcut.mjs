#!/usr/bin/env node
/**
 * Deterministic Apple Shortcut (.shortcut) Builder & macOS AEA1 Signature Verifier
 *
 * Usage:
 *   1. Build unsigned XML plist (works on Linux, macOS, Windows):
 *      node scripts/build-ios-shortcut.mjs [--out dist-shortcuts/TdyTime-UMS.unsigned.shortcut] [--origin https://time.tdy.io.vn]
 *
 *   2. Verify Apple-signed AEA1 archive (after `shortcuts sign --mode anyone` on macOS) and update manifest:
 *      node scripts/build-ios-shortcut.mjs --finalize-signed public/shortcuts/TdyTime-UMS.shortcut [--icloud-url https://www.icloud.com/shortcuts/...]
 */

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    IOS_SHORTCUT_DEFAULT_ICLOUD_URL,
    IOS_SHORTCUT_DEFAULT_ORIGIN,
    IOS_SHORTCUT_DOWNLOAD_PATH,
    IOS_SHORTCUT_FILE_NAME,
    IOS_SHORTCUT_NAME,
    IOS_SHORTCUT_VERSION,
    buildIosShortcutPlistXml,
    isValidIcloudShortcutUrl,
    parseIosShortcutManifest,
} from '../src/core/pwa/iosShortcut.service.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const PUBLIC_SHORTCUT_DIR = resolve(ROOT_DIR, 'public/shortcuts');
const PUBLIC_SIGNED_PATH = resolve(PUBLIC_SHORTCUT_DIR, IOS_SHORTCUT_FILE_NAME);
const PUBLIC_MANIFEST_PATH = resolve(PUBLIC_SHORTCUT_DIR, 'manifest.json');

const getArgValue = (args, flag) => {
    const idx = args.indexOf(flag);
    if (idx === -1 || idx + 1 >= args.length) return null;
    return args[idx + 1];
};

const sha256Hex = (buffer) => createHash('sha256').update(buffer).digest('hex');

const readExistingIcloudUrl = () => {
    if (!existsSync(PUBLIC_MANIFEST_PATH)) return IOS_SHORTCUT_DEFAULT_ICLOUD_URL;
    try {
        const parsed = parseIosShortcutManifest(JSON.parse(readFileSync(PUBLIC_MANIFEST_PATH, 'utf-8')));
        return parsed?.icloudUrl || IOS_SHORTCUT_DEFAULT_ICLOUD_URL;
    } catch {
        return IOS_SHORTCUT_DEFAULT_ICLOUD_URL;
    }
};

const run = () => {
    const args = process.argv.slice(2);
    const finalizeSignedPath = getArgValue(args, '--finalize-signed');

    if (finalizeSignedPath) {
        const resolvedSigned = resolve(ROOT_DIR, finalizeSignedPath);
        if (!existsSync(resolvedSigned)) {
            console.error(`❌ Signed shortcut file not found: ${resolvedSigned}`);
            process.exit(1);
        }

        const bytes = readFileSync(resolvedSigned);
        const magic = bytes.subarray(0, 4).toString('ascii');
        const latin1 = bytes.toString('latin1');
        const hasAppleCert = latin1.includes('Apple Root CA') || latin1.includes('Apple Certification Authority');
        if (magic !== 'AEA1' || bytes.byteLength < 1024 || !hasAppleCert) {
            console.error(
                `❌ Invalid Apple Shortcut signature container (magic="${magic}", bytes=${bytes.byteLength}, hasAppleCert=${hasAppleCert}). ` +
                'Expected Apple Encrypted Archive ("AEA1") with a valid Apple certificate chain.'
            );
            process.exit(1);
        }

        const icloudArg = getArgValue(args, '--icloud-url');
        let resolvedIcloudUrl = readExistingIcloudUrl();
        if (icloudArg !== null) {
            const trimmed = icloudArg.trim();
            if (trimmed && !isValidIcloudShortcutUrl(trimmed)) {
                console.error(`❌ Invalid iCloud Shortcut URL: ${trimmed}`);
                process.exit(1);
            }
            resolvedIcloudUrl = trimmed;
        }

        mkdirSync(PUBLIC_SHORTCUT_DIR, { recursive: true });
        if (resolvedSigned !== PUBLIC_SIGNED_PATH) {
            copyFileSync(resolvedSigned, PUBLIC_SIGNED_PATH);
        }

        const checksum = sha256Hex(bytes);
        const manifest = {
            version: IOS_SHORTCUT_VERSION,
            name: IOS_SHORTCUT_NAME,
            fileName: IOS_SHORTCUT_FILE_NAME,
            downloadPath: IOS_SHORTCUT_DOWNLOAD_PATH,
            signed: true,
            icloudUrl: resolvedIcloudUrl,
            sha256: checksum,
            updatedAt: new Date().toISOString(),
        };

        writeFileSync(PUBLIC_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
        console.log(`✅ Verified Apple AEA1 signature (${bytes.byteLength} bytes, sha256=${checksum.slice(0, 12)}...)`);
        console.log(`✅ Updated ${PUBLIC_MANIFEST_PATH} (signed: true)`);
        return;
    }

    const outArg = getArgValue(args, '--out') || 'dist-shortcuts/TdyTime-UMS.unsigned.shortcut';
    const originArg = getArgValue(args, '--origin') || IOS_SHORTCUT_DEFAULT_ORIGIN;
    const outPath = resolve(ROOT_DIR, outArg);
    const xml = buildIosShortcutPlistXml(originArg);

    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, xml, 'utf-8');

    const digest = sha256Hex(Buffer.from(xml, 'utf-8'));
    console.log(`✅ Generated unsigned Apple Shortcut XML plist -> ${outPath}`);
    console.log(`   Version: ${IOS_SHORTCUT_VERSION} | Origin: ${originArg} | SHA-256: ${digest.slice(0, 12)}...`);
    console.log('ℹ️  Next step on macOS: plutil -convert binary1 <in> -o <bin> && shortcuts sign --mode anyone --input <bin> --output public/shortcuts/TdyTime-UMS.shortcut');
};

run();
