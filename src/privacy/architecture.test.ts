import { it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
}
it('restricts model construction and lane imports', () => {
  for (const path of files('src').filter(
    (p) => /\.tsx?$/.test(p) && !p.endsWith('.test.ts'),
  )) {
    const text = readFileSync(path, 'utf8');
    if (!/ai[\\/](localRaw|cloudBoundary)\.ts$/.test(path))
      expect(text).not.toMatch(/from ['"].*\/lanes['"]/);
    if (!/ai[\\/]lanes\.ts$/.test(path))
      expect(text).not.toMatch(/getGenerativeModel\(/);
    expect(text).not.toMatch(/console\.(log|info|warn|error|debug)\(/);
    // Appearance is the sole user-requested persistence exception. All document
    // and inference modules remain prohibited from browser storage access.
    if (!/ui[\\/]useTheme\.ts$/.test(path))
      expect(text).not.toMatch(
        /(?:localStorage|sessionStorage)\.(?:setItem|getItem)/,
      );
  }
});
