import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ROOT_DIR, 'tests', 'accessibility', 'reports');
const RAW_DIR = path.join(REPORTS_DIR, 'raw');

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function generateA11yReports() {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });

    const rawFiles = fs.existsSync(RAW_DIR)
        ? fs
              .readdirSync(RAW_DIR)
              .filter((file) => file.endsWith('.json'))
              .sort()
        : [];

    const scans = [];
    for (const file of rawFiles) {
        try {
            const parsed = JSON.parse(fs.readFileSync(path.join(RAW_DIR, file), 'utf8'));
            scans.push(parsed);
        } catch {
            // Skip unreadable partial artifact
        }
    }

    const allViolations = [];
    const allIncomplete = [];
    const violationsByImpact = { critical: 0, serious: 0, moderate: 0, minor: 0, unknown: 0 };
    const violationsByRule = {};
    const appliedExceptions = [];

    for (const scan of scans) {
        for (const v of scan.violations || []) {
            const impact = v.impact || 'unknown';
            if (impact in violationsByImpact) {
                violationsByImpact[impact] += 1;
            } else {
                violationsByImpact.unknown += 1;
            }
            violationsByRule[v.id] = (violationsByRule[v.id] || 0) + 1;
            allViolations.push({
                scanId: scan.scanId,
                route: scan.route,
                state: scan.state,
                theme: scan.theme,
                viewport: scan.viewport,
                ...v,
            });
        }
        for (const inc of scan.incomplete || []) {
            allIncomplete.push({
                scanId: scan.scanId,
                route: scan.route,
                state: scan.state,
                theme: scan.theme,
                viewport: scan.viewport,
                ...inc,
            });
        }
        for (const ex of scan.appliedExceptions || []) {
            appliedExceptions.push({
                scanId: scan.scanId,
                route: scan.route,
                state: scan.state,
                ...ex,
            });
        }
    }

    const summary = {
        generatedAt: new Date().toISOString(),
        totalScans: scans.length,
        totalViolationEntries: allViolations.length,
        totalViolationNodes: allViolations.reduce((sum, item) => sum + (item.nodes?.length || 0), 0),
        totalIncompleteEntries: allIncomplete.length,
        totalAppliedExceptions: appliedExceptions.length,
        violationsByImpact,
        violationsByRule,
        scans: scans.map((s) => ({
            scanId: s.scanId,
            route: s.route,
            state: s.state,
            theme: s.theme,
            viewport: s.viewport,
            passesCount: s.passesCount ?? 0,
            violationsCount: (s.violations || []).length,
            incompleteCount: (s.incomplete || []).length,
            appliedExceptionsCount: (s.appliedExceptions || []).length,
            timestamp: s.timestamp,
        })),
    };

    fs.writeFileSync(
        path.join(REPORTS_DIR, 'axe-summary.json'),
        JSON.stringify(summary, null, 2) + '\n',
        'utf8'
    );
    fs.writeFileSync(
        path.join(REPORTS_DIR, 'axe-violations.json'),
        JSON.stringify(allViolations, null, 2) + '\n',
        'utf8'
    );
    fs.writeFileSync(
        path.join(REPORTS_DIR, 'axe-incomplete.json'),
        JSON.stringify(allIncomplete, null, 2) + '\n',
        'utf8'
    );

    const violationRowsHtml =
        allViolations.length === 0
            ? '<tr><td colspan="6" class="empty">0 unresolved WCAG 2.2 A/AA or best-practice violations across all scans.</td></tr>'
            : allViolations
                  .map(
                      (v) => `<tr>
<td><code>${escapeHtml(v.id)}</code></td>
<td><span class="badge impact-${escapeHtml(v.impact || 'unknown')}">${escapeHtml(v.impact || 'unknown')}</span></td>
<td>${escapeHtml(v.route)}<br><small>${escapeHtml(v.state)}</small></td>
<td>${escapeHtml(v.theme)} · ${escapeHtml(v.viewport)}</td>
<td>${escapeHtml(v.help)}<br><small>${escapeHtml((v.tags || []).join(', '))}</small></td>
<td>${(v.nodes || [])
                          .map((n) => `<code>${escapeHtml((n.target || []).join(' '))}</code>`)
                          .join('<br>')}</td>
</tr>`
                  )
                  .join('\n');

    const incompleteRowsHtml =
        allIncomplete.length === 0
            ? '<tr><td colspan="5" class="empty">No incomplete items requiring manual review.</td></tr>'
            : allIncomplete
                  .map(
                      (inc) => `<tr>
<td><code>${escapeHtml(inc.id)}</code></td>
<td>${escapeHtml(inc.route)} · ${escapeHtml(inc.state)}</td>
<td>${escapeHtml(inc.theme)} · ${escapeHtml(inc.viewport)}</td>
<td>${escapeHtml(inc.help)}</td>
<td>${(inc.nodes || []).length} node(s)</td>
</tr>`
                  )
                  .join('\n');

    const scanRowsHtml = summary.scans
        .map(
            (s) => `<tr>
<td><code>${escapeHtml(s.route)}</code></td>
<td>${escapeHtml(s.state)}</td>
<td>${escapeHtml(s.theme)}</td>
<td>${escapeHtml(s.viewport)}</td>
<td>${s.passesCount}</td>
<td class="${s.violationsCount > 0 ? 'fail' : 'pass'}">${s.violationsCount}</td>
<td>${s.incompleteCount}</td>
</tr>`
        )
        .join('\n');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>TdyTime Accessibility Audit Report (axe-core)</title>
  <style>
    :root { --brand: #113377; --bg: #F8FAFC; --surface: #FFFFFF; --border: #E2E8F0; --text: #0F172A; --muted: #475569; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); padding: 24px; line-height: 1.5; }
    main { max-width: 1200px; margin: 0 auto; }
    header { background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--brand); border-radius: 12px; padding: 20px 24px; margin-bottom: 20px; }
    h1 { margin: 0 0 6px; font-size: 22px; color: var(--brand); }
    .meta { color: var(--muted); font-size: 13px; margin: 0; }
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .kpi-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-val { font-size: 26px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .kpi-val.ok { color: #166534; }
    .kpi-val.err { color: #B91C1C; }
    section { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; margin-bottom: 20px; overflow-x: auto; }
    h2 { margin: 0 0 12px; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { background: #F1F5F9; font-weight: 600; color: var(--muted); }
    code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; background: #F1F5F9; padding: 1px 4px; border-radius: 4px; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
    .impact-critical, .impact-serious { background: #FEE2E2; color: #991B1B; }
    .impact-moderate { background: #FEF3C7; color: #92400E; }
    .impact-minor, .impact-unknown { background: #E2E8F0; color: #334155; }
    .pass { color: #166534; font-weight: 600; }
    .fail { color: #B91C1C; font-weight: 700; }
    .empty { text-align: center; color: var(--muted); padding: 16px; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>TdyTime — axe-core WCAG 2.2 AA Audit Report</h1>
      <p class="meta">Generated at ${escapeHtml(summary.generatedAt)} · Automated DOM checks supplement (and do not replace) manual assistive-technology testing.</p>
    </header>
    <div class="kpis">
      <div class="kpi"><div class="kpi-label">Total Scans</div><div class="kpi-val">${summary.totalScans}</div></div>
      <div class="kpi"><div class="kpi-label">Violations</div><div class="kpi-val ${summary.totalViolationEntries === 0 ? 'ok' : 'err'}">${summary.totalViolationEntries}</div></div>
      <div class="kpi"><div class="kpi-label">Violation Nodes</div><div class="kpi-val ${summary.totalViolationNodes === 0 ? 'ok' : 'err'}">${summary.totalViolationNodes}</div></div>
      <div class="kpi"><div class="kpi-label">Incomplete (Manual Review)</div><div class="kpi-val">${summary.totalIncompleteEntries}</div></div>
      <div class="kpi"><div class="kpi-label">Documented Exceptions</div><div class="kpi-val">${summary.totalAppliedExceptions}</div></div>
    </div>
    <section>
      <h2>Violations (${allViolations.length})</h2>
      <table>
        <thead><tr><th>Rule</th><th>Impact</th><th>Route / State</th><th>Mode / Viewport</th><th>Help &amp; Tags</th><th>Targets</th></tr></thead>
        <tbody>${violationRowsHtml}</tbody>
      </table>
    </section>
    <section>
      <h2>Incomplete Items (${allIncomplete.length})</h2>
      <table>
        <thead><tr><th>Rule</th><th>Route / State</th><th>Mode / Viewport</th><th>Help</th><th>Nodes</th></tr></thead>
        <tbody>${incompleteRowsHtml}</tbody>
      </table>
    </section>
    <section>
      <h2>Scan Coverage Matrix (${summary.scans.length})</h2>
      <table>
        <thead><tr><th>Route</th><th>State</th><th>Theme</th><th>Viewport</th><th>Passes</th><th>Violations</th><th>Incomplete</th></tr></thead>
        <tbody>${scanRowsHtml}</tbody>
      </table>
    </section>
  </main>
</body>
</html>
`;

    fs.writeFileSync(path.join(REPORTS_DIR, 'axe-report.html'), html, 'utf8');
    return summary;
}

if (process.argv[1] === __filename) {
    const summary = generateA11yReports();
    console.log(
        `[a11y-report] Scans: ${summary.totalScans} | Violations: ${summary.totalViolationEntries} (${summary.totalViolationNodes} nodes) | Incomplete: ${summary.totalIncompleteEntries}`
    );
}
