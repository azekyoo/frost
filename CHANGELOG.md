# Changelog

Notable changes per release. Dates are release dates; versions follow
[semver](https://semver.org), where 0.x minor bumps are free to change defaults.

## 3.3.1 — 2026-12-21

### Fixed

- **Opening an agent's diff panel on a big repo no longer freezes Frost.**
  Watching the repo for changes used to set up a watch on every file, one at a
  time, which held the whole app up for 3 to 5 seconds. It is now a single
  watch on the folder, ready at once.
- **Pasting a screenshot no longer freezes Frost.** Turning a large screenshot
  into a PNG took up to a second during which nothing else moved; it now
  happens in the background. The path still takes a moment to appear, but the
  panes keep running meanwhile.
- **New tabs no longer stall when PowerShell has moved.** After a Store update
  moves PowerShell, Frost looked for it again before every new tab and spare
  shell (up to 2 seconds right after the PC woke up). It now looks once.
- **No more small hitches from spare shells every ten minutes.** The spare
  shells kept ready for new tabs were thrown away and restarted every ten
  minutes, which now and then held Frost up for half a second and gained
  nothing. A spare is now replaced only when your PowerShell profile
  (`$PROFILE`) changes, so an edit there still reaches the next new tab.

## 3.3.0 — 2026-12-17

### Added

- **Claude Code's `/btw` panel is glass.** Claude Code paints side panels, such
  as the new `/btw` one, in a fixed dark grey, which Frost drew as a solid slab
  over the glass. Those greys are now a sheet of each design's own glass:
  smoked on Frost, Liquid Glass, Aurora Night, Graphite Studio and Candy Swirl,
  solid greys on Classic Terminal. Any other program's dark grey panels get the
  same treatment. Light mode is unchanged, and `"glassPanels": false` in
  theme.json turns it off.

### Changed

- **Dragging a tab out shows the real tab.** Off the tab strip, the picture
  that follows the cursor is a capture of the tab itself, so it matches every
  design. Reordering along the strip moves the tab with no copy on top.

### Fixed

- **The close button on Claude Code's `/btw` panel shows its `✕` on hover**
  instead of a blank light square.

## 3.2.0 — 2026-12-11

### Added

- **Status bar.** A strip along the foot of every window, in every design: the
  branch of the pane you're in (the picked agent's, in the agent tab) with `↑`
  commits not pushed, `↓` commits to pull and `●` files changed; how long the
  last command took, with a green or red dot for how it ended; CPU, memory and
  disk use, with sizes on hover; and the clock. Turn it off in Settings, or with
  `"statusBar": false` in theme.json.

### Fixed

- **Fewer short freezes while an agent's diff is open.** Finding where a
  resumed session, or another repo an agent edited, started from ran two gits
  that held up every terminal until they were done. They now run in the
  background, and that repo joins the diff once git has answered.

### Changed

- **`stalls.log` names freezes at startup too.** Frost's sampler now runs from
  the moment Frost starts, so a freeze while it loads, often the first one of
  the day, gets a "frozen stack" line. When a frozen stack can't be written,
  the log now says why instead of leaving it out.

## 3.1.0 — 2026-12-09

### Added

- **Pictures open in Peek.** `Ctrl+click` an image path, or a picture in
  Peek's tree, and it opens in Frost instead of the Windows viewer. The wheel
  or a pinch zooms at the cursor, dragging or a two-finger swipe pans, a
  double-click switches between fitted and actual size, and `Ctrl+=` /
  `Ctrl+-` / `Ctrl+0` zoom only the picture. `Ctrl+Shift+click` still opens
  the default app; pictures over 20 MB and HEIC photos go there too.

### Fixed

- **Hovering image paths no longer piles up memory.** Each hover put a new
  copy of the picture in the window's memory, freed only much later: a few
  dozen hovers over a screenshot's path held around 300 MB. The picture is
  now loaded from the file and shared between hovers.

### Changed

- **`stalls.log` names what froze Frost.** Freezes of the main process used to
  read "unlabelled". Frost now samples what its main process runs the whole
  time (about half a percent of one core), and after a freeze of 2 seconds or
  more writes a "frozen stack" line with the functions that held it, its own
  code or not.

## 3.0.3 — 2026-12-07

### Fixed

- **Hidden agent sessions keep their width.** Changing the theme or zoom
  resized sessions you weren't looking at to a few columns, so Claude Code
  drew them squeezed until you switched to them.
- **Browse… stays in sight in the New session picker.** It sits below the
  folder list instead of at its end, so a long history no longer hides it,
  and it has a folder icon and the accent colour so it no longer looks like
  one of the folders.
- **The New session button keeps its shape at bigger zoom.** In Liquid
  Glass, Aurora Night and Graphite Studio a long list squeezed it down to a
  thin strip.

### Changed

- **`stalls.log` says what a hung window was doing.** One hang is one entry
  with its real length, each process's CPU and memory, the window's script
  stack and the last ten minutes of CPU and memory.

## 3.0.2 — 2026-11-27

### Fixed

- **Folding a big diff no longer stalls the window.** Fold all used to lay
  the whole panel out again for every file, and folding one file re-laid out
  every file below it on each frame of the animation.

### Changed

- **`stalls.log` names more of what slows Frost down.** A sleeping machine is
  logged as suspended instead of as a freeze lasting the whole sleep. A slow
  window frame says how its time split between tasks, frame callbacks and
  style/layout/paint, with the design, display scale and window size. A
  crashed GPU or window process, and a window that stops answering, are
  logged too. A slow timer is logged once under its own name instead of
  twice, and node-pty's delayed shell start on Windows is named.

## 3.0.1 — 2026-11-25

### Fixed

- **A Ctrl+click on a link in Claude Code opens one tab, not two.** Frost
  opened the link and also passed the click on to Claude Code, which opened
  it again.
- **Command blocks work in Git Bash.** Its two-line prompt was read as a
  running command, so **Run** stayed greyed out, **Command** copied nothing,
  and the outline started on the empty line above the prompt. Moving from one
  block to the next no longer makes you wait for the outline again. (WSL
  still has no command blocks, like cmd.)
- **`stalls.log` says more about short freezes.** A freeze outside any named
  call now says what ran just before it, long memory clean-ups are logged,
  and a slow frame in the window is logged with what the window held at the
  time. This helps track down Frost turning sluggish.

## 3.0.0 — 2026-11-24

### Added

- **Frost runs on macOS.** An Apple Silicon `.dmg` comes with every release
  from now on. zsh, bash, fish and pwsh are detected, with the same prompt
  marks, command blocks and tab titles as on Windows. Glass blurs each screen's
  own desktop picture. Frost's keys sit on Cmd the way Terminal and iTerm place
  them, so Ctrl and Option still reach the shell. Agent mode, Peek and the
  designs all work there.
- **Open folders in Frost from Finder and the Dock** on a Mac: drop a folder on
  the Dock icon or use Open With. **Frost → Install 'frost' Command…** puts
  `frost` on your PATH, with `--run` and `--profile` as on Windows.
- **The Mac build isn't notarised yet.** Open it once through System Settings →
  Privacy & Security → Open Anyway. It tells you when an update is out and
  links to the download, but doesn't install updates itself yet.

### Changed

- **Under the hood, Frost was rebuilt in layers** so it can run on more than
  one OS: features, pure logic and everything OS-specific now live apart. On
  Windows nothing should look or behave differently.

### Fixed

- **Links Claude Code prints open on Ctrl+click.** They used to raise a
  "this link could be dangerous" dialog, then go nowhere even after you
  clicked OK.

## 2.11.0 — 2026-11-19

### Added

- **Two new designs: Classic Terminal and Candy Swirl.** Classic Terminal is
  black with mono chrome and ANSI-coloured accents. Candy Swirl puts a slowly
  moving liquid gradient behind the whole window, with every block a sheet of
  tinted glass over it. Both are in Settings next to the other four.
