// The settings panel, and the update section inside it.

// ---------- settings UI ----------

const s = {
  material: document.getElementById('s-material'),
  colorMode: document.getElementById('s-colormode'),
  glassBlur: document.getElementById('s-glass-blur'),
  readability: document.getElementById('s-readability'),
  readabilityVal: document.getElementById('s-readability-val'),
  glassBlurVal: document.getElementById('s-glass-blur-val'),
  contrast: document.getElementById('s-contrast'),
  gpu: document.getElementById('s-gpu'),
  defaultProfile: document.getElementById('s-profile'),
  restoreSession: document.getElementById('s-restore'),
  statusBar: document.getElementById('s-statusbar'),
  spareShells: document.getElementById('s-spares'),
  notifyBlocked: document.getElementById('s-notify-blocked'),
  notifyDone: document.getElementById('s-notify-done'),
  notifySeconds: document.getElementById('s-notify-seconds'),
  notifySecondsVal: document.getElementById('s-notify-seconds-val'),
  autoDetect: document.getElementById('s-autodetect'),
  copyOnSelect: document.getElementById('s-copyonselect'),
  pasteWarn: document.getElementById('s-paste-warn'),
  pasteWarnAgent: document.getElementById('s-paste-warn-agent'),
  ligatures: document.getElementById('s-ligatures'),
  typingGlow: document.getElementById('s-typing-glow'),
  startDir: document.getElementById('s-startdir'),
  editor: document.getElementById('s-editor'),
  tintColor: document.getElementById('s-tint-color'),
  tintAlpha: document.getElementById('s-tint-alpha'),
  tintAlphaVal: document.getElementById('s-tint-alpha-val'),
  fontFamily: document.getElementById('s-font-family'),
  fontSize: document.getElementById('s-font-size'),
  fontSizeVal: document.getElementById('s-font-size-val'),
  fontWeight: document.getElementById('s-font-weight'),
  fontWeightVal: document.getElementById('s-font-weight-val'),
  fg: document.getElementById('s-fg'),
  lineHeight: document.getElementById('s-line-height'),
  lineHeightVal: document.getElementById('s-line-height-val'),
  padding: document.getElementById('s-padding'),
  paddingVal: document.getElementById('s-padding-val'),
  radius: document.getElementById('s-radius'),
  radiusVal: document.getElementById('s-radius-val'),
  scrollback: document.getElementById('s-scrollback'),
  scrollbackVal: document.getElementById('s-scrollback-val'),
  cursorStyle: document.getElementById('s-cursor-style'),
  cursorBlink: document.getElementById('s-cursor-blink'),
  updateCheck: document.getElementById('s-update-check'),
  updateDownload: document.getElementById('s-update-download')
};

function toggleSettings() {
  closeSelectMenu();
  el.settings.classList.toggle('open');
  const diag = document.getElementById('diag');
  if (el.settings.classList.contains('open') && diag) {
    const node = state.activeTab ? firstLeaf(state.activeTab.root) : null;
    diag.textContent = node
      ? `diag — renderer: ${node.webgl ? 'webgl' : 'dom'} · unicode: ${node.term.unicode.activeVersion} · ${node.term.cols}x${node.term.rows} · cwd: ${node.cwd || '(none reported)'} · branch: ${node.branch || '-'} · title: ${node.oscTitle || '-'}`
      : 'diag — no terminal';
  }
}

document.getElementById('btn-settings').addEventListener('click', toggleSettings);
document.getElementById('btn-settings-close').addEventListener('click', toggleSettings);

