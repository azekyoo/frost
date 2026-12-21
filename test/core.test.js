// Unit tests for src/main/core: the main process's pure logic. They pin down
// what the code does today, so a refactor or a port that changes it shows up
// here instead of as a window opening in the wrong place.
// Run: npm run test:core
const test = require('node:test');
const assert = require('node:assert/strict');

const { zoomSteps, displayKeyOf, scaleBoundsTo, ZOOM_MIN, ZOOM_MAX } = require('../src/main/core/geometry');
const { effectiveStatus, runsClaude, jsonLines } = require('../src/main/core/agents');
const { unquotePath, treeStatus, statusSummary } = require('../src/main/core/git');
const { cmpVersion } = require('../src/main/core/version');
const { cleanLaunch } = require('../src/main/core/launch');
const { stacksIn, shortUrl } = require('../src/main/core/profile');
const { pngRows, pngFile } = require('../src/main/core/png');
const zlib = require('node:zlib');

test('zoom steps land on whole or half device pixels', () => {
  assert.deepEqual(zoomSteps(1), [1, 1.5, 2, 2.5, 3]);
  assert.deepEqual(zoomSteps(2), [0.5, 0.75, 1, 1.25, 1.5, 2]);
  assert.deepEqual(zoomSteps(1.5), [1 / 1.5, 1, 2 / 1.5, 2.5 / 1.5, 2, 4 / 1.5]);
  for (const sf of [1, 1.25, 1.5, 1.75, 2, 2.5, 3]) {
    const steps = zoomSteps(sf);
    assert.ok(steps.length > 0);
    for (const z of steps) assert.ok(z >= ZOOM_MIN - 1e-6 && z <= ZOOM_MAX + 1e-6);
  }
  // no scale factor reported: treated as 1
  assert.deepEqual(zoomSteps(0), zoomSteps(1));
});

test('a display is keyed by resolution and scale, not by id', () => {
  assert.equal(displayKeyOf({ id: 7, size: { width: 2560, height: 1440 }, scaleFactor: 1.5 }), '2560x1440@1.5');
});

test('saved bounds are re-proportioned onto a screen of another size', () => {
  const laptop = { x: 0, y: 0, width: 1600, height: 900 };
  const big = { x: 1600, y: 0, width: 3200, height: 1800 };
  assert.deepEqual(scaleBoundsTo({ x: 400, y: 225, width: 800, height: 450 }, laptop, big), {
    width: 1600,
    height: 900,
    x: 2400,
    y: 450
  });
  // never below the minimum window size, never off the target screen
  const tiny = scaleBoundsTo({ x: 1500, y: 850, width: 100, height: 50 }, laptop, laptop);
  assert.deepEqual(tiny, { width: 480, height: 300, x: 1120, y: 600 });
  // nothing to scale from
  assert.equal(scaleBoundsTo({ x: 0, y: 0, width: 1, height: 1 }, null, big), null);
  assert.equal(scaleBoundsTo(null, laptop, big), null);
  assert.equal(scaleBoundsTo({ x: 0, y: 0, width: 1, height: 1 }, { x: 0, y: 0, width: 0, height: 9 }, big), null);
});

test('agent status: hooks win over the output heuristic', () => {
  const now = Date.now();
  assert.equal(effectiveStatus({ exited: true, hook: 'working', lastData: now }), 'exited');
  assert.equal(effectiveStatus({ hook: 'blocked', hookT: now, lastInput: now - 10, lastData: now }), 'blocked');
  // typed after it blocked: working again
  assert.equal(effectiveStatus({ hook: 'blocked', hookT: now - 10, lastInput: now, lastData: now }), 'working');
  assert.equal(effectiveStatus({ hook: 'working', lastData: now }), 'working');
  // a session that died without a Stop hook goes idle after a minute of silence
  assert.equal(effectiveStatus({ hook: 'working', lastData: now - 61000 }), 'idle');
  assert.equal(effectiveStatus({ hook: 'done', lastData: now }), 'done');
});

test('agent status without hooks needs sustained, recent output', () => {
  const now = Date.now();
  assert.equal(effectiveStatus({ lastData: now, busySince: now - 1000 }), 'working');
  // a single repaint is not work
  assert.equal(effectiveStatus({ lastData: now, busySince: now }), 'idle');
  assert.equal(effectiveStatus({ lastData: now }), 'idle');
  // flowing, but not lately
  assert.equal(effectiveStatus({ lastData: now - 3000, busySince: now - 5000 }), 'idle');
});

