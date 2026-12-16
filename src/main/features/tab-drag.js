const { BrowserWindow, ipcMain } = require('electron');
const path = require('path');

const { focusedWindow, liveWindows, windowOf } = require('./windows/registry');
const { RENDERER_DIR } = require('../env');
const { pendingAdoptions } = require('./pty/registry');
const { late } = require('../late');
const { createWindow } = late(require('./windows/window'), ['createWindow']);

// ---------- the tab that follows the cursor ----------
// A page cannot draw outside its own window, so the tab being dragged cannot be
// a element in the window it came from: the moment it crosses the window edge —
// which is the whole point of dragging one out — it would be clipped away. It is
// therefore a window of its own: frameless, transparent, click-through, above
// everything, and never focused, so it is a picture following the cursor and
// nothing else. Kept between drags because creating one costs a visible frame.
//
// The picture is a capture of the real tab (capturePage on its rectangle), taken
// as the drag starts, so it is the tab exactly as every design draws it rather
// than a look-alike. It is only shown once the tab leaves the strip: along the
// strip the tab itself moves, and a copy on top only hid it.

const GHOST_PAD = 16; // room around the tab for its shadow, in screen pixels

let ghostWin = null;
let ghostReady = false; // its page has loaded and can be talked to
let ghostMode = ''; // the outline it should be showing: reorder | detach | merge
let ghostSize = null; // the size it was shown at, so a move never has to ask for it
let ghostTab = null; // the picture and its trimmings, pushed in once the page is ready
let ghostSeq = 0; // a capture that finishes after the next drag began is dropped