// Esc closes the panel. Caught on the way down, before the terminal behind it
// sees the key: a pane that still has the focus would otherwise get the Esc
// too, and in claude that interrupts the agent. Anything layered above the
// panel (a question, the palette, Peek) answers Esc first.
window.addEventListener(
  'keydown',
  (ev) => {
    if (ev.key !== 'Escape' || ev.ctrlKey || ev.altKey || ev.shiftKey || ev.metaKey) return;
    if (!el.settings.classList.contains('open')) return;
    if (document.querySelector('#modal.open, #palette.open, #peek.open, .select-menu.open')) return;
    ev.preventDefault();
    ev.stopPropagation();
    toggleSettings();
    activePane()?.term.focus();
  },
  true
);
const btnNewTab = document.getElementById('btn-newtab');
btnNewTab.addEventListener('click', () => newTab());
btnNewTab.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  openProfileMenu(btnNewTab);
});
const btnNewTabMenu = document.getElementById('btn-newtab-menu');
btnNewTabMenu.addEventListener('click', () => openProfileMenu(btnNewTabMenu));
document.getElementById('btn-agents').addEventListener('click', () => newAgentTab());

function populateProfileSelect() {
  s.defaultProfile.replaceChildren(
    ...profiles.map((p) => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.name;
      return o;
    })
  );
  if (state.theme?.defaultProfile) s.defaultProfile.value = state.theme.defaultProfile;
}
async function populateFontList() {
  const families = await api.fontsList();
  const ctx = document.createElement('canvas').getContext('2d');
  const isMono = (f) => {
    ctx.font = `16px "${f}"`;
    return Math.abs(ctx.measureText('iiiiii').width - ctx.measureText('WWWWWW').width) < 0.5;
  };
  const monos = families.filter(isMono);
  const current = s.fontFamily.value;
  s.fontFamily.replaceChildren(
    ...monos.map((f) => {
      const o = document.createElement('option');
      o.value = f;
      o.textContent = f;
      return o;
    })
  );
  if (current && !monos.includes(current)) {
    const o = document.createElement('option');
    o.value = current;
    o.textContent = current;
    s.fontFamily.prepend(o);
  }
  if (current) s.fontFamily.value = current;
}

document.getElementById('s-startdir-browse').addEventListener('click', async () => {
  const dir = await api.pickDir();
  if (dir) {
    s.startDir.value = dir;
    onSettingChange();
  }
});
document.getElementById('btn-open-theme').addEventListener('click', () => api.themeOpenFile('json'));
document.getElementById('btn-open-css').addEventListener('click', () => api.themeOpenFile('css'));
document.getElementById('btn-open-keys').addEventListener('click', () => api.themeOpenFile('keys'));

function parseTint(tint) {
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\)/.exec(tint || '');
  if (!m) return { hex: '#0a0c14', alpha: 0.55 };
  const hex =
    '#' + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('');
  return { hex, alpha: m[4] !== undefined ? +m[4] : 1 };
}

function hexToRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

let syncing = false;