- **`--run` and `--profile` on the command line.** `frost <dir> --run "<cmd>"`
  opens a tab in that folder and types the command once the shell is ready,
  for example a session manager reopening `claude --resume <id>`.
  `--profile <id>` picks the shell (`pwsh`, `cmd`, `git-bash`, `wsl-ubuntu`
  and so on). With Frost already running, you get a new tab. Thanks to the
  issue #15 reporter for the idea.

### Changed

- **Typing stays quick with the GPU renderer on, however many shells are
  open.** Only panes on screen, plus the two you hid last, hold a GPU
  context, instead of one per shell. Panes you switch back to are drawn before
  they show, with no blink.
- **Fewer short freezes.** Listing session folders and fonts and snapshotting
  an agent's repo no longer hold up the window.

### Fixed

- **An update cut short by signing out or sleep now finishes.** If Windows
  stopped the installer partway, Frost could fail to start until reinstalled.
  The update now completes at your next sign-in. This protects updates from
  2.11.0 onwards.
- **The sessions list no longer calls a session open elsewhere after a
  reboot** just because Windows gave its old process id to another program.
- **WSL profiles open in the folder you asked for** instead of always at `~`.
- **Launching `frost` again while it runs no longer breaks a Git Bash tab**
  in the running window.
- **The loading light leaves a pane whose shell starts while its tab is in
  the background.** It used to keep running.
- **`stalls.log` names more of what held a freeze up**: timers, shell output,
  and window, power and updater events.

## 2.10.0 — 2026-11-17

### Added

- **New panes open at their prompt.** Frost keeps two shells of your default
  profile started in the background, so a new tab, split or agent session no
  longer waits seconds for a heavy PowerShell profile to load. **Preloaded
  shells** in settings sets how many (Off, 1, 2 or 3, about 70 MB each).
- **A light runs around a pane's border while it starts.** A pane still
  waiting on its shell, or on claude in an agent session, no longer looks
  like Frost hanging. Starts under 150 ms show nothing.

### Fixed

- **Freezes are easier to track down.** When Frost's window stops
  responding, `stalls.log` now names the exact step that held it up, such as
  `status tick > titles > scan transcripts`, instead of only the outer task.

## 2.9.1 — 2026-11-16

### Fixed

- **Frost no longer freezes and gets closed by Windows while you hover
  terminal text.** A word starting with `//` or `\\`, like a code comment or
  the end of a URL, was looked up as a network share. Windows could spend
  seconds searching the network for it, long enough to close Frost as not
  responding. Such words are no longer looked up, and link checks no longer
  hold up the window while a slow drive answers.

## 2.9.0 — 2026-11-13

### Added

- **Explorer from Peek.** A new button left of **Open in editor** shows the
  open file in File Explorer, selected. With no file open, both buttons work on
  the folder Peek is showing: **Open in Explorer** and **Open folder in
  editor**, which opens it as a workspace.
- **Explorer from the diff.** A folder button beside **Files** in agent mode
  opens the session's repo in File Explorer, or the repo whose tab is picked
  above the diff.

### Changed

- **Settings dropdowns look like Frost.** They open a Frost menu instead of
  Windows' black popup, and the comment box, dropdown lists and Markdown code
  blocks in Peek get Frost's own scrollbars. The diff comment box grows with
  what you type and no longer underlines words as misspelt.

### Fixed

- **A failed update check says what happened.** When GitHub is down or limits
  requests, Settings says so in a short sentence instead of a raw error.

## 2.8.0 — 2026-11-09

### Added

- **Frost moves.** Tabs grow in, fold away and slide into place when dragged.
  Panes open and close with a reveal instead of a jump. Agent and session rows
  drift in and slide to close gaps, switching agents fades the session in, diff
  files fold under their headers, and Peek's folders push the rows below them
  open. Menus, the palette, Peek and dialogs leave the way they came in. With
  Windows' reduced-motion setting on, everything changes instantly as before.
- **A notification when an update is ready.** If Frost is in the background
  when a new version finishes downloading, Windows tells you, and clicking it
  brings Frost forward. Inside Frost the toast still says it.
- **"Frost updated" on the first launch of a new version.** The install is
  silent, so the next launch says which version you are now on, and a click on
  that toast opens its release notes. It starts with the update after this one,
  since Frost only now begins remembering which version last ran.

### Changed

- **The Shell button in agent mode toggles.** A second press puts the session's
  shell away below the diff, still running; it slides back up as it was the
  next time. The × on the dock is what ends the shell.

## 2.7.0 — 2026-11-05

### Added

- **Drag an agent up or down the list.** Press on a running agent in agent
  mode and drag it to put the list in the order you want. Dropping it anywhere
  only moves it, never ends it, and Esc puts it back where it was.
- **Delete a past session.** Right-click a session under Sessions and choose
  **Delete session…**. After you confirm, its transcript goes to the Recycle
  Bin and the row leaves the list. A session still open somewhere can't be
  deleted until it is ended.
- **Each monitor gets its own wallpaper behind glass.** With a different
  picture on each screen, or one spanned across them, the glass blurs the
  wallpaper actually behind it, even with the window across two monitors.
- **Glass follows a wallpaper change.** Change the wallpaper while Frost is
  open and the glass picks the new one up within a second, no restart.

### Changed

- **Tooltips stay away while a mouse button is held**, so they don't cover what
  you are dragging or selecting.
- **Frost notes what it was doing when it freezes.** A slow or stuck moment in
  the main process is written to `stalls.log` in Frost's data folder, so a hang
  can be traced to its cause.

## 2.6.0 — 2026-10-20

### Added

- **Four designs.** Pick one from the tiles at the top of Settings and it
  applies at once, no restart. Each restyles everything around the terminal:
  tabs, panes, agent mode, the diff, settings, the palette, Peek, menus and
  notifications.
  - **Frost**, the default, as it was.
  - **Liquid Glass**: bright frosted glass with thick shiny rims, tabs in a
    floating capsule, round controls.
  - **Aurora Night**: deep navy glass with teal and violet light behind the
    chrome, gradient edges, a glowing underline on the active tab.
  - **Graphite Studio**: smoked graphite with a signal-orange accent, folder
    tabs numbered and joined to the terminal, keycap buttons, glowing status
    lights.

  Your tint, blur, font and terminal colours carry over to every design.
- **Each design keeps its own accent.** The Accent picker changes the one in
  use, starting from that design's own colour, and **Reset** puts it back. A
  picked accent recolours the whole design: Aurora's two-colour light is worked
  out from it, and Graphite's keys switch to white lettering on a dark accent.

### Fixed

- **The diff panel shows diffs again.** In 2.5.0 an agent working in a git
  repository left the panel on "No agent selected", in Session and Uncommitted
  alike. The same fault hid the other repositories an agent edits, and the
  files its session had touched.

## 2.5.0 — 2026-10-15

### Added

- **Hover an image path to see it.** Rest the mouse on `shot.png` anywhere in a
  pane, an agent's reply included, and the picture appears in a small card
  beside it with its name, dimensions and size. Animated GIF and WebP play;
  files over 20 MB show their size only. Ctrl+click still opens the image in
  its Windows app.
- **Ctrl+click a folder to browse it in Peek.** `assets` in an `ls`, or
  `src/renderer` in a message, opens Peek on its repo with that folder unfolded
  and picked out; Ctrl+Shift+click opens it in Explorer. Files without an
  extension (`LICENSE`, `Makefile`) are clickable now too.
- **Peek remembers where each tab was.** Every tab, and every session in the
  agent tab, keeps its own browsed folder and the file it had open there, so
  reopening Peek goes back to them. When Peek is somewhere else, **↩** beside
  **Folder…** returns to the tab's own folder.
