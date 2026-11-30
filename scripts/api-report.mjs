import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../dist/', import.meta.url);
const target = new URL('../etc/api-snapshot.txt', import.meta.url);
// Include transitive declarations in shared chunks, not just the entry-point re-exports.
const files = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.d.ts')).map(name => name.replaceAll('\\', '/'));
const parts = files.map(name => {
  const source = readFileSync(new URL(name, root), 'utf8');
  return `// ${name}\n${source.replaceAll('\r\n', '\n').trimEnd()}\n`;
});
const report = parts.sort().join('\n');
if (!files.includes('index.d.ts')) throw new Error('Build the package before generating its API report.');
if (process.argv.includes('--write')) {
  mkdirSync(new URL('.', target), { recursive: true });
  writeFileSync(target, report);
}
else if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== report) {
  throw new Error('Published declarations changed. Run npm run api:update and review the API report.');
}
