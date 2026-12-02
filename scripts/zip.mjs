// Packt den Inhalt von dist/ in nahtwerk-dist.zip (ohne Fremdpaket, mit dem System-zip oder Python).
import { execFileSync } from 'node:child_process';
import { existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve('nahtwerk-dist.zip');
if (!existsSync('dist/index.html')) { console.error('dist/ fehlt – zuerst npm run build'); process.exit(1); }
if (existsSync(out)) unlinkSync(out);
try {
  execFileSync('zip', ['-r', '-X', out, '.'], { cwd: 'dist', stdio: 'inherit' });
} catch {
  execFileSync('python3', ['-c', `import shutil; shutil.make_archive(${JSON.stringify(out.replace(/\.zip$/, ''))}, 'zip', 'dist')`], { stdio: 'inherit' });
}
console.log('Erstellt:', out);