function syncSettingsUI() {
  const t = state.theme;
  if (!t) return;
  syncing = true;
  const tint = parseTint(t.tint);
  s.material.value = t.material || 'acrylic';
  s.colorMode.value = t.colorMode || 'dark';
  s.glassBlur.value = t.glassBlur ?? 40;
  s.glassBlurVal.textContent = (t.glassBlur ?? 40) + 'px';
  const readability = Math.round((t.glassReadability ?? 0.3) * 100);
  s.readability.value = readability;
  s.readabilityVal.textContent = readability + '%';
  s.contrast.value = String(t.minContrast ?? 1);
  if (profiles.length) s.defaultProfile.value = t.defaultProfile || profiles[0].id;
  s.gpu.checked = t.gpuRenderer === true;
  s.restoreSession.checked = t.restoreSession !== false;
  s.statusBar.checked = t.statusBar !== false;
  s.spareShells.value = String(Number.isInteger(t.spareShells) ? Math.max(0, Math.min(3, t.spareShells)) : 2);
  const notify = t.notify || {};
  s.notifyBlocked.checked = notify.agentBlocked !== false;
  s.notifyDone.checked = notify.agentDone !== false;
  const secs = notify.commandSeconds ?? 20;
  s.notifySeconds.value = secs;
  s.notifySecondsVal.textContent = secs ? secs + 's' : 'Off';
  s.autoDetect.checked = t.autoDetectAgents !== false;
  s.copyOnSelect.checked = t.copyOnSelect !== false;
  s.pasteWarn.checked = t.paste?.warnMultiline !== false;
  s.pasteWarnAgent.checked = t.paste?.warnInAgent === true;
  s.ligatures.checked = t.font?.ligatures !== false;
  s.typingGlow.checked = t.typingGlow === true;
  s.startDir.value = t.startDir || '';
  s.editor.value = t.editor || '';
  s.tintColor.value = tint.hex;
  s.tintAlpha.value = Math.round(tint.alpha * 100);
  s.tintAlphaVal.textContent = Math.round(tint.alpha * 100) + '%';
  syncAccent(t);
  const fam = (t.font?.family || '').split(',')[0].replace(/"/g, '').trim();
  if (fam && ![...s.fontFamily.options].some((o) => o.value === fam)) {
    const o = document.createElement('option');
    o.value = fam;
    o.textContent = fam;
    s.fontFamily.prepend(o);
  }
  s.fontFamily.value = fam;
  s.fontSize.value = t.font?.size || 16;
  s.fontSizeVal.textContent = (t.font?.size || 16) + 'px';
  s.fontWeight.value = t.font?.weight ?? 350;
  s.fontWeightVal.textContent = String(t.font?.weight ?? 350);
  s.fg.value = t.terminal?.foreground || '#ffffff';
  s.lineHeight.value = t.font?.lineHeight ?? 1.15;
  s.lineHeightVal.textContent = String(t.font?.lineHeight ?? 1.15);
  s.padding.value = t.padding ?? 14;
  s.paddingVal.textContent = (t.padding ?? 14) + 'px';
  s.radius.value = t.cornerRadius ?? 8;
  s.radiusVal.textContent = (t.cornerRadius ?? 8) + 'px';
  const scrollback = scrollbackFor(t);
  s.scrollback.value = scrollback;
  s.scrollbackVal.textContent = scrollback.toLocaleString() + ' lines';
  s.cursorStyle.value = t.cursor?.style || 'bar';
  s.cursorBlink.checked = t.cursor?.blink !== false;
  s.updateCheck.checked = t.update?.check !== false;
  s.updateDownload.checked = t.update?.download !== false;
  s.updateDownload.disabled = !s.updateCheck.checked;
  const design = DESIGNS.includes(t.design) ? t.design : 'frost';
  for (const tile of designTiles) tile.classList.toggle('active', tile.dataset.design === design);
  syncing = false;
}

// ---------- accent ----------
// One per design. Frost's is theme.accent; each of the others is unset until
// picked here, which is what lets it show its own colour until then. Kept out
// of `s`, so a change elsewhere in the panel never copies the colour on show
// into a design that was only displaying its default.

const FROST_ACCENT = '#80a8ff'; // DEFAULT_THEME.accent in main.js
const accentInput = document.getElementById('s-accent');
const accentReset = document.getElementById('s-accent-reset');

function activeDesign(t) {
  return DESIGNS.includes(t.design) ? t.design : 'frost';
}

function syncAccent(t) {
  const design = activeDesign(t);
  const own = design === 'frost' ? t.accent : t.accents?.[design];
  // with nothing picked, the design's signature, read off the page it styles
  const shown = own || getComputedStyle(document.body).getPropertyValue('--accent').trim();
  accentInput.value = /^#[0-9a-f]{6}$/i.test(shown) ? shown : FROST_ACCENT;
  accentReset.hidden = design === 'frost' ? !own || own.toLowerCase() === FROST_ACCENT : !own;
}

accentInput.addEventListener('input', () => {
  const t = state.theme;
  if (syncing || !t) return;
  const design = activeDesign(t);
  if (design === 'frost') t.accent = accentInput.value;
  else t.accents = { ...(t.accents || {}), [design]: accentInput.value };
  applyTheme(t, undefined);
  saveTheme();
});

accentReset.addEventListener('click', () => {
  const t = state.theme;
  if (!t) return;
  const design = activeDesign(t);
  if (design === 'frost') t.accent = FROST_ACCENT;
  else if (t.accents) delete t.accents[design];
  applyTheme(t, undefined);
  saveTheme();
});

// The design tiles sit outside `s`: a click is the whole change, with no value
// to read back off a control.
const designTiles = [...document.querySelectorAll('.design-tile')];
for (const tile of designTiles) {
  tile.addEventListener('click', () => {
    if (!state.theme || state.theme.design === tile.dataset.design) return;
    state.theme.design = tile.dataset.design;
    applyTheme(state.theme, undefined);
    saveTheme();
  });
}

const saveTheme = debounce(() => {
  if (state.theme) api.themeSave(state.theme);
}, 200);

function onSettingChange() {
  if (syncing || !state.theme) return;
  const t = state.theme;
  const [r, g, b] = hexToRgb(s.tintColor.value);
  const alpha = (+s.tintAlpha.value / 100).toFixed(2);
  t.material = s.material.value;
  t.colorMode = s.colorMode.value;
  t.glassBlur = +s.glassBlur.value;
  t.glassReadability = +s.readability.value / 100;
  t.minContrast = parseFloat(s.contrast.value);
  if (s.defaultProfile.value) t.defaultProfile = s.defaultProfile.value;
  t.gpuRenderer = s.gpu.checked;
  t.restoreSession = s.restoreSession.checked;
  t.statusBar = s.statusBar.checked;
  t.spareShells = +s.spareShells.value;
  t.notify = {
    agentBlocked: s.notifyBlocked.checked,
    agentDone: s.notifyDone.checked,
    commandSeconds: +s.notifySeconds.value
  };
  t.autoDetectAgents = s.autoDetect.checked;
  t.copyOnSelect = s.copyOnSelect.checked;
  t.paste = {
    ...(t.paste || {}),
    warnMultiline: s.pasteWarn.checked,
    warnInAgent: s.pasteWarnAgent.checked
  };
  t.startDir = s.startDir.value.trim();
  t.editor = s.editor.value.trim();
  t.tint = `rgba(${r}, ${g}, ${b}, ${alpha})`;
  t.font = t.font || {};
  if (s.fontFamily.value) t.font.family = `"${s.fontFamily.value}", Consolas, monospace`;
  t.font.size = +s.fontSize.value;
  t.font.ligatures = s.ligatures.checked;
  t.typingGlow = s.typingGlow.checked;
  t.font.weight = +s.fontWeight.value;
  t.font.lineHeight = +s.lineHeight.value;
  t.terminal = t.terminal || {};
  t.terminal.foreground = s.fg.value;
  t.padding = +s.padding.value;
  t.cornerRadius = +s.radius.value;
  t.scrollback = scrollbackFor({ scrollback: +s.scrollback.value });
  t.cursor = t.cursor || {};
  t.cursor.style = s.cursorStyle.value;
  t.cursor.blink = s.cursorBlink.checked;
  // Background downloads are a sub-setting of checking at all: with checks off
  // nothing is ever found to download, so the toggle would claim to do something
  t.update = { check: s.updateCheck.checked, download: s.updateDownload.checked };
  s.updateDownload.disabled = !s.updateCheck.checked;
  applyTheme(t, undefined);
  saveTheme();
  saveSession(); // toggling restore off clears the stored layout
}

for (const input of Object.values(s)) {
  if (input && input.tagName) {
    input.addEventListener('input', onSettingChange);
    input.addEventListener('change', onSettingChange);
  }
}

// ---------- dropdowns ----------
// Chromium on Windows draws a <select>'s list as a native popup that no CSS
// reaches: a flat black box in a frosted drawer. The <select> stays the value
// holder (settings code reads and writes it as before); only its list is
// replaced by a Frost menu, opened by the same clicks and keys.

const selectMenu = document.createElement('div');
selectMenu.className = 'menu select-menu';
document.body.appendChild(selectMenu);
let selectOpenFor = null;

function closeSelectMenu() {
  if (!selectOpenFor) return;
  selectOpenFor = null;
  closeSurface(selectMenu);
}

function pickSelectOption(sel, value) {
  closeSelectMenu();
  sel.focus();
  if (sel.value === value) return;
  sel.value = value;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}

function openSelectMenu(sel) {
  if (selectOpenFor === sel) return closeSelectMenu();
  selectOpenFor = sel;
  selectMenu.replaceChildren(
    ...[...sel.options].map((opt) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'menu-item' + (opt.selected ? ' current' : '');
      item.disabled = opt.disabled;
      item.dataset.value = opt.value;
      const name = document.createElement('span');
      name.textContent = opt.textContent;
      item.appendChild(name);
      item.addEventListener('click', () => pickSelectOption(sel, opt.value));
      return item;
    })
  );
  const r = sel.getBoundingClientRect();
  selectMenu.style.minWidth = Math.round(r.width) + 'px';
  selectMenu.style.left = Math.round(r.left) + 'px';
  selectMenu.classList.remove('closing');
  selectMenu.classList.add('open');
  // Below the field when it fits, above it otherwise; long lists (fonts) scroll
  const below = window.innerHeight - r.bottom - 12;
  const above = r.top - 12;
  const h = selectMenu.scrollHeight;
  const down = h <= below || below >= above;
  selectMenu.style.maxHeight = Math.round(Math.max(down ? below : above, 120)) + 'px';
  const shown = Math.min(h, parseFloat(selectMenu.style.maxHeight));
  selectMenu.style.top = Math.round(down ? r.bottom + 4 : r.top - 4 - shown) + 'px';
  selectMenu.style.left = Math.round(Math.min(r.left, window.innerWidth - selectMenu.offsetWidth - 8)) + 'px';
  const cur = selectMenu.querySelector('.current') || selectMenu.querySelector('.menu-item:not(:disabled)');
  cur?.focus({ preventScroll: true });
  cur?.scrollIntoView({ block: 'nearest' });
}