- **Command blocks inside ssh.** Commands run on the far side of ssh, or in any
  shell Frost's hooks aren't in, are found by their prompts and get a block
  each. Their exit code isn't known, and **Run** only types while the remote
  side sits at an empty prompt.

### Changed

- **More paths are clickable:**
  - paths with spaces in them (`C:\Program Files\…`, `Frost (source)`)
  - a path wrapped onto the next row, by the terminal or by Claude
  - a colon glued after a path (`panes.js:`)
  - a bare file name that isn't in the shell's folder, when exactly one file in
    the repo has that name (an agent saying "I created logo.png")
  - a name `ls` cut short to fit its column (`CHANGEL…`): the one file it
    starts, or, when several do (`packag…`), Peek's file search for them
- **Claude in a Frost pane is told how to print paths** — backticked, absolute,
  nothing glued after — so the paths in its replies stay clickable.
- Peek's buttons are glass keys with icons, like the diff panel's.
- While the mouse is on a path, the command block around it waits, so the image
  card and the block's bar don't fight for the same spot.

### Fixed

- After `cls`, `clear` or Ctrl+L, a new command's output was split into
  commands that never ran, and **Run** on one of them typed a line of output.
- In a column listing filled to the window's edge (`ls` in a narrow pane), the
  names on the next row weren't clickable.
- Picking a file in Peek's tree no longer forgets which folder Peek was opened
  for.

## 2.4.0 — 2026-10-14

### Added

- **Command blocks: act on any command in the scrollback.** Rest the mouse on
  a command you ran and it's outlined with everything it printed, a stripe down
  its edge green or red for how it ended, and a small bar at its top right:
  - **✓** or **✕** and the exit code.
  - **Command** copies what you typed, without the prompt; **Output** copies
    only what it printed.
  - **Run** runs it again. It's greyed out while something is still running in
    that shell, even a command that prints nothing, so it never types into a
    program. After a prompt Frost can't read (oh-my-posh, starship) it types the
    command without pressing Enter, for you to check first.
  - **Send** hands the command and its output to the agent working in that
    folder, when there is one.

  Scrolled halfway through a long output, the bar stays at the top of what you
  can see of it. Works in every shell with Frost's prompt hooks; on by default,
  **Toggle command blocks** in the palette turns it off.

### Changed

- **Peek remembers the file you were reading.** Closing Peek and opening it
  again on the same repo shows that file again instead of an empty view.
  Opening it from a path in the terminal or a line in the diff still goes
  straight to what you clicked.

## 2.3.0 — 2026-10-14

### Added

- **Peek: look at a file without leaving Frost.** Ctrl+click a path in a pane,
  or a line number in the diff panel, and the file opens over your terminal at
  that line instead of in your editor. Read-only on purpose: Ctrl+Shift+click
  or **Open in editor** still go to the editor.
  - The code is highlighted in your terminal's own colours, with what's
    uncommitted marked the way an editor's gutter marks it: added and changed
    lines green, a red notch where lines were taken out. A minimap of the whole
    file runs down the right, changes included; click or drag it to move.
  - The repo sits beside it: every file git would show you, with `M`, `U`, `A`
    and `D` on what changed and a dot on folded folders with changes inside.
    The open file's path runs along the top, and **Folder…** browses any other
    folder. Outside a repo, folders are listed as you open them, so a home
    folder opens as fast as a project.
  - Ctrl+P finds a file or folder by name; Ctrl+F finds in the file, with the
    same match case, whole word and regex options as the terminal's search.
  - Markdown opens rendered, with **Source** a click away. What a README
    contains is cleaned before it is drawn, since this window can type into
    your terminals.
  - When an agent writes to the file you're looking at, Peek redraws it in
    place without moving you.
  - Esc closes one thing at a time: the find bar, then the file search, then
    Peek.
- **Files**, beside Shell in the diff panel, opens Peek on the session's repo.
  Ctrl+Shift+E does the same from anywhere — the current pane's folder, or the
  agent's repo in the agent tab — and closes it again.

### Changed

- **Videos, images, PDFs, Office files and archives open in their own app.**
  Ctrl+click on one used to open it in your code editor; it now goes to
  whatever Windows has set for that kind of file.
- **Right-click an agent → Copy session ID** copies just the ID, in place of
  the whole resume command.

### Fixed

- **Typing effects keep up with a program that is slow to echo.** Deep into a
  long Claude session the screen can take most of a second to show a key, and
  effects used to give up waiting for it. Each key is now waited for from the
  moment its row last changed, up to two seconds, a paste's effect is no longer
  crowded out by a spinner drawing elsewhere, and Backspaces pressed in a row
  each get theirs.
- **Esc closes Settings.** It's taken before the terminal behind the panel can
  see it, so a Claude session in that pane isn't interrupted by it.

## 2.2.1 — 2026-10-08

### Changed

- **A deleted character dissolves instead of shattering.** It's drawn again
  in red over where it was, then blurs, swells a little and fades, in one
  smooth piece, the same way a typed one freezes and thaws. Ctrl+Backspace and
  Ctrl+W still take the whole word at once.

### Fixed

- **Typing effects no longer stall partway through a line.** Claude's prompt
  box wraps before the edge of the window, and every key after the wrap was
  looked for in the wrong place until a Backspace reset it. A key that turns
  up somewhere else is now found behind the cursor, and the rest follow it.
- **A word deleted across a wrap gets its effect.** Ctrl+Backspace on a word
  long enough to run onto the next row used to show nothing; each row's part
  now dissolves.
- **Copying in Claude's fullscreen mode gets the green scan.** Claude does its
  own selecting and hands the terminal the text (OSC 52), so there was no
  selection to scan. The copied text is now found on screen, the place the
  mouse dragged over when it appears more than once, and it goes on the
  clipboard too, as in Windows Terminal.
- **Glass stays glass when you zoom.** The wallpaper blur, the grain and the
  frost behind menus grew with Ctrl+= and shrank with Ctrl+−, so a zoomed
  window looked like a zoomed picture. They now stay the same on screen at any
  zoom, in every open window, not only the one zoomed from.
- **A tab dragged off any side of the window opens in a window of its own.**
  Only dragging it down did; off the left, the right or the top, it went back
  where it was.

## 2.2.0 — 2026-10-07

### Added

- **Typing effects, made of ice.** Off by default; turn them on in Settings
  (**Typing effects**) or with **Toggle typing effects** in the command palette.
  - A character you type **freezes**: it lights up ice white in a soft haze that
    spreads off it, then thaws back into its own colour.
  - A character you delete **shatters** into red shards that fly apart and
    fade. Ctrl+Backspace and Ctrl+W break the whole word as one block.
  - A paste, a suggestion taken with →, a Tab completion and a command brought
    back with ↑ freeze along their length, one character after another.
  - A copy — Ctrl+C, Ctrl+Shift+C, right-click, copy last output — sends a
    green beam across the selection. Selecting alone doesn't, even with
    copy-on-select.

  Every effect is placed by reading the screen, not by guessing, so a program
  that draws its own cursor or a password prompt that doesn't echo gets no
  effect in the wrong place. `--type-glow-ms` in `theme.css` retimes them, and
  with Windows set to reduce animations they don't play.

### Fixed

- **Send failure always means the last command.** An empty Enter redrew the
  prompt with the last result still in place, so every empty line counted as a
  command of its own: the button stayed red while Send found nothing to send.
  Empty prompts no longer count, a command that printed nothing can still be
  sent, and Send, its shortcut and copy output always take the last command
  instead of the one scrolled to.

## 2.1.0 — 2026-10-01

### Added

- **Comment on the diff, then send it all to the agent.** Hover a line in the
  diff and click **+** to leave a note on it (Ctrl+Enter saves, Esc cancels).
  **Send** pastes every note into the agent's prompt as one message — file,
  line, the code quoted, your comment — without submitting it, so you can read
  it over and press Enter yourself. Notes are kept per agent and survive the
  diff redrawing.
