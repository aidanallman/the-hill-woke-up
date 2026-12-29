# Cold loads and broken connections

Run 2026-12-29T13:32:19.525Z against http://localhost:5219/ (bundle unknown), processor slowed 6 times, real clock, cache off, a new private context each time. Load average on this Mac during the run: 9 to 13, so times are far worse than on a quiet machine.

Pass means: the title answers a press, the title does not jump as it appears (under 14 of 255, small blurred pictures against one 4 s later), and the page is never blank or frozen for more than 12 s. For a file that never arrives, a friendly message the player can tap, which works once the file is back, also passes. Logs and a picture of every load: `qa/out/coldload/`.

## Plain cold loads

| | Loads | Played | Passed | Time to a title that answers: middle, slowest |
|---|---|---|---|---|
| phone | 5 | 5 | 5 | 3.49 s, 3.56 s |
| laptop | 5 | 5 | 5 | 3.38 s, 3.54 s |

All passing loads: middle 3.41 s, nine in ten within 3.56 s. Page errors or console errors in 0 loads.