for (const sel of document.querySelectorAll('#settings select')) {
  // mousedown is what opens the native popup: cancelling it keeps that closed
  sel.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    sel.focus();
    openSelectMenu(sel);
  });
  sel.addEventListener('keydown', (ev) => {
    const opens =
      ev.key === 'Enter' || ev.key === ' ' || ev.key === 'F4' || (ev.altKey && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp'));
    if (!opens) return; // plain arrows still step through the values in place
    ev.preventDefault();
    openSelectMenu(sel);
  });
}

selectMenu.addEventListener('keydown', (ev) => {
  const items = [...selectMenu.querySelectorAll('.menu-item:not(:disabled)')];
  const i = items.indexOf(document.activeElement);
  const move = (j) => {
    ev.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, j))]?.focus();
  };
  if (ev.key === 'ArrowDown') move(i + 1);
  else if (ev.key === 'ArrowUp') move(i - 1);
  else if (ev.key === 'Home') move(0);
  else if (ev.key === 'End') move(items.length - 1);
  else if (ev.key === 'Escape' || ev.key === 'Tab') {
    ev.preventDefault();
    ev.stopPropagation(); // Escape closes the list, not the whole drawer
    const sel = selectOpenFor;
    closeSelectMenu();
    sel?.focus();
  }
});

