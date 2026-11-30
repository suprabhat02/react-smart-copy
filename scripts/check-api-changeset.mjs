import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [base] = process.argv.slice(2);
if (!base || !/^[a-f0-9]{40}$/.test(base)) throw new Error('Pass the pull request base commit SHA.');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const report = 'etc/api-snapshot.txt';
if (git('ls-tree', '--name-only', base, '--', report) && git('diff', '--name-only', `${base}...HEAD`, '--', report)) {
  const changes = git('diff', '--name-only', '--diff-filter=AM', `${base}...HEAD`, '--', '.changeset/*.md');
  const declared = changes.split('\n').filter(Boolean).some(path => {
    const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(path, 'utf8'))?.[1] ?? '';
    return /^["']?react-smart-copy["']?:\s*(minor|major)\s*$/m.test(header);
  });
  if (!declared) throw new Error('Public API drift needs a new minor or major react-smart-copy changeset.');
}
