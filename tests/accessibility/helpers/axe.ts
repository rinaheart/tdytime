import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export const AXE_WCAG_TAGS = [
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22aa',
    'best-practice',
] as const;

const FORBIDDEN_EXCEPTION_TAGS = new Set([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22a',
    'wcag22aa',
]);

interface A11yExceptionEntry {
    ruleId: string;
    route: string;
    selector: string;
    reason: string;
    expiresOn?: string;
}

export interface ScanContext {
    route: string;
    state: string;
    theme: 'light' | 'dark';
    viewport: string;
    includeSelector?: string;
}

function loadExceptions(): A11yExceptionEntry[] {
    const filePath = path.resolve(process.cwd(), 'tests', 'accessibility', 'exceptions.json');
    if (!fs.existsSync(filePath)) return [];
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? (parsed as A11yExceptionEntry[]) : [];
}

function sanitizeFilename(raw: string): string {
    return raw.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 120);
}

export async function runAxeScan(page: Page, context: ScanContext): Promise<void> {
    let builder = new AxeBuilder({ page }).withTags([...AXE_WCAG_TAGS]);
    if (context.includeSelector) {
        builder = builder.include(context.includeSelector);
    }

    const results = await builder.analyze();
    const exceptions = loadExceptions();

    const unresolvedViolations: typeof results.violations = [];
    const appliedExceptions: Array<{ ruleId: string; selector: string; reason: string }> = [];

    for (const violation of results.violations) {
        const isWcagCore = violation.tags.some((tag) => FORBIDDEN_EXCEPTION_TAGS.has(tag));
        if (isWcagCore) {
            // Core WCAG 2.2 A/AA violations can NEVER be exempted
            unresolvedViolations.push(violation);
            continue;
        }

        const remainingNodes = violation.nodes.filter((node) => {
            const targetStr = node.target.join(' ');
            const matched = exceptions.find(
                (ex) =>
                    ex.ruleId === violation.id &&
                    (ex.route === '*' || ex.route === context.route) &&
                    targetStr.includes(ex.selector)
            );
            if (matched) {
                appliedExceptions.push({
                    ruleId: violation.id,
                    selector: targetStr,
                    reason: matched.reason,
                });
                return false;
            }
            return true;
        });

        if (remainingNodes.length > 0) {
            unresolvedViolations.push({
                ...violation,
                nodes: remainingNodes,
            });
        }
    }

    const scanId = sanitizeFilename(
        `${context.route}_${context.state}_${context.theme}_${context.viewport}`
    );
    const rawDir = path.resolve(process.cwd(), 'tests', 'accessibility', 'reports', 'raw');
    fs.mkdirSync(rawDir, { recursive: true });

    const payload = {
        scanId,
        route: context.route,
        state: context.state,
        theme: context.theme,
        viewport: context.viewport,
        timestamp: new Date().toISOString(),
        passesCount: results.passes.length,
        violations: unresolvedViolations.map((v) => ({
            id: v.id,
            impact: v.impact ?? 'unknown',
            help: v.help,
            helpUrl: v.helpUrl,
            tags: v.tags,
            nodes: v.nodes.map((n) => ({
                target: n.target,
                html: n.html,
                failureSummary: n.failureSummary,
            })),
        })),
        incomplete: results.incomplete.map((inc) => ({
            id: inc.id,
            impact: inc.impact ?? 'unknown',
            help: inc.help,
            tags: inc.tags,
            nodes: inc.nodes.map((n) => ({
                target: n.target,
                html: n.html,
            })),
        })),
        appliedExceptions,
    };

    fs.writeFileSync(
        path.join(rawDir, `${scanId}.json`),
        JSON.stringify(payload, null, 2),
        'utf8'
    );

    const summaryLines = unresolvedViolations.map((v) => {
        const targets = v.nodes.map((n) => n.target.join(' ')).join(', ');
        return `[${v.impact ?? 'unknown'}] ${v.id} (${v.tags.join(', ')}): ${v.help} -> ${targets}`;
    });

    expect(
        unresolvedViolations,
        `axe-core found ${unresolvedViolations.length} violation(s) on ${context.route} (${context.state}, ${context.theme}, ${context.viewport}):\n${summaryLines.join('\n')}`
    ).toEqual([]);
}
