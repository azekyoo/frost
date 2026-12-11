const { app, ipcMain } = require('electron');
const fs = require('fs');
const os = require('os');

// ---------- machine load ----------
// CPU, memory and disk use for the status bar the Dream Glass design shows.
// Nothing runs on a timer here: the renderer asks while the bar is on screen,
// and the CPU figure is the busy share of the time between two asks.

let lastCpu = null; // { idle, total } summed over every core, at the last ask

function cpuTimes() {
  let idle = 0;
  let total = 0;
  for (const c of os.cpus()) {
    const t = c.times;
    idle += t.idle;
    total += t.user + t.nice + t.sys + t.idle + t.irq;
  }
  return { idle, total };
}

function cpuPercent() {
  const now = cpuTimes();
  const prev = lastCpu;
  lastCpu = now;
  if (!prev) return null; // the first ask has nothing to compare with
  const total = now.total - prev.total;
  if (total <= 0) return null;
  return Math.round(100 * (1 - (now.idle - prev.idle) / total));
}

// Electron's figure, not os.freemem(): it counts memory the system can hand
// back as free, which is what "in use" means to a person. On a Mac `free`
// leaves out file cache and purgeable memory, which Electron reports apart
// (fileBacked, purgeable; absent elsewhere) and Activity Monitor doesn't count
// as used. In bytes; Electron gives kilobytes.
function memBytes() {
  try {
    const m = process.getSystemMemoryInfo();
    const free = m.free + (m.fileBacked || 0) + (m.purgeable || 0);
    if (m.total > 0) return { total: m.total * 1024, used: Math.max(0, m.total - free) * 1024 };
  } catch {}
  return { total: os.totalmem(), used: os.totalmem() - os.freemem() };
}

// The disk the home folder is on, which is the one a terminal fills. Free is
// what this user may still write (bavail), as Explorer and Finder count it.
async function diskBytes() {
  try {
    const home = app.getPath('home');
    const s = await fs.promises.statfs(home);
    if (!s.blocks) return null;
    return { total: s.blocks * s.bsize, free: s.bavail * s.bsize, path: home };
  } catch {
    return null;
  }
}

const pct = (part, whole) => (whole > 0 ? Math.round((100 * part) / whole) : null);

// Fixed for the life of the process
const cpuModel = (os.cpus()[0]?.model || '').trim();
const cpuCores = os.cpus().length;

ipcMain.handle('sys:stats', async () => {
  const mem = memBytes();
  const disk = await diskBytes();
  return {
    cpu: cpuPercent(),
    cpuModel,
    cpuCores,
    mem: pct(mem.used, mem.total),
    memUsed: mem.used,
    memTotal: mem.total,
    disk: disk ? pct(disk.total - disk.free, disk.total) : null,
    diskFree: disk?.free ?? null,
    diskTotal: disk?.total ?? null,
    diskPath: disk?.path ?? null
  };
});

Object.assign(module.exports, { cpuPercent, memBytes, diskBytes });
