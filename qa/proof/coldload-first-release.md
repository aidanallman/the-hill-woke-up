# Cold loads and broken connections

Run 2026-12-29T09:34:24.377Z against http://localhost:5218/ (/assets/main-C0gp-_8E.js), processor slowed 6 times, real clock, cache off, a new private context each time. Load average on this Mac during the run: 45 to 119, so times are far worse than on a quiet machine.

Pass means: the title answers a press, and the page is never blank or frozen for more than 12 s. For a file that never arrives, a friendly message the player can tap, which works once the file is back, also passes. Logs and a picture of every load: `qa/out/coldload/`.

## Plain cold loads

| | Loads | Played | Passed | Time to a title that answers: middle, slowest |
|---|---|---|---|---|
| phone | 15 | 15 | 15 | 3.7 s, 5.13 s |
| laptop | 15 | 15 | 15 | 4.24 s, 4.75 s |

All passing loads: middle 4.12 s, nine in ten within 4.72 s. Page errors or console errors in 0 loads.
