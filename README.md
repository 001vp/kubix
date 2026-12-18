# KUBIX Studio 0.6

**Think. Build. Execute.** · Created by [001VP](https://github.com/001vp) in Ukraine

Build a program with blocks, edit its text and watch the VM change a variable one step at a time. Studio and KUBIX CMD share the same compiler, project format and execution limits. Everything runs locally.

[Windows and browser quick start · RU / UA / EN](START-HERE.txt) · [Language examples](examples) · [License](LICENSE)

## Open Studio

Download the repository as a ZIP, extract it and open `index.html` in a browser. No build or server is required. The first program prints **15**. Change the 5 in ADD to a 9 and press Run to get **19**.

| Mode | Best for |
| --- | --- |
| Easy | First programs. Click a block to insert it. IF and LOOP come with the matching end block. |
| Pro | All 13 instructions, drag and drop, arrow controls, source and intermediate code. |
| Core | Edit .kbx text. Resolve errors before switching back to blocks. |

Use **Step** for one VM instruction. The inspector shows the output and the current variables. Reset rewinds execution. **Ctrl + Enter** runs a program and **Ctrl + S** saves a project. The console at the bottom operates on the same draft. Use **exit** to return from the full-screen console.

## Open KUBIX CMD

On Windows, extract the entire portable ZIP and open `kubix.cmd`. The x64 portable build bundles Node.js with its own notices in `runtime/LICENSE`. From a source checkout, install Node.js 22 or higher for native command-line use. Double-clicking the launcher without Node opens the browser console instead. Open `KUBIX-CMD.html` directly on any supported desktop browser.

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

Commands are case-insensitive. Identifiers are case-sensitive, start with an ASCII letter and contain up to 32 letters, digits or underscores. Blank lines and full lines starting with `#` are ignored. Text export from Core keeps comments. Switching to blocks or saving a JSON project normalizes formatting and drops comments.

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
