# 2026-12-18 — Studio 0.1
Standalone HTML, embedded compiler and bounded interpreter; click and drag palette, reorder buttons and drag, RU/UA/EN main labels. START/END fixed at boundaries. Integer and text types, no eval or network. 12 Node tests passed. Chromium attempt timed out; UI interactions not verified. Diagnostics and input accessibility labels currently English. Financial Stage 4 original source not recovered in initial Library search; no claim of compatibility. Studio IR distinct from AEGIS financial IR; no financial execution included. Next: recover exact Stage 4 archive, project import/export and IF/ELSE. No production changes.
Open index.html offline; run node test.js for core tests.

# 2026-12-18 — Studio 0.2
Project JSON import/export with version and size validation; invalid imports preserve workspace; LOGOS source download; drag insertion now respects target position. 12 original core tests + 6 project tests passed. Chromium file navigation blocked by administrator; same HTML tested via set_content, 7 browser scenarios passed (run, click, drag, save/load, source export, invalid import, Ukrainian label). Offline file navigation itself not verified. Library search found whitepaper specification but not original Stage 4 source. No financial compatibility claim. IF/ELSE deferred. No production or real funds.

## 0.3 — 2026-12-18
Added IF equality, ELSE, ENDIF, nested conditions (16 levels), conservative branch type merging, project roundtrip. Existing 18 tests and 11 new tests pass; inline JS syntax checked. Browser interaction not retested. AEGIS Stage 4 source not recovered. Financial runtime remains separate and unimplemented. No production changes.

## 0.4 — 2026-12-18
Added LOOP/ENDLOOP to compiler, interpreter, project codec and editor. Count 1–100, global 10,000 instruction budget, nesting 16. Existing variable types must remain stable across loop back edge; loop-local declarations are not exported. Previous tests and 13 new assertions executed; embedded scripts syntax checked. Browser interaction not retested. AEGIS Stage 4 source not recovered; financial compatibility unverified. No production changes.

## 0.5 — 2026-12-18
FUNC/ENDFUNC/CALL, top-level definitions, shared variables, static expansion into existing IR v1. No arguments, returns, nested calls or recursion. Up to 16 definitions, 256 expanded blocks, existing 10,000 step limit. Unused definitions checked structurally and for literal types; variable types checked at call sites. Existing project format retained. 58 Node checks, 7 regression and 3 function Chromium scenarios (see logs). AEGIS original Stage 4 not recovered; no production changes.

## KUBIX 0.5.1 — 2026-12-18
Renamed standalone Studio from LOGOS to MRX KUBIX (new project format MRX-KUBIX-STUDIO, source extension .kbx); legacy v1 project import retained. Added README, repeatable npm test command and migration checks. AEGIS financial implementation is not included. No changes to production MRX.
Current verification: 60 Node checks passed; embedded compiler, save codec, old-format import and script syntax checked. New Chromium browser checks could not start because the local Chromium executable is missing; historical browser logs refer to previous versions.

## Public repository — KUBIX 0.5.1
Standalone public branding: KUBIX STUDIO. New KUBIX-STUDIO project format; both earlier format identifiers remain accepted. 61 Node checks passed, embedded scripts and codec tested. New browser run remains unverified (Chromium unavailable locally). Historical browser logs are from earlier versions. 

## KUBIX Studio and CMD 0.6.0 — 2026-12-18

- Added a shared text parser, checked IR v1, a separate VM, source mapping, step, resume, trace and variable inspection. The original project formats remain readable. The runtime enforces an additional 1 MiB UTF-8 output bound.
- Added interactive KUBIX CMD on Windows and in the standalone browser editor, file commands for the native CLI and RU / UA / EN help. Easy, Pro and Core share one program. Added undo, redo and portable Windows x64 packaging with matching Node.js notices.
- Adopted the KUBIX Personal & Learning License 1.0. Type `license` in CMD for the text. There is no key server, activation requirement or telemetry.
- Verified 61 legacy checks plus 46 new Node tests locally. Tested the Windows launcher, bundled runtime, offline HTML, layout, drag and drop, loading, stepping and the embedded console on GitHub Actions. Earlier CI failures were resolved by using the installed Chrome browser, resetting the viewport per suite and replacing a string-based Playwright wait with locator assertions. See the KUBIX checks run on the relevant commit for the exact results of each build.
- Native Windows smoke tests use a hosted runner, not a physical Windows 11 device. Browser viewport checks do not replace touch-device testing. No AEGIS integration, payments or production changes.

## KUBIX Studio and CMD 0.7.0 — 2026-12-18

- Split opens with a live branch diagram on the left and editable KUBIX source on the right. Select a line, drop blocks into either arm, move a region, inspect a step or reverse the panes. Source mapping keeps comments and blank lines in the right places.
- Dragging a block writes its command into the embedded CMD. The Windows Studio launcher pairs one editor with a native CMD session over loopback. It exchanges program text only. Valid edits reset execution. Closing CMD stops the local connection.
- Build translates verified IR into JavaScript or a standalone HTML app or page. A sandboxed preview and a rate calculator let the author inspect the result and work out their own price. No payment processing, provider rates or live deployment are included.
- Tests cover the Node engine, CLI, generated output, local pairing, desktop and small-screen browser layouts, Windows paths with spaces and the portable package. See the checks on the release commit for results. Windows checks use a hosted runner. The linked browser test uses Chrome on Linux.
