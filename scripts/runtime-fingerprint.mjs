import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) :
      entry.isFile() ? [join(dir, entry.name)] : []);
}

// Both hosting builds use the same runtime inputs; Pages-only deployment files
// and documentation are deliberately excluded.
export function runtimeFingerprint() {
  const paths = [
    ...walk('worker'), ...walk('drizzle'),
    'package.json', '.openai/hosting.json', 'scripts/build.sh',
    'scripts/bundle.mjs', 'scripts/runtime-fingerprint.mjs',
    'scripts/validate-artifact.mjs'
  ].sort();
  const hash = createHash('sha256');
  for (const path of paths) {
    hash.update(JSON.stringify([path, createHash('sha256').update(readFileSync(path)).digest('hex')]));
  }
  return hash.digest('hex');
}
export function stampRelease(html) {
  if (!html.includes('<head>')) throw new Error('Missing document head');
  return html.replace('<head>', '<head><meta name="jyp-release" content="' + runtimeFingerprint() + '">');
}