test('only a command that starts claude holds typed keys for its prompt', () => {
  for (const run of ['claude', 'claude --resume abc', '  claude.exe -c', 'CLAUDE.cmd', 'claude\t--x']) {
    assert.equal(runsClaude(run), true, run);
  }
  for (const run of ['git status', 'claudex', 'npx claude', 'echo claude', '']) {
    assert.equal(runsClaude(run), false, run);
  }
});

test('JSONL transcript slices: whole lines parsed, cut ends skipped', () => {
  const text = 'ype":"cut"}\n{"a":1}\n\n{"b":[2]}\n{"broken":\nnot json\n{"c":3';
  assert.deepEqual(jsonLines(text), [{ a: 1 }, { b: [2] }]);
});

test('git quoted paths are unquoted, octal escapes as UTF-8', () => {
  assert.equal(unquotePath('plain/file.txt'), 'plain/file.txt');
  assert.equal(unquotePath('"with space.txt"'), 'with space.txt');
  assert.equal(unquotePath('"tab\\there"'), 'tab\there');
  assert.equal(unquotePath('"q\\"uote"'), 'q"uote');
  assert.equal(unquotePath('"back\\\\slash"'), 'back\\slash');
  assert.equal(unquotePath('"\\351\\237\\263.txt"'), '音.txt');
  // only fully quoted strings are touched
  assert.equal(unquotePath('"half'), '"half');
});

test('porcelain status becomes one badge letter per path', () => {
  const out = ['?? new.txt', 'A  staged.js', ' M changed.css', 'D  gone.md', 'R  renamed.js', 'old-name.js', 'MM both.ts', ''].join('\0');
  assert.deepEqual(treeStatus(out), {
    'new.txt': 'U',
    'staged.js': 'A',
    'changed.css': 'M',
    'gone.md': 'D',
    'renamed.js': 'M',
    'both.ts': 'M'
  });
  assert.deepEqual(treeStatus(''), {});
});

test('versions compare by major, minor, patch', () => {
  assert.ok(cmpVersion('2.11.0', '2.10.9') > 0);
  assert.ok(cmpVersion('2.9.0', '2.10.0') < 0);
  assert.equal(cmpVersion('2.11.0', '2.11.0'), 0);
  assert.equal(cmpVersion('2.11.0-beta.1', '2.11.0'), 0);
  assert.ok(cmpVersion('3', '2.99.99') > 0);
});

test('a second launch hands over only a folder, a command or a profile', () => {
  assert.equal(cleanLaunch(null), null);
  assert.equal(cleanLaunch('C:\\x'), null);
  assert.equal(cleanLaunch({ profileId: 'pwsh' }), null);
  assert.deepEqual(cleanLaunch({ dir: 'C:\\code', run: '  ', profileId: 'pwsh', extra: 1 }), {
    dir: 'C:\\code',
    run: null,
    profileId: 'pwsh'
  });
  assert.deepEqual(cleanLaunch({ run: 'claude --resume x', dir: 5 }), { dir: null, run: 'claude --resume x', profileId: null });
});

