// push-main.sh in real git repositories: main moves on while a workflow works.
// node --test .github/scripts/test-push-main.js
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SCRIPT = path.join(__dirname, 'push-main.sh');
const env = { ...process.env, PUSH_MAIN_WAIT: '0', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
const git = (cwd, ...a) => execFileSync('git', a, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const write = (dir, files) => { for (const [f, t] of Object.entries(files)) t === null ? fs.unlinkSync(path.join(dir, f)) : fs.writeFileSync(path.join(dir, f), t); };
const commit = (dir, files, msg) => { write(dir, files); git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', msg); };

// other = what a merged pull request pushes meanwhile, run = what the workflow commits; returns main after the script
function race(t, keep, other, run, before) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'push-main-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bare = path.join(root, 'origin.git'), dev = path.join(root, 'dev'), job = path.join(root, 'job');
  git(root, 'init', '-q', '--bare', '-b', 'main', bare);
  git(root, 'clone', '-q', bare, dev);
  git(dev, 'checkout', '-q', '-B', 'main');
  commit(dev, { 'page.html': 'old\n', 'other.html': 'old\n', 'state file.json': '{}\n' }, 'start');
  git(dev, 'push', '-q', 'origin', 'main');
  git(root, 'clone', '-q', '--depth=1', 'file://' + bare, job); // like actions/checkout
  if (other) { commit(dev, other, 'pull request'); git(dev, 'push', '-q', 'origin', 'main'); }
  commit(job, run, 'workflow');
  if (before) before({ bare, job });
  const r = spawnSync('bash', [SCRIPT, keep], { cwd: job, env, encoding: 'utf8' });
  const show = f => { const s = spawnSync('git', ['show', 'main:' + f], { cwd: bare, env, encoding: 'utf8' }); return s.status ? null : s.stdout; };
  return { r, show, log: git(bare, 'log', '--format=%s', 'main').trim().split('\n'), status: git(job, 'status', '--porcelain') };
}

test('nothing moved: a plain push', t => {
  const x = race(t, 'main', null, { 'page.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stderr);
  assert.equal(x.show('page.html'), 'run\n');
});

test('main moved in other files: both changes stay', t => {
  const x = race(t, 'main', { 'other.html': 'pr\n' }, { 'page.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stderr);
  assert.equal(x.show('page.html'), 'run\n');
  assert.equal(x.show('other.html'), 'pr\n');
  assert.deepEqual(x.log, ['workflow', 'pull request', 'start']);
});

test('conflict, main: the pull request stays, the other files of the run are published', t => {
  const x = race(t, 'main', { 'page.html': 'pr\n' }, { 'page.html': 'run\n', 'other.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr);
  assert.equal(x.show('page.html'), 'pr\n');
  assert.equal(x.show('other.html'), 'run\n');
  assert.match(x.r.stdout, /::warning::.*page\.html/);
  assert.equal(x.status, '');
});

test('conflict, mine: the version of the run (a file name with a space too)', t => {
  const x = race(t, 'mine', { 'state file.json': '{"a":1}\n' }, { 'state file.json': '{"b":1}\n' });
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr);
  assert.equal(x.show('state file.json'), '{"b":1}\n');
});

test('main: a page the pull request deleted does not come back', t => {
  const x = race(t, 'main', { 'page.html': null }, { 'page.html': 'run\n', 'other.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr);
  assert.equal(x.show('page.html'), null);
  assert.equal(x.show('other.html'), 'run\n');
});

test('mine: a queue item the run removed stays removed', t => {
  const x = race(t, 'mine', { 'page.html': 'pr\n' }, { 'page.html': null, 'other.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr);
  assert.equal(x.show('page.html'), null);
});

test('main: everything of the run was in conflict, nothing is left to push', t => {
  const x = race(t, 'main', { 'page.html': 'pr\n' }, { 'page.html': 'run\n' });
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr);
  assert.equal(x.show('page.html'), 'pr\n');
  assert.deepEqual(x.log, ['pull request', 'start']);
});

test('a push that is refused ends with an error and a clean copy', t => {
  const x = race(t, 'main', { 'page.html': 'pr\n' }, { 'page.html': 'run\n', 'other.html': 'run\n' }, ({ bare }) => {
    fs.writeFileSync(path.join(bare, 'hooks', 'pre-receive'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  });
  assert.equal(x.r.status, 1);
  assert.equal(x.status, '');
  assert.equal(x.show('page.html'), 'pr\n');
});

test('no rule given: an error, nothing pushed', t => {
  const x = race(t, '', null, { 'page.html': 'run\n' });
  assert.equal(x.r.status, 2);
  assert.equal(x.show('page.html'), 'old\n');
});