- **Send a command's output to the agent.** The dock's **Send output** button,
  or `Ctrl+Shift+S`, pastes the last command into the agent's prompt — what was
  typed, how it ended, what it printed — without submitting it. When a command
  fails the button turns red and reads **Send failure**; with text selected it
  reads **Send selection** and sends just that. It works inside ssh too, and
  from a shell in a normal tab it goes to the agent working in that folder.
  Long output keeps its first 40 and last 300 lines. What the command printed
  is sent as it is, so mind secrets in it.

### Changed

- **A new app icon,** cut from the same frosted ice as the 2.0 interface, with
  its own drawing at 16 and 32 px so it still reads in the taskbar.
- **The fold button says what it will do.** With every file folded it reads
  **Unfold**; as soon as one is open again — by hand, or a new edit arriving —
  it reads **Fold**.

### Fixed

- **Typing while a session starts no longer breaks it.** New session and resume
  type `claude --resume …` into a fresh shell, and anything typed before the
  shell was up landed on the same line, so claude never started. Keys typed in
  that moment are now held and handed to claude's prompt once it is ready —
  the question you started typing is still there.
- **A Ctrl+clicked link opens once under Claude Code,** not twice.

## 2.0.0 — 2026-09-30

A new look. The glass, acrylic and mica materials are what they were; what sits
on them has been redrawn. Every feature and setting from 1.x is still there.

### Changed

- **One frosted material for everything that floats.** Menus, tooltips, the
  command palette, the settings drawer, toasts, dialogs and the search bar are
  the same sheet of glass: blurred, lit along the top edge, softly shadowed,
  with a fine grain. They open with a short settle instead of blinking in, or
  simply appear when Windows is set to reduce animations.
- **The window catches the light.** A thin highlight runs along the top edge
  of the glass window, brighter while it has focus.
- **A cleaner titlebar.** Drawn icons replace the text symbols, `+` and the
  shell picker are one control, and the active tab is raised with a glowing
  accent under it.
- **Panes read as sheets.** In a split, every pane has a faint edge and the
  focused one is lit; a lone pane no longer wears a ring. Dividers show a grip
  when you reach for them.
- **Settings are grouped into cards**, with switches instead of tick boxes and
  each slider's value beside its label.
- **The palette** blurs the terminal behind it, and shortcuts are drawn as
  keys.
- **Agent mode** gets the same treatment: raised side panels, the selected
  agent marked down its side, status dots with a halo, a segmented
  Session / Uncommitted switch, and changed lines edged in their colour.

### Added

- **Shell opens under the diff.** In agent mode, **Shell** now docks a
  terminal below the diff, in the selected session's folder, instead of
  opening a new tab. Each session keeps its own: switch sessions and the dock
  follows, and a shell you left comes back as it was — still running, at the
  height you dragged it to. Ending a session closes its shell; typing `exit`
  closes just the shell. It moves with the agent tab between windows.

### Fixed

- **Switching agents no longer flashes the previous agent's diff.** The panel
  stays blank for the moment until the new one arrives.
- **The command palette's selection follows the mouse.**

### Docs

- The README is now a short tour; the full text lives in
  [docs/GUIDE.md](docs/GUIDE.md). Screenshots are retaken in the new design,
  and the 1.x ones are kept in `assets/design-v1`.

## 1.0.4 — 2026-09-29

### Added

- **The agent tab moves between windows like any other tab.** Drag it off the
  strip or onto another Frost window, or use Move to a new window. Its
  terminals are handed over rather than restarted, and the agents come along
  with their status, unread mark, the selected one, the diff mode and the
  repo picked above the diff.

### Fixed

- **Two agents in the same repo no longer see each other's work in Session.**
  While another agent is working in the repo, each one's Session keeps to the
  files it touched itself — by edit or named in a shell command. Alone in a
  repo it shows everything since it started, as before. Uncommitted still
  shows the whole working tree.
- **A resumed session no longer claims other sessions' new files.** 1.0.3
  counted every untracked file modified since the session first began as its
  own, so in a busy repo files another session made showed up in it. Before
  the resume only the files it named count now.

## 1.0.3 — 2026-09-29

### Added

- **The diff panel shows files an agent creates before they are committed.**
  A new file was listed by name only, and a new folder as a single line. Each
  file the session made — anywhere inside a new folder too, or written into a
  folder that was already untracked — is now drawn as an added file with its
  contents, foldable like any other. Untracked files that were there before
  the session stay out of Session and folded under Uncommitted.
- **Right-click an agent** to mark a finished one unread again, copy its
  resume command or folder path, open the folder in Explorer, or end the
  session. Ending quits claude the way Ctrl+C does and closes its pane; the
  session stays in the list to resume.

### Fixed

- **A resumed session's diff shows what it did before the resume.** Session
  used to start from the moment the pane resumed, so the work that brought
  you back was missing. Files it edited earlier — by tool or named in a shell
  command — are now compared with where the repo stood when it began.
- **The repo picked above the diff is kept** when you switch to another agent
  and back, instead of falling back to the agent's own.
- **Clicking a folder in the untracked list opens it in Explorer.** It said
  "Open" and did nothing.
- **File names with non-ASCII characters or spaces** show as themselves in the
  diff rather than as escape codes, and open when clicked.
- **Clicks in the diff open the right file** for an agent started in a
  subfolder of its repo.
- A diff's last line is no longer followed by a blank row, and a hunk without
  a function name is labelled with its first line rather than its last.

## 1.0.2 — 2026-09-28

### Added

- **The diff panel shows other repos an agent changes.** It only ever looked
  at the agent's own folder, so an edit in a second repo never appeared. Each
  repo the agent changes now gets a tab above the diff, its own repo first, and
  Session / Uncommitted apply to the one you pick. It catches edits made with
  file tools and from the shell (`cd`, `git -C` or an absolute path), and takes
  that repo's "before" the moment the agent first reaches into it, so edits you
  had lying around there stay out of Session. A repo the agent only read — an
  `ls`, a `grep` — gets no tab. Changes a resumed session made before Frost was
  watching are recovered from its history, shown against where the repo stood
  when the session began and limited to the files it edited.
- **A finished agent you haven't looked at stays bold.** Done used to be the
  same green whether you had seen the result or not. An agent that finishes
  while you are elsewhere keeps a bold name and a lit dot until its terminal is
  on screen; after that the dot dims. One that finishes while you watch counts
  as seen straight away.

## 1.0.1 — 2026-09-28

### Added

- **A `shell` button in the diff panel** opens a terminal tab in the selected
  agent's folder, for running something beside it without typing a `cd`.

### Changed

- **New session offers every folder claude has run in.** The picker used to
  take its folders from the Sessions list, which stops at fifteen rows and
  leaves out the sessions running right now. Running agents' folders now come
  first, then everywhere in Claude Code's history, newest first.

### Fixed

- **The agent tab no longer makes Frost lag on big repos.** The diff watch ran
  `git` in the process every terminal's output and keystrokes pass through, so
  a slow `git` held them all until it finished, and it watched everything the
  repo gitignores — a C++ build tree alone can be tens of thousands of files.
  `git` now runs in the background one at a time, gitignored paths are skipped,
  and the watcher is kept while you click between agents in the same folder.
- **The diff panel redraws only the files that changed.** It used to rebuild
  every line on each save; unchanged files now keep what's on screen, so a
  folded file or an opened "show more" stays that way while the agent works.
- **Running agents show the hand cursor and the same folder and session
  tooltip** as the sessions below them, instead of an arrow and no tooltip.

## 1.0.0 — 2026-09-25

Frost 1.0. The agent tab is rebuilt around Claude Code sessions rather than
git worktrees: it now works the way a terminal full of `claude` actually gets
used — one tab each, started anywhere, picked up again later.

