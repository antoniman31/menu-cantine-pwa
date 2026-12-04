// Vérifie la syntaxe du script embarqué dans index.html : node --check ne lit pas le HTML.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) { console.error('Aucun script embarqué trouvé dans index.html'); process.exit(1); }
const dir = mkdtempSync(join(tmpdir(), 'inline-js-'));
scripts.forEach((code, i) => {
  const f = join(dir, `script-${i}.js`);
  writeFileSync(f, code);
  execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
});
console.log(`${scripts.length} script(s) embarqué(s) : syntaxe correcte`);