window.addEventListener('mousedown', (ev) => {
  if (selectOpenFor && !selectMenu.contains(ev.target) && ev.target !== selectOpenFor) closeSelectMenu();
});
// The list is pinned to where the field was: scrolling the drawer or resizing
// would leave it floating over the wrong row
window.addEventListener('scroll', (ev) => {
  if (selectOpenFor && !selectMenu.contains(ev.target)) closeSelectMenu();
}, true);
window.addEventListener('resize', closeSelectMenu);
window.addEventListener('blur', closeSelectMenu);

// ---------- updates ----------
// Main does the checking; this reads its one state object out loud. The action
// button is the same button throughout — Download, then Restart and install —
// because at any moment there is exactly one thing to do next, and a row of
// buttons where three are dead is harder to read than one that changes.

const RELEASES_URL = 'https://github.com/azekyoo/frost/releases';

const upd = {
  current: document.getElementById('s-update-current'),
  latest: document.getElementById('s-update-latest'),
  status: document.getElementById('s-update-status'),
  box: document.querySelector('.update-box'),
  check: document.getElementById('btn-update-check'),
  act: document.getElementById('btn-update-act'),
  releases: document.getElementById('btn-update-releases')
};

let updateState = null;

function renderUpdate(st) {
  if (!st || !upd.current) return;
  // After a failed check the last answer is stale — it read "Latest release
  // 2.7.0" beside an error while 2.8.0 was out — so it shows unknown instead.
  const known = st.latest && st.stage !== 'checking' && st.stage !== 'error';
  upd.current.textContent = st.version || '—';
  upd.latest.textContent = known ? st.latest : st.stage === 'checking' ? 'checking…' : '—';
  upd.box.style.setProperty('--update-progress', (st.stage === 'downloading' ? st.percent : 0) + '%');

  const text = {
    idle: 'Not checked yet this run.',
    checking: 'Asking GitHub for the latest release…',
    current: 'Frost is up to date.',
    available: st.notifyOnly
      ? `Frost ${st.latest} is available — download it from its release page.`
      : st.autoDownload
      ? `Frost ${st.latest} is available.`
      : `Frost ${st.latest} is available — automatic downloads are off.`,
    downloading: `Downloading Frost ${st.latest || ''} — ${st.percent}%`,
    ready: `Frost ${st.latest} is ready. It installs when you quit, or now if you like.`,
    error: st.message || 'The check failed.',
    unsupported: st.message
  }[st.stage];
  upd.status.textContent = text || '';
  upd.status.className = 'update-status ' + st.stage;
  upd.status.title = st.stage === 'error' && st.detail ? st.detail : '';

  upd.check.disabled = st.stage === 'checking' || st.stage === 'downloading' || st.stage === 'unsupported';
  const action =
    st.stage === 'ready'
      ? { label: 'Restart and install', run: () => api.updateInstall() }
      : st.stage === 'available' && st.notifyOnly
        ? // macOS: nothing downloads by itself — this opens the .dmg's page
          { label: `Download ${st.latest}`, run: () => api.openExternal(`${RELEASES_URL}/tag/v${st.latest}`) }
      : st.stage === 'available' && !st.autoDownload
        ? { label: `Download ${st.latest}`, run: () => api.updateDownload() }
        : null;
  upd.act.hidden = !action;
  if (action) {
    upd.act.textContent = action.label;
    upd.act.onclick = action.run;
  }
}

