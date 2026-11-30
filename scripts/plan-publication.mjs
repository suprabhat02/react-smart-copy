import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// A failed request is never evidence that a version is unpublished.
export async function planPublication({ name, version }, sha, changelog, request = fetch) {
  if (name !== 'react-smart-copy' || !/^[a-f0-9]{40}$/.test(sha)) throw new Error('Invalid publication target.');
  const [heading, ...lines] = changelog.replaceAll('\r\n', '\n').split(/^## /m)[1]?.split('\n') ?? [];
  const notes = lines.join('\n').trim();
  if (heading !== version || !notes) throw new Error(`Missing changelog entry for ${version}.`);
  const response = await request(`https://registry.npmjs.org/${name}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Registry returned HTTP ${response.status}.`);
  const { name: registryName, versions } = await response.json();
  if (registryName !== name || !versions || typeof versions !== 'object' || Array.isArray(versions) || !Object.keys(versions).length) {
    throw new Error('Invalid registry version list.');
  }
  const published = Object.hasOwn(versions, version);
  if (published && versions[version].gitHead !== sha) throw new Error(`${name}@${version} already belongs to a different commit.`);
  return { publish: !published, notes };
}

if (import.meta.main) {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  if (manifest.version !== process.env.VERSION) throw new Error('Release candidate does not match package.json.');
  const plan = await planPublication(manifest, process.env.GITHUB_SHA, readFileSync('CHANGELOG.md', 'utf8'));
  writeFileSync(join(process.env.RUNNER_TEMP, 'release-notes.md'), `${plan.notes}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, `publish=${plan.publish}\n`);
}