test('profile stacks: samples in a window, grouped, builtins folded into their caller', () => {
  const cf = (functionName, url = '', lineNumber = 0) => ({ functionName, url, lineNumber, columnNumber: 0 });
  const profile = {
    nodes: [
      { id: 1, callFrame: cf('(root)'), children: [2, 5, 6] },
      { id: 2, callFrame: cf('tick', 'file:///C:/app/src/main/features/agents/agents.js', 9), children: [3] },
      { id: 3, callFrame: cf('readAll', 'file:///C:/app/src/main/features/agents/sessions.js', 41), children: [4] },
      { id: 4, callFrame: cf('parse'), children: [] },
      { id: 5, callFrame: cf('(program)'), children: [] },
      { id: 6, callFrame: cf('(garbage collector)'), children: [] }
    ],
    startTime: 1000,
    // t = 1010 .. 1100 every 10 µs
    samples: [5, 3, 4, 4, 3, 4, 5, 6, 5, 5],
    timeDeltas: Array(10).fill(10)
  };
  // window 1020..1060 holds samples 2-6: 3,4,4,3,4
  const r = stacksIn(profile, 1020, 1060);
  assert.equal(r.total, 5);
  assert.deepEqual(r.stacks, [
    { stack: 'readAll features/agents/sessions.js:42 < tick features/agents/agents.js:10', n: 5, pct: 100 }
  ]);
  const all = stacksIn(profile, 0, 1e9);
  assert.equal(all.total, 10);
  assert.equal(all.stacks[0].stack, 'readAll features/agents/sessions.js:42 < tick features/agents/agents.js:10');
  assert.equal(all.stacks[1].stack, '(program: native code, no script on the stack)');
  assert.equal(all.stacks[1].pct, 40);
  assert.equal(all.stacks[2].stack, '(garbage collector)');
  assert.deepEqual(stacksIn(profile, 5000, 6000), { total: 0, stacks: [] });
  assert.equal(shortUrl('C:\\Program Files\\Frost\\resources\\app.asar\\src\\main\\stalls.js'), 'stalls.js');
  assert.equal(shortUrl('file:///C:/x/node_modules/node-pty/lib/index.js'), 'node-pty/lib/index.js');
});

test('git status summary counts ahead, behind and changed files', () => {
  const out = [
    '# branch.oid 594db03',
    '# branch.head main',
    '# branch.upstream origin/main',
    '# branch.ab +2 -1',
    '1 .M N... 100644 100644 100644 a b src/a.js',
    '2 R. N... 100644 100644 100644 a b R100 new.js\told.js',
    '? notes.txt',
    ''
  ].join('\n');
  assert.deepStrictEqual(statusSummary(out), { ahead: 2, behind: 1, changed: 3 });
  // no upstream: nothing to be ahead of; CRLF output reads the same
  assert.deepStrictEqual(statusSummary('# branch.oid abc\r\n# branch.head topic\r\n'), { ahead: null, behind: null, changed: 0 });
});

test('a pasted image becomes a valid RGBA PNG with its pixels unchanged', () => {
  const w = 3, h = 2;
  // B, G, R, A as toBitmap gives them; the last pixel half transparent (premultiplied)
  const px = [[10, 20, 30, 255], [0, 0, 255, 255], [255, 255, 255, 255], [1, 2, 3, 255], [0, 0, 0, 0], [50, 25, 100, 128]];
  const bgra = Buffer.from(px.flat());
  const file = pngFile(w, h, zlib.deflateSync(pngRows(bgra, w, h)), zlib.crc32);
  assert.deepEqual([...file.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  // walk the chunks, checking each CRC
  const chunks = {};
  for (let at = 8; at < file.length; ) {
    const len = file.readUInt32BE(at);
    const type = file.toString('latin1', at + 4, at + 8);
    const data = file.subarray(at + 8, at + 8 + len);
    assert.equal(file.readUInt32BE(at + 8 + len), zlib.crc32(file.subarray(at + 4, at + 8 + len)) >>> 0, type + ' crc');
    chunks[type] = data;
    at += 12 + len;
  }
  assert.deepEqual(Object.keys(chunks), ['IHDR', 'IDAT', 'IEND']);
  assert.equal(chunks.IHDR.readUInt32BE(0), w);
  assert.equal(chunks.IHDR.readUInt32BE(4), h);
  assert.deepEqual([...chunks.IHDR.subarray(8)], [8, 6, 0, 0, 0]);
  // undo the Up filter and compare with the pixels as straight RGBA
  const raw = zlib.inflateSync(chunks.IDAT);
  const rgba = [];
  let above = Buffer.alloc(w * 4);
  for (let y = 0; y < h; y++) {
    const row = raw.subarray(y * (w * 4 + 1), (y + 1) * (w * 4 + 1));
    assert.equal(row[0], 2);
    const line = Buffer.alloc(w * 4);
    for (let i = 0; i < w * 4; i++) line[i] = (row[1 + i] + above[i]) & 255;
    for (let i = 0; i < w * 4; i += 4) rgba.push([...line.subarray(i, i + 4)]);
    above = line;
  }
  assert.deepEqual(rgba, [[30, 20, 10, 255], [255, 0, 0, 255], [255, 255, 255, 255], [3, 2, 1, 255], [0, 0, 0, 0], [199, 50, 100, 128]]);
});
