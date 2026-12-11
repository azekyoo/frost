// ---------- status bar ----------
// The strip along the foot of the window: the branch and last command of the
// pane in use, the machine's load, the clock. Every design draws it from its
// own tokens (styles/statusbar.css, touched up in designs/). Off in Settings
// (theme.statusBar), nothing here ticks and main is never asked for numbers.

const statusBar = {
  el: document.getElementById('statusbar'),
  timer: 0,
  ticks: 0,
  stats: null,
  git: null, // { cwd, ahead, behind, changed } for the pane the bar speaks for
  gitAsking: false,
  gitAt: 0,
  shown: {} // what is on screen now, so a tick only writes what changed
};

function buildStatusBar() {
  statusBar.el.innerHTML = `
    <span class="sb-branch" hidden>
      <svg viewBox="0 0 16 16"><circle cx="4.5" cy="3.5" r="1.5" /><circle cx="4.5" cy="12.5" r="1.5" /><circle cx="11.5" cy="5.5" r="1.5" /><path d="M4.5 5v6M11.5 7c0 2.5-3 2.5-6.2 4.6" /></svg>
      <b class="sb-branch-name"></b>
      <span class="sb-git sb-ahead" hidden></span><span class="sb-git sb-behind" hidden></span><span class="sb-git sb-changed" hidden></span>
    </span>
    <span class="sb-last" hidden><i class="sb-exit"></i><span class="sb-secs"></span></span>
    <span class="sb-sep"></span>
    <span class="sb-stat sb-cpu">
      <svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1.5" /><path d="M6.5 1.75v2.25M9.5 1.75v2.25M6.5 12v2.25M9.5 12v2.25M1.75 6.5h2.25M1.75 9.5h2.25M12 6.5h2.25M12 9.5h2.25" /></svg>
      <span>CPU</span><b>–</b>
    </span>
    <span class="sb-stat sb-mem">
      <span class="sb-meter"><i></i></span>
      <span>MEM</span><b>–</b>
    </span>
    <span class="sb-stat sb-disk">
      <svg viewBox="0 0 16 16"><rect x="2.25" y="3" width="11.5" height="10" rx="2" /><path d="M2.25 9.5h11.5M11 11.25h.01" /></svg>
      <span>DISK</span><b>–</b>
    </span>
    <span class="sb-fill"></span>
    <span class="sb-clock">
      <svg viewBox="0 0 16 16"><rect x="2.25" y="3" width="11.5" height="10.75" rx="2" /><path d="M2.25 6.5h11.5M5.5 1.75v2.5M10.5 1.75v2.5" /></svg>
      <b class="sb-time"></b><span class="sb-date"></span>
    </span>`;
  const q = (s) => statusBar.el.querySelector(s);
  statusBar.parts = {
    branch: q('.sb-branch'),
    branchName: q('.sb-branch-name'),
    ahead: q('.sb-ahead'),
    behind: q('.sb-behind'),
    changed: q('.sb-changed'),
    cpuBox: q('.sb-cpu'),
    memBox: q('.sb-mem'),
    diskBox: q('.sb-disk'),
    clock: q('.sb-clock'),
    last: q('.sb-last'),
    exit: q('.sb-exit'),
    secs: q('.sb-secs'),
    cpu: q('.sb-cpu b'),
    mem: q('.sb-mem b'),
    memBar: q('.sb-mem .sb-meter i'),
    disk: q('.sb-disk b'),
    time: q('.sb-time'),
    date: q('.sb-date')
  };
}

// Writes only on change: the bar ticks every second, and a text node set to
// the same string still costs a style pass.
function sbSet(key, node, text) {
  if (statusBar.shown[key] === text) return;
  statusBar.shown[key] = text;
  node.textContent = text;
}

function sbHidden(key, node, hidden) {
  if (statusBar.shown[key] === hidden) return;
  statusBar.shown[key] = hidden;
  node.hidden = hidden;
}