### Changed

- **The agent tab lists Claude Code sessions instead of worktrees.** The
  Worktrees section is gone, and with it the "isolate in worktree" option: in
  practice claude runs in an ordinary tab in the repo you're working in, and the
  worktrees it could make were overhead nobody reached for. In their place,
  **Sessions** lists your recent Claude Code sessions, read from Claude Code's
  own history, each with its folder and when it was last used. One click
  resumes *that* session — `claude --resume <id>`, not `--continue`, which picks
  whatever ran last in the folder. A session running right now is listed under
  **Agents** instead, with its status, so it is never offered twice.
- **New session replaces spaces and the name box.** Starting claude only ever
  needed a folder: **+ New session** opens the palette over the folders your
  sessions have run in, plus **Browse…** for anywhere else, and starts `claude`
  there. It no longer has to be a git repository — outside one there is simply
  no diff. Spaces you had saved are still offered in the list.
- **Agents are called what you called them.** A `/rename` shows up within a
  couple of seconds on the agent's row, the diff panel's title and its
  notifications; until you name it, it carries Claude Code's own title. Each row
  also says which repo it runs in.
- **Working is blue, done is green.** Green reads as "ready for you", which is
  what done means; the dot that pulses for attention stays orange.

### Added

- **A session open somewhere else says so.** One running in another terminal or
  another Frost reads "open elsewhere", and resuming it asks first, in Frost's
  own dialog with Cancel focused: two Claude processes on one history can
  overwrite each other's work.

### Fixed

- **The Session diff shows the session's work, not what was already there.** It
  used to compare the working tree with the commit the session started from, so
  edits sitting uncommitted beforehand were counted as the agent's — in a
  worktree, which always started clean, that never showed. The baseline is now
  a snapshot of the working tree taken when claude starts, built in a
  throwaway index so the real one is never touched; files that were untracked
  at that point stay out of the list too. Uncommitted still shows everything.
- **A finished agent no longer turns blocked after a minute, then working.**
  Claude Code's "waiting for your input" reminder arrives through the same hook
  as a real question and was read as blocked; and clicking into the pane sends
  the focus report Claude turns on, which counted as answering it — so an agent
  that was done ended up marked working until its next turn. The reminder is
  ignored, focus reports aren't input, and an answered block falls back to idle
  once output stops, like working already did.
- **A claude that has exited leaves the Agents list.** Its exit could go
  unreported, leaving a live-looking agent over a bare prompt. The shell
  drawing its prompt again now ends the agent whatever happened to the report,
  the status files are read once their write has finished, and the PowerShell
  wrapper reports the exit from a `finally`, so Ctrl+C can't skip it.

## 0.5.6 — 2026-09-10

### Fixed

- **A release waiting to install no longer stops Frost looking for the next
  one.** Once a version had been downloaded and was waiting for the next quit,
  every check after it returned early, on the reasoning that there was nothing
  left to find. There was — the release after it. Frost stays open for days, so
  a version could sit waiting while newer ones came and went, and the panel went
  on offering the old one however many times it was asked to check, which reads
  as an update mechanism that has stopped working. The check runs now, and the
  handler decides what the answer means: a release already on disk ends the
  check where it started rather than being fetched a second time, anything newer
  is taken as usual, and a download in flight is still the one thing a check
  will not interrupt. Automatic downloading also moved off electron-updater's
  own `autoDownload`, which could otherwise start the same download twice.

## 0.5.5 — 2026-09-10

### Fixed

- **A tab dragged along the strip could stop the strip working at all.** The
  reorder took the dragged tab's position from where its node sat in the strip
  and used that as an index into the tab list. The two agreed until they didn't:
  a single node left in the strip for a tab no longer in the list put every
  position after it one out, and splicing at a position past the end of a list
  returns nothing — so an `undefined` went into the list where a tab should be.
  From there the window was finished: everything that walks the tabs threw on
  the hole, including the thing that repaints the strip, so the strip froze
  while the shells behind it carried on running, clicks landed on nodes that no
  longer stood for anything, and a tab appeared to be duplicated. Both positions
  are now looked up in the tab list itself, through the tab each node carries,
  and a node that answers to no tab is not a drop position at all.

- **Renaming a tab no longer settles the name on its own.** The strip is
  repainted every time a pane reports a title — with a claude session in a tab,
  that is constantly — and taking the rename box out of the document blurs it,
  which is what commits the name. A name was therefore saved half-typed,
  seemingly at random. The box now rides through the repaint with its text and
  caret where they were, and only a blur that is not the repaint's doing ends
  the rename. Double-clicking three tabs also used to leave three boxes open,
  because the guard against a second one was per tab; there is one at most now.

## 0.5.4 — 2026-09-10

### Changed

- **Frost opens one tab, at the size a terminal opens at.** Restoring the tabs
  and the window geometry from last time was on by default, so closing Frost
  with six tabs open meant opening it to six tabs — and what came back was six
  empty shells in the right directories, because the work that was in them is
  gone either way. Every other terminal on Windows opens one tab, at the
  directory it is configured to start in, and forgets the rest. That is the
  default now. The setting is still in Settings, unchanged, for anyone who
  wants the old behaviour back.

- **A window with nothing to restore is 120 columns by 30 rows.** It used to be
  a share of the display the pointer was on — 62% wide, 72% tall — which is a
  sensible-looking rule that makes a terminal two thirds of a 4K monitor wide
  for no reason anyone asked for. Windows Terminal opens at a fixed 120x30
  grid, and Frost's default font is Windows Terminal's default font at its
  default size, so the same grid lands on the same window. The cell is measured
  from the configured font size and line height, so a larger font gets a larger
  window rather than fewer columns.

## 0.5.3 — 2026-09-08

### Changed

- **Ctrl+R no longer reloads the window, and there is no reload at all.** Frost
  never set an application menu, so it had Electron's default one — never drawn,
  since the window is frameless, but a menu's accelerators are live regardless
  and are handled before the page sees the key. That menu was quietly holding
  six keys a terminal has its own meaning for: `Ctrl+R` and `Ctrl+Shift+R`
  reloaded the renderer, which throws the panes away and reads as the shell
  resetting itself; `Ctrl+W` closed the window where a shell deletes the word
  behind the cursor; `Ctrl+Q` quit where a shell resumes flow control; `Ctrl+M`
  minimized where a terminal reads a carriage return; `Ctrl+A` selected the page
  where readline goes to the start of the line. All of them now reach the shell.
  There is no reload and no way to ask for one, which is also what Windows
  Terminal does. `Ctrl+Shift+I` still toggles the developer tools — it is a
  command in the keybindings table now, so it shows in the palette and can be
  rebound — and it opens detached, because docking it resizes the panes.

### Fixed

- **A dragged tab really does keep its size now.** The 0.5.2 fix moved the
  read-back rather than removing it: `setPosition` is not position-only, it is a
  `setBounds` carrying the size Electron reads back off the window itself, so
  the rectangle was still resolved against a different screen's scale than the
  one it came from and the copy still grew by that ratio on every mouse move —
  on a 2x screen next to a 1.5x one it went from 157x54 to 165x62 in the length
  of one drag along the strip. Each move now sets the size the copy was shown
  at, which reads nothing back and leaves nothing to multiply. The test that was
  meant to catch this was written on a single-scale desktop where there is no
  ratio to multiply by; it fails on a mixed one against 0.5.2 and passes now.

## 0.5.2 — 2026-09-01

### Added

