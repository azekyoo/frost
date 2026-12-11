// Checks the status bar: on by default, the pane's branch with git's own
// counts, machine load with sizes on hover, the last command's time and how it
// ended, and that turning it off gives the terminal its room back.
const { app } = require('electron');
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const TMP = path.join(app.getPath('temp'), 'frost-statusbartest');
const PORT = 9447;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.on('window-all-closed', () => {});

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let seq = 0;
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return {
    ready,
    send,
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      }
      return r.result?.value;
    }
  };
}

async function client() {
  const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json());
  const target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  const c = connect(target.webSocketDebuggerUrl);
  await c.ready;
  await c.send('Runtime.enable');
  return c;
}

async function waitReady(c, timeout = 40000) {
  const until = Date.now() + timeout;
  for (;;) {
    try {
      const ok = await c.eval(
        `Boolean(typeof state!=='undefined' && state.activeTab && state.activeTab.activePane && state.activeTab.activePane.cwd)`
      );
      if (ok) return;
    } catch {}
    if (Date.now() > until) throw new Error('window never became ready');
    await sleep(250);
  }
}


const bar = `(() => {
  const b = document.getElementById('statusbar');
  const r = b.getBoundingClientRect();
  const c = document.getElementById('content').getBoundingClientRect();
  const q = (s) => b.querySelector(s);
  const text = (s) => (q(s) && !q(s).hidden ? q(s).textContent : null);
  const tip = (s) => q(s)?.getAttribute('title') ?? q(s)?.frostTip ?? null;
  return {
    on: document.body.classList.contains('has-statusbar'),
    h: Math.round(r.height), top: Math.round(r.top), contentBottom: Math.round(c.bottom),
    timer: !!statusBar.timer,
    branch: text('.sb-branch-name') && !q('.sb-branch').hidden ? q('.sb-branch-name').textContent : null,
    ahead: text('.sb-ahead'), behind: text('.sb-behind'), changed: text('.sb-changed'),
    branchTip: tip('.sb-branch'),
    cpu: q('.sb-cpu b').textContent, mem: q('.sb-mem b').textContent, disk: q('.sb-disk b').textContent,
    cpuTip: tip('.sb-cpu'), memTip: tip('.sb-mem'), diskTip: tip('.sb-disk'), clockTip: tip('.sb-clock'),
    secs: text('.sb-secs'), failed: q('.sb-exit').classList.contains('failed'),
    time: q('.sb-time').textContent
  };
})()`;

