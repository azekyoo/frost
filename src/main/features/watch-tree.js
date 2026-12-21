const fs = require('fs');
const path = require('path');

// One recursive watch for a whole folder. chokidar watches every file and
// folder on its own, opening them one at a time on the main thread: a repo of
// a few thousand files held Frost up for seconds (stalls.log, 3-5 s frozen in
// FSWatcher). Node's own recursive watch is a single handle the OS keeps
// (ReadDirectoryChangesW on Windows, FSEvents on macOS), ready at once
// whatever the size of the tree. `ignored` gets the full path of what changed;
// a change with no name (the OS dropped it) counts as a change.
function watchTree(root, ignored, onChange) {
  let watcher;
  try {
    watcher = fs.watch(root, { recursive: true }, (_type, name) => {
      if (name && ignored(path.join(root, String(name)))) return;
      onChange();
    });
  } catch {
    return { close() {} }; // folder gone or unreadable: nothing to watch
  }
  // the folder deleted or renamed under it: stop rather than throw
  watcher.on('error', () => watcher.close());
  return watcher;
}

Object.assign(module.exports, { watchTree });