upd.check?.addEventListener('click', async () => {
  renderUpdate({ ...(updateState || {}), stage: 'checking' });
  updateState = await api.updateCheck();
  renderUpdate(updateState);
});
upd.releases?.addEventListener('click', () => api.openExternal(RELEASES_URL));

api.onUpdateState((st) => {
  const before = updateState?.stage;
  updateState = st;
  renderUpdate(st);
  // One line, once per transition, and only for the two that are news. A check
  // that finds nothing is the normal case and says so in the panel, not on screen.
  if (st.stage === 'ready' && before !== 'ready')
    toast(`Frost ${st.latest} downloaded — it installs when you quit.`, { ms: 8000 });
  else if (st.stage === 'available' && before !== 'available' && st.notifyOnly)
    toast(`Frost ${st.latest} is available — click to download it.`, {
      ms: 12000,
      onClick: () => api.openExternal(`${RELEASES_URL}/tag/v${st.latest}`),
      clickTitle: 'Open its release page'
    });
  else if (st.stage === 'available' && before !== 'available' && !st.autoDownload)
    toast(`Frost ${st.latest} is available — download it in settings.`, { ms: 8000 });
});

api.updateGet().then((st) => {
  updateState = st;
  renderUpdate(st);
});

// First launch after an update: the install was silent, so this is the only
// place it gets said. A click opens that release's notes.
api.updateJustUpdated?.().then((j) => {
  if (!j) return;
  toast(`Frost updated to ${j.to} — click for what's new.`, {
    ms: 12000,
    onClick: () => api.openExternal(`${RELEASES_URL}/tag/v${j.to}`),
    clickTitle: 'Open the release notes'
  });
});
