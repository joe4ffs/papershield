import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const paths = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean);
const rules = [
  /AIza[0-9A-Za-z_-]{30,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /FIREBASE_APPCHECK_DEBUG_TOKEN\s*=\s*['"][^'"]+['"]/,
];
const failures = [];
for (const path of new Set(paths)) {
  if (/(^|\/)\.env/.test(path) && path !== '.env.example') failures.push(path);
  if (/\.(?:png|woff2?|jpg|ico|pdf)$/.test(path)) continue;
  try {
    if (rules.some((rule) => rule.test(readFileSync(path, 'utf8'))))
      failures.push(path);
  } catch {
    failures.push(path);
  }
}
if (failures.length) {
  console.error(
    'Secret scan failed; inspect these paths locally:',
    [...new Set(failures)].join(', '),
  );
  process.exit(1);
}
console.log(
  `Secret scan passed for ${new Set(paths).size} repository files. Values are never printed.`,
);
