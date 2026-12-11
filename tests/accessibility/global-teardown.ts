import { execFileSync } from 'node:child_process';
import path from 'node:path';

export default async function globalTeardown(): Promise<void> {
    const scriptPath = path.resolve(process.cwd(), 'scripts', 'generate-a11y-report.mjs');
    execFileSync(process.execPath, [scriptPath], { stdio: 'inherit' });
}