- **An image dropped or pasted into a pane arrives as a path.** A terminal
  carries text, so an image had nowhere to go: dragging a file onto a pane did
  nothing at all, and `Ctrl+V` with a screenshot on the clipboard read an empty
  string and gave up. That is the input a claude session most often wants, and
  claude reads an image off disk — a path is the thing to hand it. Dropping
  files now types their paths, quoted where the shell would otherwise split them
  on a space. An image dragged out of a browser is a URL rather than a file, so
  it is downloaded first and the path to that copy is typed instead; anything
  else dropped falls back to its text, because a link is more useful on the
  prompt line as itself. A bitmap on the clipboard takes the same route, read
  through Electron rather than the page — that sees the same DIB the Snipping
  Tool writes and needs no permission prompt. Downloaded and pasted images live
  in `%TEMP%rost-images`, which is swept of anything over a day old each time
  something is written to it.

### Fixed

- **A tab dragged along the strip no longer grows as it moves.** Every mouse
  move set the dragged copy's bounds from the bounds it had reported a moment
  earlier, and a rectangle read back and applied again is resolved against the
  primary display's scale rather than the screen the window is actually on. On a
  desktop mixing scale factors the copy was multiplied by that ratio on every
  move and grew across the screen for as long as the drag lasted. A move now
  sets the position and nothing else; the size is measured once, when the copy
  is shown.

## 0.5.1 — 2026-08-28

### Fixed

- **Links in a pane work again — all of them.** The renderer's files are plain
  scripts sharing one scope, and two of them defined a `lineText`: one reads a
  row out of the terminal buffer, the other builds a line of the diff view. The
  diff's loaded second and won, so the link provider called it on every hover and
  threw, which took xterm's provider chain down with it. Neither a URL nor a file
  path had been clickable since, and nothing said so — no underline on hover, and
  Ctrl+click doing nothing, is exactly what a line with no links in it looks
  like.

- **Restoring several windows left most of them invisible.** A window is created
  hidden and shown once its renderer paints, and a window that comes back
  underneath another one may never be painted: Windows reports it occluded and
  the compositor skips it. It then stayed hidden for good — three saved windows
  opened as one, and closing that one did not end Frost, because the two nobody
  could see were still holding it open. The paint is still the moment worth
  waiting for; it no longer gets to decide whether the window is ever shown.

- **Closing windows one at a time only brought the last one back.** The saved set
  was written from the windows still open, so every close rewrote it a window
  shorter and the first two were gone before the third had closed. A closed
  window's geometry and tabs are now kept for twenty seconds and saved alongside
  the ones still open: long enough to cover the last clicks of leaving, short
  enough that a window closed in the morning is not waiting the next day.

### Changed

- **Tooltips are Frost's own.** The `title` on a tab or a button was drawn by
  Windows — white box, system font, its own idea of where the corner goes —
  which next to the command palette and the settings sheet read as another
  program's UI. They are now the same glass panel as the menus, and a tab's
  tooltip puts the directory in the terminal's own face with the shell's name
  dimmed under it.

- **A pane shows the arrow cursor, not an I-beam.** xterm.js styles a terminal
  as a text field. A console window does not, and neither does Windows Terminal;
  dragging a selection works the same under an arrow. The pointer over a link and
  the crosshair during a column select are unchanged.

- **Pasting several lines into a claude session no longer asks first.** The
  confirmation is there because a line ending in a newline runs the moment it
  reaches a shell. In an agent session it does not: logs, a stack trace or a diff
  are ordinary input, they land in a prompt box, and nothing runs until the agent
  is told to run it. Asking every time only trained the answer, which is how a
  guard stops working. Frost already knows which panes have a session running, so
  those panes stay quiet; **Ask in claude sessions too**, under the paste warning
  in settings, brings the question back.

## 0.5.0 — 2026-08-27

### Added

- **Frost updates itself.** Every release so far had to be noticed on GitHub and
  reinstalled by hand, which means the version people run is whichever one they
  happened to download. An installed build now asks the releases feed for a newer
  version at startup and every six hours, downloads it in the background, and
  installs it the next time you quit — never mid-session, because a terminal
  holds running work and open scrollback that a restart of its own choosing would
  throw away. Settings gained an **Updates** section: the version you are running
  beside the latest one, **Check now**, and **Restart and install** once
  something is downloaded. `update` in `theme.json` — `{ "check": true,
  "download": true }` — turns either half off, and **Check for updates** is in
  the command palette. The download is verified against the `sha512` in the
  release's `latest.yml`, which is the only thing standing in for a code
  signature these builds do not have. A portable exe was never installed, so
  there is nothing for an installer to replace: it reports that instead of
  checking, and so does a run from source.

- **Tabs reorder, take a name, and move between windows.** The strip was fixed:
  tabs opened in the order they were created and stayed in it, said
  `directory · branch` and nothing else, and could not leave the window they were
  born in — while `Ctrl+Shift+N` had been opening extra windows all along.
  Dragging a tab sideways now reorders it, dropping it on another Frost window
  hands it over, and letting go anywhere else opens it in a window of its own.
  A copy of the tab follows the cursor the whole way, outlined for which of the
  three letting go would be; it is drawn in a small window of its own, because a
  page cannot paint outside the window it belongs to and an in-page copy vanished
  at the edge — exactly where dragging a tab out starts to matter.

  Moving a tab does not restart its shells. Main keeps them running and re-points
  their output at the window that claims them, so a build still building keeps
  building and the directory is still the directory; output arriving while the
  tab is between windows is held and replayed rather than dropped. The scrollback
  is serialised across, since a terminal's buffer lives in the renderer that drew
  it — without that the move would read as a wipe. Double-click a tab to name it,
  which is what tells two tabs in the same repo apart: the name persists, travels
  with a moved tab, and emptying it hands the tab back to its live title.
  Right-click gives rename, duplicate, move to a new window and close, and the
  last two are in the command palette. The agent view stays where it is — it is
  one per app by design.

- **Panes zoom, and resize from the keyboard.** A split layout could be made but
  not worked: the only way to change a pane's size was to drag a 6px divider, and
  there was no way to give one pane the whole tab for a minute. `Alt+Shift+Z`
  lays the focused pane over its tab and puts it back — over, not instead of, so
  the tree, the sizes and every other shell are untouched and unzooming restores
  the layout exactly rather than rebuilding it. The tab is marked while it lasts,
  because a zoomed tab is otherwise indistinguishable from a tab that never had
  splits, and the panes underneath are hidden rather than merely covered: a pane
  draws the wallpaper through itself, so two stacked showed both lots of text
  through each other. `Alt+Shift+←` `→` `↑` `↓` move the boundary the pane sits
  against by a step of the split it belongs to, so it feels the same however deep
  the pane is; a pane already against the wall moves its other edge instead.

- **One command's output, on the clipboard, without selecting it.** Frost has
  known where every command starts and ends since the prompt hooks were added —
  it draws the scrollbar ticks from exactly that — but nothing used it beyond
  jumping. `Ctrl+Shift+O` now copies the output of one command: the lines between
  its prompt and the next one, so the command line itself, the prompt and
  anything that ran afterwards are left out. That is the selection that is most
  tedious to make by hand, because the output is usually taller than the screen
  and dragging past both ends without overshooting is the whole difficulty.
  Wrapped rows come back as the single lines they were printed as, so a copied
  path or JSON blob pastes back rather than arriving broken where the window
  happened to end. Scrolled back it takes the command being looked at rather than
  the last one run. **Select the last command's output** and **Select everything
  in this pane** are in the palette; the second was missing entirely, since a
  terminal has no `Ctrl+A` of its own.

- **The buffer search can be narrowed.** `Ctrl+F` passed the addon a term and
  nothing else, so every search was case-insensitive, substring, literal — and
  the three options that would fix that were already implemented, just never
  asked for. The bar now carries **Aa**, **ab** and **.\***, also on `Alt+C` /
  `Alt+W` / `Alt+R` so they are reachable without leaving the box, and they are
  one set for the whole app rather than per pane: a search is a habit, and having
  to set match case again in the next pane is the same annoyance as not having
  it. A regular expression is checked before it is run, because a pattern is a
  broken pattern most of the way through typing it — the box says *Bad pattern*
  instead of reporting no results, which would read as an answer.

