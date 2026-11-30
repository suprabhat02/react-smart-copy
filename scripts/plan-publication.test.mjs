import assert from 'node:assert/strict';
import test from 'node:test';
import { planPublication } from './plan-publication.mjs';

const pkg = { name: 'react-smart-copy', version: '2.1.0' };
const sha = 'a'.repeat(40);
const changelog = '# History\r\n\r\n## 2.1.0\r\n\r\nNew release.\r\n\r\n## 2.0.0\r\n\r\nOld notes.';
const registry = versions => async () => ({ ok: true, json: () => ({ name: pkg.name, versions }) });
const plan = request => planPublication(pkg, sha, changelog, request);

test('publish only a missing version and use only its release notes', async () => {
  assert.deepEqual(await plan(registry({ '2.0.0': {} })), { publish: true, notes: 'New release.' });
  assert.deepEqual(await plan(registry({ '2.1.0': { gitHead: sha } })), { publish: false, notes: 'New release.' });
});

test('stop on another commit, unavailable or malformed registry data, or mismatched release notes', async () => {
  await assert.rejects(plan(registry({ '2.1.0': { gitHead: 'b'.repeat(40) } })), /different commit/);
  await assert.rejects(plan(async () => ({ ok: false, status: 503 })), /HTTP 503/);
  await assert.rejects(plan(registry({})), /Invalid registry/);
  await assert.rejects(planPublication(pkg, sha, '## 2.0.0\nOld', registry({})), /Missing changelog/);
});
