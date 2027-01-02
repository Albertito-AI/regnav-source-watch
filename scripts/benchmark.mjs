// Synthetic throughput comparison. No network access, external data or service accounts.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { snapshotFromGit } from '../src/git.mjs';

const root = mkdtempSync(join(tmpdir(), 'source-watch-benchmark-'));
const git = (...args) => execFileSync('git', ['-C', root, '-c', 'core.autocrlf=false',
  '-c', 'core.hooksPath=', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
  '-c', 'commit.gpgsign=false', ...args], { timeout: 15000 });
const median = numbers => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
try {
  git('init', '-q', '-b', 'main');
  mkdirSync(join(root, '.regnav'));
  const sources = Array.from({ length: 100 }, (_, n) => ({ id: 's' + n, path: 'file ' + n + '.txt' }));
  const claims = sources.map(({ id }) => ({ id: 'c' + id, text: 'Fictional claim ' + id,
    evidence: [{ source_id: id, relation: 'supports', pinpoint: '1' }] }));
  for (const { id, path } of sources) writeFileSync(join(root, path), 'Fictional source ' + id + '\n');
  writeFileSync(join(root, '.regnav', 'manifest.json'), JSON.stringify({ schema_version: '1.0', sources, claims }));
  git('add', '.');
  git('commit', '-qm', 'Fictional fixture');
  const revision = git('rev-parse', 'HEAD').toString().trim();
  const serial = () => sources.map(({ path }) => createHash('sha256')
    .update(git('show', revision + ':' + path)).digest('hex'));
  const batch = () => [...snapshotFromGit(root, revision).files.values()].map(row => row.sha256);
  const expected = serial();
  assert.deepEqual(batch(), expected);
  const observations = { serial: [], batch: [] };
  for (let i = 0; i < 5; i++) {
    for (const fn of i % 2 ? [batch, serial] : [serial, batch]) {
      const start = performance.now();
      const result = fn();
      observations[fn.name].push(performance.now() - start);
      assert.deepEqual(result, expected);
    }
  }
  console.log(JSON.stringify({ node: process.version, platform: process.platform,
    git: git('--version').toString().trim(), sources: sources.length, equal: true,
    milliseconds: observations, ratio_of_medians: median(observations.serial) / median(observations.batch) }, null, 2));
} finally {
  rmSync(root, { recursive: true, force: true });
}
