// What a stretch of a V8 CPU profile was spent on, as call stacks. Used for a
// main-process freeze: the sampler runs on its own thread, so it records
// whatever held the main one, labelled by Frost or not, script or native call.
//
// A profile is V8's own shape: nodes (id, callFrame, children), samples (the
// node each sample hit) and timeDeltas (µs between samples, from startTime).

// "file:///C:/…/src/main/features/x.js" or "…\app.asar\src\main\…" -> "features/x.js"
function shortUrl(url) {
  return String(url || '')
    .replace(/^file:\/\/\/?/, '')
    .replace(/\\/g, '/')
    .replace(/^.*?\/src\/main\//, '')
    .replace(/^.*?\/node_modules\//, '');
}

function frameText(cf) {
  const name = cf.functionName || '(anonymous)';
  return cf.url ? `${name} ${shortUrl(cf.url)}:${cf.lineNumber + 1}` : name;
}

// V8's names for samples with no script frame on the stack
const SPECIAL = {
  '(program)': '(program: native code, no script on the stack)',
  '(garbage collector)': '(garbage collector)',
  '(idle)': '(idle)'
};

// Samples between `from` and `to` (the profile's own µs clock), grouped by
// stack. A stack is read from the innermost frame out, `depth` frames deep.
// Builtins with no source (Date.now, Atomics.wait, JSON.parse…) are dropped
// from the inner end when a frame of real code sits above them, so a loop that
// keeps calling one reads as the loop, not as one entry per builtin.
function stacksIn(profile, from, to, { top = 3, depth = 8 } = {}) {
  const nodes = new Map();
  const parent = new Map();
  for (const n of profile.nodes || []) {
    nodes.set(n.id, n);
    for (const c of n.children || []) parent.set(c, n.id);
  }
  const stackCache = new Map();
  const stackOf = (id) => {
    if (stackCache.has(id)) return stackCache.get(id);
    const frames = [];
    for (let at = id; at != null; at = parent.get(at)) {
      const cf = nodes.get(at)?.callFrame;
      if (!cf || cf.functionName === '(root)') break;
      frames.push(cf);
    }
    let text;
    if (frames.length === 1 && SPECIAL[frames[0].functionName]) text = SPECIAL[frames[0].functionName];
    else {
      let i = 0;
      while (i < frames.length - 1 && !frames[i].url) i++;
      text = frames.slice(i, i + depth).map(frameText).join(' < ') || '(unknown)';
    }
    stackCache.set(id, text);
    return text;
  };

  const counts = new Map();
  let total = 0;
  let t = profile.startTime;
  const samples = profile.samples || [];
  const deltas = profile.timeDeltas || [];
  for (let i = 0; i < samples.length; i++) {
    t += deltas[i] || 0;
    if (t < from || t > to) continue;
    total++;
    const key = stackOf(samples[i]);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const stacks = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([stack, n]) => ({ stack, n, pct: Math.round((n / total) * 100) }));
  return { total, stacks };
}

Object.assign(module.exports, { stacksIn, shortUrl });