- **Ligatures, for fonts that have them.** `=>`, `!=`, `->` and the rest are
  drawn as the single glyphs their designers cut, rather than as the characters
  they are typed from. The official xterm addon could not be used: it reads the
  font file off disk to learn which ligatures exist, through font-finder and
  opentype.js, and this renderer has no Node — deliberately, since it draws
  whatever a program cares to print, and that is not a place to hand out file
  access. What that addon does with the knowledge is register a character joiner,
  so the joiner is registered directly against the sequences programming fonts
  ligate. Joining is only half of it: xterm's DOM renderer puts a sub-pixel
  letter-spacing correction on every span so that n characters measure exactly n
  cells, and Chromium turns ligature substitution off for any text whose
  letter-spacing is not zero, however small — so that correction is dropped while
  ligatures are on, a hundredth of a pixel per character against a feature that
  is otherwise dead. On by default, and free when there is nothing to do: the
  renderer asks the font whether it draws `=>` as one glyph before changing
  anything, so Cascadia **Mono** — the default here, and one whose whole
  difference from Cascadia **Code** is having no ligatures — renders exactly as
  it did.

- **Pasting several lines asks first.** Text with line breaks in it is typed at
  the shell as if it had been typed by hand, and a line that ends in a newline
  runs on arrival — that is what makes a clipboard copied from a web page, a chat
  window or someone else's terminal worth a second look. Frost now holds a
  multi-line paste and says how many lines it is and what the first one says,
  before any of it reaches the shell. Bracketed paste does not make this
  unnecessary: it is the program's to enable, and a shell that has not — or has
  handed the terminal to something that reads raw input — runs the lines anyway.
  The check written for this demonstrated exactly that against a real PowerShell.
  `paste.warnMultiline` in `theme.json`, and a checkbox beside copy-on-select.

- **Scrollback is yours to set.** Every pane kept 10,000 lines and there was no
  way to say otherwise — a long install or a chatty server pushes older output
  out permanently, and what is pushed out is gone rather than hidden: it cannot
  be scrolled to and `Ctrl+F` cannot find it. `scrollback` in `theme.json` and a
  slider in settings now set it, between 1,000 and 200,000 because it is memory
  rather than a preference, and it reaches the panes already open rather than
  waiting for new ones.

### Changed

- **The renderer is ten files rather than one.** `renderer.js` had reached four
  thousand lines and was the whole interface — panes, tabs, agents, diffs,
  settings, the palette — which made every change a search through everything
  else. It is split along the seams already drawn in its section comments: core,
  panes, tabs, profiles, agents, diff, commands, palette, settings, boot. Still
  plain scripts sharing one scope rather than modules: the terminal, its panes
  and its tabs are one live object graph, nothing stands between the source and
  the window, and the checks in `tools/` drive a real window by evaluating these
  names inside it.

- **A pane is asked for sooner.** The first terminal used to wait on
  `document.fonts.ready`, which waits for every font the page will ever load, and
  that wait sat between the window appearing and the first shell being asked for.
  Only the terminal's own face is awaited now, and only for up to 400ms; the
  atlas refresh already scheduled after boot is what makes the short wait safe.
  For the record, since it is the rest of that wait: from window to prompt is
  about 3.7 seconds here, of which the shell itself is around two — a PowerShell
  profile accounts for 1.6 of them. Starting a shell before the window asks for
  one was tried and reverted: PowerShell starting competes with the renderer
  starting, and it pushed the window's own appearance from 1.1 to 5.5 seconds to
  save two later.

### Fixed

- **Output held for a shell without an owner reached the pane that wanted it.**
  A tab moving between windows leaves its shells ownerless for a moment, and what
  they printed in that moment was replayed from inside the call that hands them
  over — before that call returns, and therefore before the new window has wired
  the pane to the shell. It arrived at a window that did not yet know where to
  put it and was dropped. The renderer now asks for the replay once the pane is
  listening.

- **The search count no longer states a total it does not have.** The addon
  stops collecting matches at a thousand and reports that number as the total, so
  a buffer with ten thousand of them read `1/1000` — a total that is really a
  floor — and past the limit it stops tracking which match is current and reports
  the index as -1, which rendered as the position `0`. Both now read
  `1000+ matches`, which is what is actually known.

- **The command palette's scrollbar looks like the rest of Frost.** It was the
  browser's own, white and wide, because the styling had been written three times
  for three panels and the palette was not one of them. One rule now covers every
  panel that scrolls; the terminal keeps its own, since that scrollbar carries the
  command ticks.

- **The drag ghost stopped talking to a page that was still loading.**
  `MaxListenersExceededWarning` in the log: it pushed its outline with
  `executeJavaScript` on every mouse move, and Electron parks each such call
  behind a one-shot `did-stop-loading` listener while the page loads. The outline
  is now pushed only when it changes, and only once the page is up.

## 0.4.4 — 2026-08-20

### Changed

- **Terminal text is bigger, whiter and thinner by default.** Three defaults,
  one cause. A transparent window is composited, and Chromium antialiases text
  in a composited layer in grayscale rather than with ClearType — so glass never
  renders text the way an opaque terminal does, and defaults tuned against one
  look wrong in the other. Size goes to 16px from 14: Windows Terminal counts in
  points and defaults to 12pt, which *is* 16px, so a terminal claiming 14 was
  simply smaller than the one it gets compared against. The foreground goes to
  white from `#e4ebff` — at 92% brightness with a blue cast it read as grey next
  to an opaque terminal's white. And weight goes to 350, *below* normal: over a
  photograph those soft antialiased edges read as extra mass, so 400 looks fat
  through glass where it looks ordinary on black. Bold is untouched at 700. An
  existing `theme.json` carries explicit values and is unaffected; delete the
  `font` block to take the new defaults.
- **The screenshots sit on real desktops.** The README's wallpapers were
  generated landscapes — a hedge against licensing a photograph in a public
  repo, and they read as what they were. Glass is a claim about how the app sits
  on your desktop, and a photograph makes that claim credible. Five, credited in
  `assets/wallpapers/CREDITS.md`. The generated scenes stay: they need no asset,
  so the renderer still works in a checkout without them.

### Added

- **Font weight and text colour in the settings panel.** Both were reachable
  only by editing `theme.json`, which made them undiscoverable — and they are
  the first two you reach for, because how heavy text looks through glass depends
  on the wallpaper behind it. Tuning that by editing JSON is the wrong loop. The
  weight slider spans 200 to 700, the bounds of Cascadia's variable axis, so it
  cannot ask for a weight the font would have to synthesise. `font.weight` and
  `font.weightBold` work in `theme.json` too.

## 0.4.3 — 2026-08-19

### Fixed

- **Colours in a pane are true colour again.** ConPTY hands a child no `TERM`,
  and node-pty's `name` option is a no-op on Windows, so a program launched in a
  pane found no evidence that the terminal could do more than sixteen colours
  and picked its dullest palette. Claude Code's status bar was the visible
  symptom: its gradient meters collapsed into one flat green. Frost renders
  24-bit colour whatever the environment says, so it now says so —
  `TERM=xterm-256color` and `COLORTERM=truecolor`, set before a profile's `env`,
  which stays yours to override.

### Changed

- **Default row height is 1.15, down from 1.25.** With `customGlyphs` on, xterm
  draws block and box-drawing characters to the whole cell rather than to the
  font's own metrics — that is what makes borders join across rows, and it means
  the row height stretches them. At 1.25 every meter, bar and shaded block stood
  a quarter taller than the digits beside it. 1.15 keeps rows legible and
  borders continuous while block art lands near its drawn height. The fallbacks
  disagreed as well: the default theme and the settings panel said 1.25 where
  the two places that configure the terminal said 1.2, so a `theme.json` with a
  `font` block but no `lineHeight` rendered unlike one with no `font` block at
  all. All four now agree. An existing `theme.json` already carries an explicit
  value and is unaffected; delete the `lineHeight` line to take the new default.

