# KUBIX STUDIO

**Think. Build. Execute.**

Created by **001VP** in Ukraine.

KUBIX is an experimental block-based programming language and standalone browser editor. Build a program by connecting blocks, inspect its textual source and intermediate representation (IR), then run it in a bounded interpreter.

## Quick start

Open `index.html` in a modern browser. No server, dependencies, account or network connection is required. Blocks can be added by clicking or dragging. Use the example and Run to see output.

```
START
SET x 10
LOOP 3
ADD x 5
ENDLOOP
PRINT x
END
```

Expected output: 25.

## Features (0.5.1)

- START, END, SET, ADD, PRINT
- IF / ELSE / ENDIF
- LOOP / ENDLOOP (1–100 repeats)
- FUNC / ENDFUNC / CALL (no arguments, return values or recursion yet)
- Checked integer and string types; 256 expanded blocks and 10,000 execution steps
- Text source and versioned IR, JSON project import/export, .kbx source export
- Legacy MRX-LOGOS-STUDIO and MRX-KUBIX-STUDIO project import
- RU, UA and EN interface labels
- No eval, server requests, real funds or production MRX dependencies

## Development

`core.js` implements the compiler/interpreter; `project.js` handles persistence. The standalone HTML embeds both. Run all core tests with Node.js:

```sh
npm test
```

The optional Python browser tests use Playwright and Chromium; the test scripts currently assume Chromium is installed at /usr/bin/chromium.

## Roadmap

- Separate virtual machine and instruction tracing
- EASY / PRO / CORE modes
- Recover and verify AEGIS Stage 4 as an independent synthetic test library (not included yet)
- Improved accessibility, localization and documentation

The project is experimental; this repository is not a financial system. Historical build logs and progress are retained in PROGRESS.md and the test logs. No open-source license has been selected yet; public visibility alone does not grant a license.

Official MRX website: https://mrxpro.trade