function fmtSeconds(s) {
  if (s < 60) return s.toFixed(1) + 's';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${Math.round(s % 60)}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

// The pane the bar speaks for: the focused one, or in the agent tab the picked
// agent's own (its branch is the one its diff is about).
function statusTarget() {
  const tab = state.activeTab;
  if (!tab) return {};
  if (tab.kind === 'agents') {
    const agent = tab.selected ? globalAgents.get(tab.selected) : null;
    const pane = agent?.leaf || tab.activePane;
    return { pane, branch: agent?.branch || pane?.branch, cwd: agent?.cwd || pane?.cwd };
  }
  const pane = tab.activePane;
  return { pane, branch: pane?.branch, cwd: pane?.cwd };
}

// Sizes for the hover text: binary units, as Explorer and Finder's own
// "GB" for memory are
function fmtBytes(n) {
  if (!Number.isFinite(n)) return '?';
  const gb = n / 1024 ** 3;
  if (gb >= 1000) return (gb / 1024).toFixed(1) + ' TB';
  if (gb >= 100) return Math.round(gb) + ' GB';
  return gb.toFixed(1) + ' GB';
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function sbTitle(key, node, text) {
  if (statusBar.shown[key] === text) return;
  statusBar.shown[key] = text;
  node.title = text;
}

// Asked when the folder changes, after each command, and every 5 s besides
// (a commit or push made in another window), never two at once.
function refreshGit(cwd, force) {
  if (!cwd) {
    statusBar.git = null;
    return;
  }
  const stale = statusBar.git?.cwd !== cwd;
  if (statusBar.gitAsking || (!force && !stale && Date.now() - statusBar.gitAt < 5000)) return;
  if (stale) statusBar.git = null;
  statusBar.gitAsking = true;
  statusBar.gitAt = Date.now();
  api
    .gitSummary(cwd)
    .then((g) => {
      statusBar.git = g ? { cwd, ...g } : { cwd };
    })
    .catch(() => {})
    .finally(() => {
      statusBar.gitAsking = false;
      paintStatusBar();
    });
}

function paintGit(cwd) {
  const p = statusBar.parts;
  const g = statusBar.git?.cwd === cwd ? statusBar.git : null;
  const ahead = g?.ahead || 0;
  const behind = g?.behind || 0;
  const changed = g?.changed || 0;
  sbHidden('aheadHidden', p.ahead, !ahead);
  sbHidden('behindHidden', p.behind, !behind);
  sbHidden('changedHidden', p.changed, !changed);
  sbSet('ahead', p.ahead, '↑' + ahead);
  sbSet('behind', p.behind, '↓' + behind);
  sbSet('changed', p.changed, '●' + changed);
  const lines = [];
  if (g && g.ahead === null) lines.push('No upstream branch');
  if (ahead) lines.push(plural(ahead, 'commit', 'commits') + ' not pushed');
  if (behind) lines.push(plural(behind, 'commit', 'commits') + ' to pull');
  if (changed) lines.push(plural(changed, 'file', 'files') + ' changed');
  if (g && !lines.length) lines.push('Up to date, nothing changed');
  sbTitle('gitTitle', p.branch, [cwd, ...lines].filter(Boolean).join('\n'));
}

function paintStatusBar() {
  const p = statusBar.parts;
  const { pane, branch, cwd } = statusTarget();
  sbHidden('branchHidden', p.branch, !branch);
  sbSet('branch', p.branchName, branch || '');
  if (branch) {
    // a command just finished: it may have committed, pulled or edited
    const ran = pane?.lastSeconds !== statusBar.shown.gitRan;
    statusBar.shown.gitRan = pane?.lastSeconds;
    refreshGit(cwd, ran);
    paintGit(cwd);
  }
  const secs = pane?.lastSeconds;
  sbHidden('lastHidden', p.last, !Number.isFinite(secs));
  if (Number.isFinite(secs)) {
    sbSet('secs', p.secs, fmtSeconds(secs));
    const failed = Number.isFinite(pane.lastExit) && pane.lastExit !== 0;
    if (statusBar.shown.failed !== failed) {
      statusBar.shown.failed = failed;
      p.exit.classList.toggle('failed', failed);
      p.last.title = failed ? `Last command failed (exit ${pane.lastExit})` : 'How long the last command took';
    }
  }
  const st = statusBar.stats;
  const pct = (v) => (Number.isFinite(v) ? v + '%' : '–');
  sbSet('cpu', p.cpu, pct(st?.cpu));
  sbSet('mem', p.mem, pct(st?.mem));
  sbSet('disk', p.disk, pct(st?.disk));
  if (Number.isFinite(st?.mem) && statusBar.shown.memBar !== st.mem) {
    statusBar.shown.memBar = st.mem;
    p.memBar.style.width = st.mem + '%';
  }
  if (st) {
    sbTitle('cpuTitle', p.cpuBox, [`Processor in use, all ${st.cpuCores} cores`, st.cpuModel].filter(Boolean).join('\n'));
    sbTitle('memTitle', p.memBox, `Memory: ${fmtBytes(st.memUsed)} of ${fmtBytes(st.memTotal)} in use`);
    if (Number.isFinite(st.diskTotal)) {
      sbTitle('diskTitle', p.diskBox, `Disk: ${fmtBytes(st.diskFree)} free of ${fmtBytes(st.diskTotal)}\nthe one holding ${st.diskPath}`);
    }
  }
  const now = new Date();
  sbTitle('clockTitle', p.clock, now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
  sbSet('time', p.time, now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  sbSet('date', p.date, now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }));
}

async function refreshSysStats() {
  try {
    statusBar.stats = await api.sysStats();
  } catch {}
}

function statusTick() {
  if (document.hidden) return; // nothing to see; the next tick after showing catches up
  // load every third second: it is a figure to glance at, not a graph. The
  // first CPU figure needs two samples, so it asks again until it has one.
  if (statusBar.ticks++ % 3 === 0 || statusBar.stats?.cpu == null) refreshSysStats().then(paintStatusBar);
  else paintStatusBar();
}

// Called from applyTheme, so the Settings switch takes effect at once.
function syncStatusBar() {
  const want = state.theme?.statusBar !== false;
  document.body.classList.toggle('has-statusbar', want);
  if (want === !!statusBar.timer) return;
  if (want) {
    if (!statusBar.parts) buildStatusBar();
    statusBar.shown = {};
    statusBar.ticks = 0;
    statusTick();
    statusBar.timer = setInterval(statusTick, 1000);
  } else {
    clearInterval(statusBar.timer);
    statusBar.timer = 0;
    statusBar.stats = null;
  }
}
