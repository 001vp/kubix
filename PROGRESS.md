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
