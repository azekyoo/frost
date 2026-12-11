const { ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { execFile, spawnSync } = require('child_process');
const stalls = require('../stalls');

const { STATUS_DIR } = require('../env');
const { statusSummary } = require('../core/git');

// ---------- git branch for tab titles ----------
// Read .git/HEAD straight off disk: this runs on every shell prompt, and
// spawning git there would block the main process on each keystroke-to-prompt.

const branchCache = new Map(); // cwd -> { branch, at }

function findGitDir(from) {
  let dir = path.resolve(from);
  for (;;) {
    const p = path.join(dir, '.git');
    try {
      const st = fs.statSync(p);
      if (st.isDirectory()) return p;
      if (st.isFile()) {
        // worktree or submodule: .git is a file pointing at the real gitdir
        const m = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(p, 'utf8'));
        if (m) return path.resolve(dir, m[1].trim());
      }
    } catch {}
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

function branchFor(cwd) {
  if (!cwd) return null;
  const hit = branchCache.get(cwd);
  if (hit && Date.now() - hit.at < 1000) return hit.branch;
  let branch = null;
  const gitDir = findGitDir(cwd);
  if (gitDir) {
    try {
      const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
      const m = /^ref:\s*refs\/heads\/(.+)$/.exec(head);
      branch = m ? m[1] : head.slice(0, 7); // detached: short sha
    } catch {}
  }
  if (branchCache.size > 200) branchCache.clear();
  branchCache.set(cwd, { branch, at: Date.now() });
  return branch;
}

ipcMain.handle('git:branch', (_e, cwd) => branchFor(cwd));

// Shells disagree on how to spell a directory: PowerShell reports
// C:\dev\repo, the bash wrapper's `pwd -W` reports C:/dev/repo. Same place, and
// comparing them as strings meant one repo could appear twice — once live, once
// as a resumable session.
function canonPath(p) {
  if (!p) return p;
  return path.resolve(String(p).trim()).replace(/[\\/]+$/, '');
}

// One git for both answers: starting git costs ~80ms on Windows, and this runs
// on the process every terminal's input and output passes through. The
// --abbrev-ref applies to the HEAD after it only, so the commit comes first.
function gitInfoRaw(cwd) {
  const r = spawnSync('git', ['-C', cwd, 'rev-parse', 'HEAD', '--abbrev-ref', 'HEAD'], {
    encoding: 'utf8',
    windowsHide: true
  });
  if (r.status !== 0) return { git: false, branch: null, baseCommit: null };
  const [hash, branch] = (r.stdout || '').split(/\r?\n/).map((s) => s.trim());
  return {
    git: true,
    branch: branch || 'HEAD',
    baseCommit: hash || 'HEAD'
  };
}
const gitInfo = stalls.timed('git info', gitInfoRaw);

// What the tracked files looked like when the session started, uncommitted
// edits included, as a tree object. Diffing against HEAD instead would count
// work that was already lying around as the session's own. Untracked files stay
// out of the tree — git diff can't see them, so they would read as deleted —
// and are remembered by name instead, to be left out of the list. The
// tree is built in a throwaway index, so the real index and files are never
// touched; it hangs off no ref, and git's gc collects it in time.
// git spells a path with non-ASCII in it — 音.txt — as octal escapes in
// quotes unless told not to. Names with spaces or quotes stay quoted either
// way; unquotePath reads those. The same setting has to be used everywhere
// status lines are compared, or the snapshot and the diff disagree.
const UTF8_PATHS = ['-c', 'core.quotePath=false'];

// Taken without holding up the process: every terminal's input and output
// passes through here, and the snapshot is several gits.
function gitRun(cwd, args, env) {
  return new Promise((resolve) => {
    execFile('git', ['-C', cwd, ...args], { encoding: 'utf8', env, windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (err, stdout) =>
      resolve({ ok: !err, stdout: stdout || '' })
    );
  });
}

// The folder a path is in, or is: it may not exist yet — a Write creating a
// file in a new folder — so the nearest one that does.
function nearestDir(p) {
  let dir = p;
  while (!fs.existsSync(dir)) {
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
  try {
    return fs.statSync(dir).isFile() ? path.dirname(dir) : dir;
  } catch {
    return null;
  }
}

// The repo a path lives in, file or folder.
function repoRootOfRaw(p) {
  const dir = nearestDir(p);
  if (!dir) return null;
  const r = spawnSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 && r.stdout.trim() ? canonPath(r.stdout.trim()) : null;
}
const repoRootOf = stalls.timed('git root', repoRootOfRaw);

const within = (dir, p) => {
  const rel = path.relative(dir, p);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

// Where HEAD pointed at a moment in the past: the newest reflog entry from
// before it, else the last commit made before it. Waited on, not blocked on:
// two gits, run from a promise callback, where a slow one froze the process
// with nothing labelled to say so.
async function commitAt(root, ms) {
  const log = await gitRun(root, ['reflog', 'show', '-n', '5000', '--date=unix', '--format=%H %gd', 'HEAD']);
  for (const line of log.stdout.split(/\r?\n/)) {
    const m = /^([0-9a-f]{40,64}) HEAD@\{(\d+)\}$/.exec(line.trim());
    if (m && +m[2] * 1000 <= ms) return m[1]; // newest first
  }
  const before = await gitRun(root, ['rev-list', '-1', `--before=${Math.floor(ms / 1000)}`, 'HEAD']);
  return before.stdout.trim() || null;
}

async function snapshotBaseAsync(cwd, head) {
  const untracked = new Set();
  const st = await gitRun(cwd, [...UTF8_PATHS, 'status', '--porcelain']);
  for (const line of st.stdout.split(/\r?\n/)) {
    if (line.startsWith('??')) untracked.add(line);
  }
  if (!st.ok || !st.stdout.trim()) return { base: head, untracked };
  const tmp = path.join(STATUS_DIR, `idx-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  try {
    const real = await gitRun(cwd, ['rev-parse', '--path-format=absolute', '--git-path', 'index']);
    // starting from a copy of the real index keeps its stat cache: only
    // changed files get re-hashed
    try {
      await fs.promises.copyFile(real.stdout.trim(), tmp);
    } catch {
      // without the real index to start from, the snapshot would be empty and
      // every file would read as added; HEAD is the honest fallback
      return { base: head, untracked };
    }
    const env = { ...process.env, GIT_INDEX_FILE: tmp };
    if (!(await gitRun(cwd, ['add', '-u'], env)).ok) return { base: head, untracked };
    const tree = await gitRun(cwd, ['write-tree'], env);
    const hash = tree.stdout.trim();
    return tree.ok && hash ? { base: hash, untracked } : { base: head, untracked };
  } finally {
    fs.promises.unlink(tmp).catch(() => {});
  }
}

// The status bar's ↑ ● next to the branch. Asked every few seconds, so it
// takes no optional lock: a background status must never make the user's own
// `git commit` fail on index.lock. Not a repo, or no git: null, and the bar
// shows the branch alone.
ipcMain.handle('git:summary', async (_e, cwd) => {
  if (typeof cwd !== 'string' || !cwd || !findGitDir(cwd)) return null;
  const r = await gitRun(cwd, ['--no-optional-locks', 'status', '--porcelain=v2', '--branch']);
  return r.ok ? statusSummary(r.stdout) : null;
});

Object.assign(module.exports, {
  branchCache,
  findGitDir,
  branchFor,
  canonPath,
  gitInfoRaw,
  gitInfo,
  UTF8_PATHS,
  gitRun,
  nearestDir,
  repoRootOfRaw,
  repoRootOf,
  within,
  commitAt,
  snapshotBaseAsync
});