## 0.4.2 — 2026-08-19

### Changed

- **Glass windows snap.** Glass ran a transparent window so the renderer could
  blur the wallpaper itself. A transparent window is layered, never gets
  `WS_THICKFRAME`, and Windows quietly withholds everything that hangs off it:
  Aero Snap, Snap Layouts, the sizing border, the drop shadow, the minimise
  animation. Dragging glass to a screen edge did nothing while every other
  material snapped. The wallpaper Frost paints is opaque, so the window never
  needed to be transparent — the only thing it bought was a corner radius of
  our own choosing. The window is solid now and Windows snaps, rounds and
  shadows it like any other. `windowRadius` is gone with it: the outline is
  DWM's, and a setting that turns nothing is worse than no setting. Windows 10
  has no window rounding to inherit, so glass is square-cornered there, as
  acrylic already was.

### Fixed

- **Shell tabs survive a PowerShell update.** First-run detection wrote the path
  `where.exe` reports first, which for a Store-installed PowerShell points inside
  its versioned package directory. The next auto-update deletes that directory,
  and every shell tab then died with "File not found" — leaving only the agent
  tab, which needs no pty, and no obvious cause. Detection now prefers a path
  that exists, and a spawn whose recorded shell has moved looks it up again
  rather than failing the tab, which repairs configs already written.
- **The close button is clickable again.** The invisible resize gutters were
  stacked above the titlebar, and between the corner square and the top and
  right edges they covered 54% of it — clicks there silently did nothing. The
  caption buttons now sit above the gutters, the priority Windows gives them
  over its own sizing border.
- **No dark ring around the glass.** The window's edge line was a border, and a
  border sits outside the padding box, which is exactly where `overflow: hidden`
  clips the blurred backdrop — so the wallpaper stopped a pixel short and the
  ring showed whatever was behind the page. Against the desktop that was
  invisible; against a solid window it was a black frame. It is an overlay now,
  drawn over the backdrop rather than beside it.

## 0.4.1 — 2026-08-18

### Fixed

- **The window edge can be grabbed again.** Glass mode runs a transparent
  frameless window, and Windows gives those no sizing border worth the name — a
  hairline at the very edge, with none of the padded border it puts outside a
  normal window. Frost now carries its own grab zones: 12px along each edge, 24px
  at the corners, driven from the main process off the cursor's screen position
  so a fast drag that leaves the window keeps resizing. They sit inside the
  terminal's own padding, so no text is covered, and they scale against the UI
  zoom to stay the same physical size at every zoom step and display scale. A
  double-click on the top edge still maximizes. Set `FROST_SHOW_RESIZE=1` to
  tint them while tuning.

## 0.4.0 — 2026-08-17

The release about being readable on a screen other than the one Frost was
written on. Three defaults changed: the renderer, the palette, and the size a
window opens at. Existing `config/theme.json` files keep their own values —
delete a key to pick up the new default.

### Added

- **Whole-UI zoom, remembered per monitor.** `Ctrl+=` / `Ctrl+-` / `Ctrl+0` now
  scale tabs, rails, panels and terminal together, not just the terminal font.
  The chosen zoom is stored against the display's resolution and scale factor
  (`config/zoom.json`), so dragging a window between screens picks up each
  screen's own setting. Zoom steps are derived from the display's scale factor
  so every step lands on a whole or half device pixel ratio, which is also the
  ratio at which glyphs rasterise cleanly.
- **Line height in settings.** It decides whether block and box-drawing art
  joins up, and was previously only editable by hand in `theme.json`.
- **Smooth scrolling**, three rows per wheel notch and ten with Shift held.
  Configurable through `theme.json`'s `scroll` key; `smoothMs: 0` restores the
  old row-at-a-time jump.

### Changed

- **The diff viewer in agent mode was rebuilt.** The patch is parsed rather than
  colored as text, which gets you: line numbers on both sides, added / deleted /
  renamed / binary files labelled and counted, word-level highlighting of the
  run that actually changed within a line, sticky file headers, and folds and
  scroll position that survive the re-render the watcher fires on every save.
  Clicking a line number opens that file at that line. Files over 600 lines stop
  there with a button for the rest.
- **The GPU renderer is off by default.** Every pane is transparent, so its
  texture atlas blends grayscale antialiasing against an unknown backdrop; the
  DOM renderer hands text to the browser and gets it hinted and gamma-corrected
  the way the rest of Windows is. Still one tick away in settings for anyone
  pushing enough output to want it. Note that xterm only synthesises box-drawing
  glyphs in the GPU path — at line height 1.0 the font's own glyphs join up.
- **New default palette.** Campbell assumes an opaque black background, and its
  red, blue and magenta are unreadable through a window showing the wallpaper.
  The replacement is saturated and bright enough not to need help, so
  auto-contrast (`minContrast`) now defaults to off instead of 4.5 — which had
  been quietly dragging error text to pastel pink.
- **Window geometry is remembered per display**, carrying the work area it was
  measured against, and is re-proportioned rather than restored verbatim onto a
  screen of a different size. A first window takes a share of the display it
  opens on instead of a fixed 1100×700.
- **Bigger tabs**: 150px minimum width and 34px tall, in a 44px titlebar. A tab
  is a click target before it is a label.

### Fixed

- Windows no longer shrink by a quarter on every restart. Bounds given to the
  `BrowserWindow` constructor are resolved against the primary display's scale
  factor rather than that of the screen the window opens on, so a 1600px window
  restored onto a 150% monitor from a 200% primary came back at 1152px, then
  864, then 648.
- The glyph atlas is dropped and redrawn when the device pixel ratio changes —
  on zoom, or on crossing to a monitor with another scale factor. Nothing was
  watching for it, so glyphs were being sampled at a size they were never drawn
  for.
- The glass wallpaper stays aligned with the desktop when the page is zoomed.
- A run from source sets its own AppUserModelId, so the taskbar shows Frost's
  icon rather than Electron's. Packaged builds still set none, deliberately.
- Changing any theme setting no longer resets the native window buttons to the
  wrong height.

## 0.3.3 — 2026-08-07

- Stopped setting an AppUserModelId: it made Windows resolve the taskbar
  button's icon through the id instead of from the window, which showed the
  Electron logo on an installed build. The icon also ships as a real file beside
  the exe now.

## 0.3.2 — 2026-08-07

- Every window is restored on launch, not just the first.
- A resumed session no longer opens twice.
- Worktree rows have room, and the space row buttons line up.

## 0.3.1 — 2026-08-07

- Glass text stays readable over any wallpaper: a readability scrim across the
  whole window, kept separate from the user's tint.
- Frost asks about restarting in its own dialog whenever the chosen backdrop
  cannot apply, instead of half-applying it.
- The tab strip scrolls rather than squeezing tabs into slivers, and the close
  button is pinned to the tab edge.

## 0.3.0 — 2026-08-07

- Agent mode gained worktrees: they are listed in the rail, and can be merged or
  discarded from there.
- Several windows are supported.
- Commands are marked with where they ran and how they ended.
- Notifications when an agent needs you, or a long command finishes.
- The agent rail and diff panel can be resized.

## 0.2.0 — 2026-08-06

- Ctrl+click opens file paths in your editor and URLs in your browser.
- README screenshots are rendered from the real app.

## 0.1.0 — 2026-08-06

First release. Acrylic terminal for Windows with agent mode: shell profiles
(pwsh, cmd, Git Bash, WSL), tabs and split panes, command palette and remappable
keybindings, buffer search, Windows Terminal clipboard behavior, restored window
geometry and tab layout, packaged as an installer and a portable exe.
