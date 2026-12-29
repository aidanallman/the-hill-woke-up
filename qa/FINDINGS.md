# What the tester found in the game

## Full proof against the frozen build

Commit 7b86174, served at http://localhost:5213/, 29 December. **40 rows passed, 1 failed.** Report: `qa/proof/proof.md`.

The one fail: **the phone "one press wakes it" check could not run.** The page did not load in 180 s (`net::ERR_SOCKET_NOT_CONNECTED`, with a `ERR_CONNECTION_RESET` also logged in this run). That points at the local server or the very full machine rather than the game, though the cause was not confirmed. Check 1 was run again on its own straight afterwards and every row passed, that one included: `qa/proof/rerun-check1.md`. The full report is left as it came out.

## Earlier findings

| # | Finding | Now |
|---|---|---|
| 1 | Thrashing could still win | **Fixed.** All 9 reckless runs (mouse, touch, keys, seeds 1 to 3) lose. |
| 2 | Doing nothing could still win | **Fixed.** All 6 hands-off runs (laptop and phone, seeds 1 to 3) lose. |
| 3 | Losing screen could say "Only 10 left" | **Fixed.** All 9 reckless runs read "Only 9 left". |
| 4 | Hill hard to find on the losing screen | **Fixed.** Village and sleeping hill are clear in the two pictures checked (`woken-none-laptop-seed1.jpg`, `reckless-touch-seed1.jpg`). |
| 5 | A gentle player hardly ever spills anybody | **Mostly still true.** The careful bot lost one in each run and picked up 9. It reads the game state and levels off early, so a person may well spill more. |
| 6 | Game would not start once during building | Was an edit in progress. |

## New, worth a look

- **Every hands-off run ends at exactly 2:23.4**, on both devices and all three seeds. Who falls differs, the moment does not. A player who only watches will always see the same thing. It may be on purpose.
