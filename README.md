# KUBIX Studio 0.7

**Think. Build. Execute.** · Created by [001VP](https://github.com/001vp) in Ukraine

Drag a block onto the diagram and see the matching code appear in the editor and KUBIX CMD. Run it, step through it or export a standalone app. Studio and KUBIX CMD share the same compiler, project format and execution limits. Everything runs locally.

[Windows and browser quick start · RU / UA / EN](START-HERE.txt) · [Language examples](examples) · [License](LICENSE)

## Open Studio

On Windows, extract the portable ZIP and double-click `KUBIX-Studio.cmd`. Leave the console open. From an existing KUBIX CMD 0.7 session type `studio`. If the browser does not open automatically, use the local URL printed in CMD. Open `index.html` directly for browser-only editing with its own built-in CMD.

1. Click **+** to start with START and END. Drag **SET**, **ADD** and **PRINT** onto END or directly onto the `kubix >` prompt, one at a time. Dropping a block commits it immediately. The matching command appears in CMD.
2. Click **Run** or enter `run` in the linked console. The result is **11**. Change the ADD value to 9. Run again for **19**.
3. Try the branching example. Drop an action onto Yes or No to choose an arm. Drop at the top or bottom of an existing block to insert before or after it. You can drag entire loops and conditions. Click a command name to select its source and use the × in the diagram header to delete the selection.
4. On small screens, tap a command to insert it after the selected block. Tap IF or LOOP to select the start of that region first. The swap button reverses pane order.
5. Save a JSON project, export your .kbx source or choose **Build**.

Split adds missing initial values for a new ADD, PRINT or IF and inserts matching end blocks. It validates every drop before committing. A temporary syntax error while typing pauses the diagram on the last valid source. The code stays editable, with the error shown below it.

| Mode | Best for |
| --- | --- |
| Split | Live blocks, editable source, CMD, HTML preview, JavaScript and cost estimate. |
| Easy | First programs. Click a block to insert it. IF and LOOP come with the matching end block. |
| Pro | All 13 instructions, drag and drop, arrow controls, source and intermediate code. |
| Core | Edit .kbx text. Resolve errors before switching back to blocks. |

Use **Step** for one VM instruction. The inspector shows the output and the current variables. Reset rewinds execution. **Ctrl + Enter** runs a program and **Ctrl + S** saves a project. The console at the bottom operates on the same draft. Use **exit** to return from the full-screen console.

## Build a program or a web page

**Build** shows a preview and downloads a standalone HTML file or readable JavaScript. App mode runs the program on page load and adds a Run again button. In Website mode the first output line becomes the headline and the other lines form the page text. Try the My website example. The generated page treats all output as text and works offline. The JavaScript file runs with Node.js. The translator expands functions and carries over the VM limits on steps, arithmetic and output.

The optional USD estimate uses your own numbers. Code cost is the price per source block times the number of blocks excluding START and END. The first month adds the one-time deployment amount and a month of hosting. Blank fields count as zero once a rate is entered. KUBIX does not obtain provider quotes, deploy to a host or collect payments. Save or download your work before closing Studio. Rates and build options apply only to the current window.

## Open KUBIX CMD

On Windows, extract the entire portable ZIP and open `kubix.cmd`. The x64 portable build bundles Node.js with its own notices in `runtime/LICENSE`. From a source checkout, install Node.js 22 or higher for native command-line use. Double-clicking the launcher without Node opens the browser console instead. Open `KUBIX-CMD.html` directly on any supported desktop browser.

The linked editor and native CMD share source on this device using a temporary loopback address. Keep that address private. The link accepts checked KUBIX programs only. File handling stays in the respective window. A new source draft resets execution. Use **Run** in the window where you want the result. Changes in one window reach the other automatically. If both change at once, the link pauses to prevent overwriting a draft. Save your work and reopen Studio from CMD. Exiting CMD closes the link. A direct file launch of Studio makes no network requests.

Enter these lines one by one in a fresh KUBIX console.

```text
new
SET x 10
ADD x 5
PRINT x
step 2
vars
continue
```

At the pause, x is 10. Continuing prints 15. Use `lang ru`, `lang ua` or `lang en` for localized help. Type `help` for console commands, `help blocks` for the language, or `license` for the full terms. CMD edits and runs KUBIX programs. It does not execute operating-system commands.

### Run from PowerShell

```powershell
.\kubix.cmd studio
.\kubix.cmd build examples\counter.kbx counter.js
.\kubix.cmd build examples\branch.kbx app.html
.\kubix.cmd demo
.\kubix.cmd check examples\counter.kbx
.\kubix.cmd run examples\counter.kbx
.\kubix.cmd trace examples\functions.kbx
.\kubix.cmd compile examples\hello.kbx hello.kbi
.\kubix.cmd run hello.kbi
.\kubix.cmd license
```

On Linux and macOS, use `node cli.js` in place of `.\kubix.cmd`. Run it with no arguments for the interactive console. Source can also come from stdin using `node cli.js run -`. File commands return a nonzero exit code for invalid input and refuse to overwrite existing files.

| Console command | Action |
| --- | --- |
| `studio` | Open the editor linked to this native CMD session |
| `split`, `swap`, `plain` | Show a text diagram, reverse columns or hide the diagram in native CMD |
| `demo`, `new`, `list` | Load a counter, clear the draft or show numbered lines |
| `replace 2 SET x 4`, `remove 2`, `undo` | Edit by line number or undo an edit |
| `check`, `ir`, `run`, `trace` | Validate, inspect the IR, run or show execution events |
| `step 2`, `vars`, `continue`, `reset` | Step, inspect state, resume or rewind |
| `load file.kbx`, `save work.json`, `export work.kbx` | Open a file or write a new file in native CMD |
| `load`, `save`, `export` | Use the file picker or downloads in browser CMD |

## The language

```text
START
SET x 10
LOOP 3
  ADD x 5
  PRINT x
ENDLOOP
END
```

The output is 15, 20, 25 on separate lines. SET stores a safe integer or a double-quoted JSON string. ADD accepts integers. IF compares two values of the same type for equality. ELSE is optional. Close a condition with ENDIF. A top-level FUNC … ENDFUNC defines a named sequence. CALL expands it at the call site. Functions share variables and do not have arguments, return values or nested calls yet.

Commands are case-insensitive. Identifiers are case-sensitive, start with an ASCII letter and contain up to 32 letters, digits or underscores. Blank lines and full lines starting with `#` are ignored. Text export from Split and Core keeps comments. Switching to Easy or Pro or saving a JSON project normalizes formatting and drops comments.

- **.kbx** is UTF-8 source. The editor also imports legacy .logos text.
- **.json** stores a version 1 block project, including older MRX-LOGOS-STUDIO and MRX-KUBIX-STUDIO project formats.
- **.kbi** stores checked version 1 IR. The native CLI revalidates the code and recalculates jump targets on load.

A program is limited to 256 input and expanded blocks, 16 nested control blocks, 16 functions, 100 repetitions per loop, 10,000 executed instructions and 1 MiB of UTF-8 output. Programs have no file or network instructions. Browser and CLI diagnostics include source locations when available.

## Development

```sh
npm run build
npm test
```

No npm dependencies are needed. Edit `studio/`, `core.js`, `project.js`, `vm.js` and `console.js`, then rebuild the single file. Tests reject a stale bundle. The Windows build script expects an x64 Node.js distribution with its original LICENSE. GitHub Actions runs the Node checks on Windows and Linux, exercises the Windows launcher and runs browser scenarios in Chrome.

For browser checks install Python Playwright and Chromium, then run `python tests/studio.py`. Set `CHROMIUM_PATH` to use an existing Chrome executable. Progress and historical test results are in [PROGRESS.md](PROGRESS.md). The experimental financial runtime is separate and is not included.

## License

KUBIX Personal & Learning License 1.0 allows free personal noncommercial use, noncommercial teaching and learning, and local evaluation. Commercial use of KUBIX itself, redistribution beyond permitted platform features, and hosted services require separate written permission. You retain your own programs and output. Read the [full license](LICENSE) for details.
