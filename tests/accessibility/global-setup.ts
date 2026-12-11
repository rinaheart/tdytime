import fs from 'node:fs';
import path from 'node:path';

export default async function globalSetup(): Promise<void> {
    const rawDir = path.resolve(process.cwd(), 'tests', 'accessibility', 'reports', 'raw');
    fs.rmSync(rawDir, { recursive: true, force: true });
    fs.mkdirSync(rawDir, { recursive: true });
}