(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  const configDir = path.join(TMP, 'config');
  fs.mkdirSync(configDir, { recursive: true });
  fs.writeFileSync(
    path.join(configDir, 'theme.json'),
    JSON.stringify(
      {
        material: 'glass',
        restoreSession: false,
        autoDetectAgents: false,
        startDir: ROOT,
        update: { check: false, download: false },
        notify: { agentBlocked: false, agentDone: false, commandSeconds: 0 }
      },
      null,
      2
    )
  );
  fs.writeFileSync(path.join(configDir, 'agents.json'), JSON.stringify({ spaces: [] }, null, 2));

  const env = {
    ...process.env,
    FROST_SHOT: JSON.stringify({ configDir, bounds: { x: 40, y: 40, width: 1100, height: 700 } })
  };
  for (const k of Object.keys(env)) if (/^CLAUDE/i.test(k)) delete env[k];
  const child = spawn(
    process.execPath,
    [ROOT, '--disable-features=CalculateNativeWinOcclusion', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(TMP, 'ud')}`],
    { cwd: ROOT, stdio: 'ignore', env }
  );

  let pass = 0;
  let fail = 0;
  const check = (name, ok, detail = '') => {
    ok ? pass++ : fail++;
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  };
  const waitFor = async (expr, timeout = 15000) => {
    const until = Date.now() + timeout;
    for (;;) {
      const v = await w.eval(expr).catch(() => null);
      if (v) return v;
      if (Date.now() > until) return null;
      await sleep(250);
    }
  };
  let w;

  try {
    await sleep(3000);
    w = await client();
    await waitReady(w);
    console.log('window ready');

    // what git itself says about this repo, to compare with the bar
    const git = (args) => spawnSync('git', ['-C', ROOT, ...args], { encoding: 'utf8' }).stdout.trim();
    const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
    const changed = git(['status', '--porcelain']).split('\n').filter(Boolean).length;
    const upstream = spawnSync('git', ['-C', ROOT, 'rev-parse', '--abbrev-ref', '@{u}'], { encoding: 'utf8' }).status === 0;
    const ahead = upstream ? +git(['rev-list', '--count', '@{u}..HEAD']) : 0;

    // git's answer comes after the branch: wait for both, and for a CPU figure
    await waitFor(`(() => { const b = ${bar}; return b.branch && (b.branchTip || '').includes('\\n') && b.cpu !== '–' })()`, 20000);
    let b = await w.eval(bar);
    check('the bar is on by default', b.on && b.timer && b.h > 20, JSON.stringify({ on: b.on, h: b.h }));
    check('and sits under the terminal', b.top >= b.contentBottom, `${b.contentBottom} -> ${b.top}`);
    check('it shows the pane\'s branch', b.branch === branch, `${b.branch} vs ${branch}`);
    check('changed files match git status', changed ? b.changed === '●' + changed : b.changed === null, `${b.changed} vs ${changed}`);
    check('commits not pushed match git', ahead ? b.ahead === '↑' + ahead : b.ahead === null, `${b.ahead} vs ${ahead}`);
    check('the branch says what the counts mean on hover', /changed|pushed|Up to date|No upstream/.test(b.branchTip || ''), JSON.stringify(b.branchTip));
    check('CPU, memory and disk read as percentages', [b.cpu, b.mem, b.disk].every((v) => /^\d{1,3}%$/.test(v)), `${b.cpu} ${b.mem} ${b.disk}`);
    check('CPU hover names the cores', /\d+ cores/.test(b.cpuTip || ''), JSON.stringify(b.cpuTip));
    check('memory hover gives sizes', /GB of .*(GB|TB) in use/.test(b.memTip || ''), JSON.stringify(b.memTip));
    check('disk hover gives free space', /free of .*(GB|TB)/.test(b.diskTip || ''), JSON.stringify(b.diskTip));
    check('the clock shows a time and a long date on hover', /\d/.test(b.time) && (b.clockTip || '').length > 8, `${b.time} / ${b.clockTip}`);

    // a command that fails: its time appears, with the red dot
    const fails = process.platform === 'win32' ? 'cmd /c exit 3' : 'false';
    await w.eval(`(() => { activePane().term.input(${JSON.stringify(fails + '\r')}); return true })()`);
    b = await waitFor(`(() => { const b = ${bar}; return b.secs && b.failed ? b : null })()`);
    check('a failed command shows its time with the red dot', !!b, JSON.stringify(b && { secs: b.secs, failed: b.failed }));
    const ok = process.platform === 'win32' ? 'cmd /c exit 0' : 'true';
    await w.eval(`(() => { activePane().term.input(${JSON.stringify(ok + '\r')}); return true })()`);
    b = await waitFor(`(() => { const b = ${bar}; return b.secs && !b.failed ? b : null })()`);
    check('and the next one that works turns it green', !!b);

    // off in Settings: gone, the terminal takes the room, nothing ticks
    const before = (await w.eval(bar)).contentBottom;
    await w.eval(`(() => { state.theme.statusBar = false; applyTheme(state.theme); return true })()`);
    await sleep(300);
    b = await w.eval(bar);
    check('turned off, the bar goes and stops ticking', !b.on && b.h === 0 && !b.timer, JSON.stringify({ on: b.on, h: b.h, timer: b.timer }));
    check('and the terminal grows into its room', b.contentBottom > before, `${before} -> ${b.contentBottom}`);
    await w.eval(`(() => { state.theme.statusBar = true; applyTheme(state.theme); return true })()`);
    b = await waitFor(`(() => { const b = ${bar}; return b.on && b.timer && b.h > 20 ? b : null })()`);
    check('and comes back when turned on', !!b);

    console.log(`\n${pass} passed, ${fail} failed`);
  } catch (e) {
    console.error('ERROR:', e.message);
    fail++;
  } finally {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGKILL');
    app.exit(fail ? 1 : 0);
  }
})();
