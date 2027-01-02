import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { realpathSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { InvalidInput, parseManifest, validatePath, LIMITS } from './core.mjs';

const SHA = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const gitEnvironment = () => {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^GIT_(?:DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|CONFIG|REPLACE_REF_BASE|SHALLOW_FILE|COMMON_DIR|NAMESPACE)/.test(key)) delete env[key];
  }
  return { ...env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_NO_REPLACE_OBJECTS: '1', GIT_LITERAL_PATHSPECS: '1', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' };
};

function git(repo, args, maxBuffer = 1024 * 1024, input = undefined) {
  try {
    return execFileSync('git', ['-c', 'core.fsmonitor=false', '-C', repo, ...args], {
      encoding: null, maxBuffer, timeout: 15000, env: gitEnvironment(), windowsHide: true,
      input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe']
    });
  } catch {
    throw new InvalidInput('Git could not read the requested committed data. Check the repository and fetch both complete commit histories (fetch-depth: 0).');
  }
}

export function validateRevision(value) {
  if (typeof value !== 'string' || !SHA.test(value) || /^0+$/.test(value)) throw new InvalidInput('Use a full, non-zero, lower-case Git commit SHA for both revisions.');
  return value;
}

export function repositoryRoot(directory) {
  let candidate;
  try {
    candidate = realpathSync(resolve(directory));
    if (!statSync(candidate).isDirectory()) throw new Error();
  } catch { throw new InvalidInput('The repository directory is unavailable.'); }
  // Remove only Git's output terminator. POSIX directory names may themselves
  // end in whitespace, including CR or LF; Windows forbids those final controls.
  const terminator = process.platform === 'win32' ? /\r?\n$/u : /\n$/u;
  const root = git(candidate, ['rev-parse', '--show-toplevel']).toString('utf8').replace(terminator, '');
  if (!root) throw new InvalidInput('A checked-out Git working tree is required.');
  return realpathSync(root);
}

// Keep argument lists short on Windows. A directory and one of its
// descendants must be queried separately so that Git cannot hide the tree.
function entries(repo, revision, paths) {
  const result = new Map();
  let batch = [];
  let bytes = 0;
  function collect() {
    if (!batch.length) return;
    const output = git(repo, ['ls-tree', '-lz', '--full-tree', revision, '--', ...batch]);
    const records = output.toString('utf8').split('\0');
    if (records.pop() !== '') throw new InvalidInput('Incomplete Git tree listing.');
    const requested = new Set(batch);
    for (const record of records) {
      const match = /^(100644|100755) blob ([a-f0-9]{40}|[a-f0-9]{64}) +(\d+)\t([\s\S]+)$/.exec(record);
      if (!match || !requested.delete(match[4])) {
        throw new InvalidInput('Only regular committed files are supported. Symlinks, directories and submodules cannot be sources or manifests.');
      }
      const size = Number(match[3]);
      if (!Number.isSafeInteger(size)) throw new InvalidInput('Git object size is outside the supported range.');
      result.set(match[4], { oid: match[2], size });
    }
    batch = [];
    bytes = 0;
  }
  for (const path of paths) {
    validatePath(path);
    const cost = Buffer.byteLength(path) + 4;
    if (bytes + cost > 8192 || batch.some(p => p.startsWith(path + '/') || path.startsWith(p + '/'))) collect();
    batch.push(path);
    bytes += cost;
  }
  collect();
  return result;
}

// Cat-file frames raw bytes with a header and a newline. Split by the declared
// size, never by blob content. Reject malformed or incomplete responses.
function observe(repo, batch, bytes, files) {
  if (!batch.length) return;
  const input = batch.map(item => item.oid + '\n').join('');
  const data = git(repo, ['cat-file', '--batch'], bytes + 128 * batch.length, input);
  let cursor = 0;
  for (const { id, oid, size } of batch) {
    const header = Buffer.from(oid + ' blob ' + size + '\n');
    const start = cursor + header.length;
    const end = start + size;
    if (!header.equals(data.subarray(cursor, start)) || data[end] !== 10) {
      throw new InvalidInput('Git returned unexpected or incomplete committed data.');
    }
    const sha256 = createHash('sha256').update(data.subarray(start, end)).digest('hex');
    files.set(id, { sha256, status: 'observed' });
    cursor = end + 1;
  }
  if (cursor !== data.length) throw new InvalidInput('Unexpected data after the last Git object.');
}

function readBlob(repo, record, limit) {
  if (record.size > limit) throw new InvalidInput('A committed file exceeds the documented size limit.');
  const bytes = git(repo, ['cat-file', 'blob', record.oid], limit + 1024);
  if (bytes.length !== record.size) throw new InvalidInput('Git returned an incomplete committed file.');
  return bytes;
}

export function snapshotFromGit(repo, revision, manifestPath = '.regnav/manifest.json') {
  validateRevision(revision);
  validatePath(manifestPath);
  if (git(repo, ['cat-file', '-t', revision]).toString('ascii').trim() !== 'commit') throw new InvalidInput('Both revisions must identify commit objects.');
  const manifestEntry = entries(repo, revision, [manifestPath]).get(manifestPath);
  if (!manifestEntry) throw new InvalidInput('The manifest must already be committed at both revisions. Establish and review the initial manifest before enabling this comparison.');
  const manifestBytes = readBlob(repo, manifestEntry, LIMITS.manifestBytes);
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes); }
  catch { throw new InvalidInput('The manifest must be valid UTF-8.'); }
  const manifest = parseManifest(text);
  const sources = entries(repo, revision, manifest.sources.map(source => source.path));
  let total = 0;
  for (const { size } of sources.values()) {
    if (size > LIMITS.sourceBytes) throw new InvalidInput('A committed file exceeds the documented size limit.');
    total += size;
    if (total > LIMITS.snapshotBytes) throw new InvalidInput('Tracked sources exceed the aggregate snapshot size limit.');
  }
  const files = new Map();
  let batch = [];
  let bytes = 0;
  for (const { id, path } of manifest.sources) {
    const record = sources.get(path);
    if (!record) {
      files.set(id, { sha256: null, status: 'missing' });
      continue;
    }
    if (bytes + record.size > LIMITS.sourceBytes) {
      observe(repo, batch, bytes, files);
      batch = [];
      bytes = 0;
    }
    batch.push({ id, ...record });
    bytes += record.size;
  }
  observe(repo, batch, bytes, files);
  // Preserve declaration order even when missing records preceded a batch read.
  return { revision, manifest, files: new Map(manifest.sources.map(({ id }) => [id, files.get(id)])) };
}