function ghostWindow() {
  if (ghostWin && !ghostWin.isDestroyed()) return ghostWin;
  ghostWin = new BrowserWindow({
    width: 180,
    height: 34,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    // Never takes focus, never appears in the taskbar or in Alt+Tab: it is a
    // cursor decoration, and the window being dragged from must stay active.
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    thickFrame: false,
    alwaysOnTop: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  // 'screen-saver' rather than plain always-on-top: it has to sit above other
  // Frost windows, which are themselves ordinary top-level windows.
  ghostWin.setAlwaysOnTop(true, 'screen-saver');
  // The drop must reach whatever is underneath, so the ghost is transparent to
  // the mouse as well as to the eye.
  ghostWin.setIgnoreMouseEvents(true);
  // What it shows is pushed into the page after it loads, and pushed from here
  // as well: anything that changed while the page was still loading would
  // otherwise be lost, and asking during the load is what piles up
  // did-stop-loading listeners — executeJavaScript parks each call behind one.
  ghostWin.webContents.on('did-finish-load', () => {
    ghostReady = true;
    paintGhostTab();
    paintGhostMode();
  });
  ghostWin.on('closed', () => {
    ghostWin = null;
    ghostReady = false;
    ghostMode = '';
    ghostSize = null;
  });
  // The page never changes — only what is pushed into it — so it loads once.
  ghostWin.loadFile(path.join(RENDERER_DIR, 'dragghost.html')).catch(() => {});
  return ghostWin;
}

function ghostRun(code) {
  if (!ghostReady || !ghostWin || ghostWin.isDestroyed()) return;
  ghostWin.webContents.executeJavaScript(code).catch(() => {}); // the window can go mid-call
}

function paintGhostMode() {
  if (ghostMode) ghostRun(`document.body.dataset.mode=${JSON.stringify(ghostMode)}`);
}

function paintGhostTab() {
  if (ghostTab) ghostRun(`showTab(${JSON.stringify(ghostTab)})`);
}

// The renderer reports positions in its own CSS pixels, as it does for a drop
// target: the conversion needs the window's zoom factor and content origin, and
// main is what has both.
function toScreen(from, x, y) {
  const zoom = from.webContents.getZoomFactor() || 1;
  const origin = from.getContentBounds();
  return { x: Math.round(origin.x + x * zoom), y: Math.round(origin.y + y * zoom), zoom };
}

function placeGhost(pt) {
  ghostWin.setBounds({ x: pt.x - GHOST_PAD, y: pt.y - GHOST_PAD, ...ghostSize });
}

// The tab has left the strip: capture it and show the picture under the cursor.
// Answered once it is up, so the renderer dims the tab it left behind only after
// the capture — earlier, and the capture would be of the dimmed tab.
ipcMain.handle('ghost:show', async (event, { rect, x, y, mode, radius, accent, bg }) => {
  const from = windowOf(event);
  if (!from || !rect) return false;
  const seq = ++ghostSeq;
  const win = ghostWindow();
  const zoom = from.webContents.getZoomFactor() || 1;
  const w = Math.max(1, Math.round((rect.width || 160) * zoom));
  const h = Math.max(1, Math.round((rect.height || 34) * zoom));
  const image = await from.webContents
    .capturePage({ x: Math.round(rect.x * zoom), y: Math.round(rect.y * zoom), width: w, height: h })
    .catch(() => null);
  // the drag ended, or another began, while the capture was being taken
  if (seq !== ghostSeq || win.isDestroyed() || from.isDestroyed() || !image || image.isEmpty()) return false;
  ghostTab = {
    src: image.toDataURL(),
    width: w,
    height: h,
    pad: GHOST_PAD,
    radius: Math.round((radius || 0) * zoom),
    accent: accent || '',
    bg: bg || ''
  };
  ghostSize = { width: w + GHOST_PAD * 2, height: h + GHOST_PAD * 2 };
  ghostMode = mode || 'detach';
  paintGhostTab();
  paintGhostMode();
  placeGhost(toScreen(from, x, y));
  if (!win.isVisible()) win.showInactive(); // showInactive: the drag keeps its window
  return true;
});

ipcMain.on('ghost:move', (event, { x, y, mode }) => {
  const from = windowOf(event);
  if (!from || !ghostWin || ghostWin.isDestroyed() || !ghostWin.isVisible() || !ghostSize) return;
  // The size it was shown at is set again on every move, rather than moving it
  // and leaving the size alone. setPosition is not position-only: it is a
  // setBounds carrying the size it reads back off the window, and a rectangle
  // read back and re-applied is resolved against a different display's scale
  // than the one it came from (the same trap as the note in createWindow), so
  // on a mixed-DPI desktop every mouse move multiplied the ghost by that ratio
  // and it grew across the screen for as long as the drag lasted. Passing the
  // size we already know never reads anything back, so there is nothing to
  // multiply.
  placeGhost(toScreen(from, x, y));
  // Moving is every mouse move; repainting is only when what the drop would do
  // actually changes, which is a handful of times per drag at most.
  if (mode && mode !== ghostMode) {
    ghostMode = mode;
    paintGhostMode();
  }
});

ipcMain.on('ghost:hide', () => {
  ghostSeq++; // a capture still being taken must not show up after this
  if (ghostWin && !ghostWin.isDestroyed() && ghostWin.isVisible()) ghostWin.hide();
  // emptied too, so the next drag's first frame is not this tab's picture
  ghostTab = null;
  ghostRun('showTab(null)');
});

// Which window a tab would land in if it were dropped now. Only main can answer
// it: a window knows nothing about the others, and the one being dropped onto is
// a different renderer that never sees the drag — the pointer stays captured by
// the window the gesture started in for as long as the button is held.
//
// The point arrives in the dragging window's own CSS pixels and is converted
// here rather than in the renderer, because the conversion needs that window's
// zoom factor and content origin, both of which main owns. Synthetic mouse
// events (the tab test) therefore land where the arithmetic says, not where the
// operating system's cursor happens to be.
ipcMain.handle('tab:dropTarget', (event, { x, y }) => {
  const from = windowOf(event);
  if (!from || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const zoom = from.webContents.getZoomFactor() || 1;
  const origin = from.getContentBounds();
  const pt = { x: Math.round(origin.x + x * zoom), y: Math.round(origin.y + y * zoom) };
  const inside = (w) => {
    const b = w.getBounds();
    return pt.x >= b.x && pt.x < b.x + b.width && pt.y >= b.y && pt.y < b.y + b.height;
  };
  // Over the window being dragged from, it is not a hand-off however far the
  // pointer is from the strip: that gesture already means "open it on its own".
  // Checked first, so a window sitting on top of another behaves as it looks.
  if (inside(from)) return null;
  // No z-order to consult, so the focused window is preferred and the rest are
  // taken in creation order — which is what overlapping windows usually mean.
  const focused = focusedWindow();
  const candidates = [focused, ...liveWindows()].filter(
    (w, i, all) => w && w !== from && !w.isMinimized() && all.indexOf(w) === i
  );
  const hit = candidates.find(inside);
  return hit ? { frostId: hit.frostId, title: hit.getTitle() } : null;
});

ipcMain.on('tab:moveTo', (_e, { frostId, payload }) => {
  if (!payload) return;
  const target = liveWindows().find((w) => w.frostId === frostId);
  // The window went away between the drop and this message — rare, but the
  // shells are already ownerless and must not be left that way, so they get a
  // window of their own rather than being lost.
  if (!target) {
    const w = createWindow();
    pendingAdoptions.set(w.frostId, payload);
    return;
  }
  target.webContents.send('tab:adopt', payload);
  if (target.isMinimized()) target.restore();
  target.focus();
});

ipcMain.handle('tab:pending', (event) => {
  const w = windowOf(event);
  if (!w) return null;
  const payload = pendingAdoptions.get(w.frostId) || null;
  pendingAdoptions.delete(w.frostId); // adopted once, not again on a reload
  return payload;
});

// A window closing while one of its tabs was mid-drag would leave the copy
// hanging over the desktop with nothing driving it.
function ghostOnWindowClosed() {
  if (ghostWin && !ghostWin.isDestroyed()) {
    if (liveWindows().length) ghostWin.hide();
    // Otherwise it would be the one window still open, and window-all-closed
    // — which is what quits Frost — would never fire.
    else ghostWin.destroy();
  }
}

function destroyGhost() {
  if (ghostWin && !ghostWin.isDestroyed()) ghostWin.destroy();
}

Object.assign(module.exports, {
  ghostOnWindowClosed,
  destroyGhost,
  ghostWindow,
  paintGhostMode,
  toScreen
});
