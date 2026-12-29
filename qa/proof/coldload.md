# Cold loads and broken connections

Run 2026-12-29T08:57:17.132Z against http://localhost:5217/ (/assets/main-WdUcR5ge.js), processor slowed 6 times, real clock, cache off, a new private context each time. Load average on this Mac during the run: 30 to 60, so times are far worse than on a quiet machine.

Pass means: the title answers a press, and the page is never blank or frozen for more than 12 s. For a file that never arrives, a friendly message the player can tap, which works once the file is back, also passes. Logs and a picture of every load: `qa/out/coldload/`.

## One file at a time goes wrong

| File | Dropped once | Never arrives | Stalls 20 s |
|---|---|---|---|
| main-WdUcR5ge.js | FAIL: plays at 3.97 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 14.09 s (plays without its styles) |
| modulepreload-polyfill-BnyTyFZV.js | FAIL: plays at 4.51 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 13.62 s (plays without its styles) |
| rng-D3EMo49G.js | FAIL: plays at 4.72 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 14.27 s (plays without its styles) |
| hand-O_U3s6wu.js | FAIL: plays at 16.75 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 13.79 s (plays without its styles) |
| save-3weiOClA.js | FAIL: plays at 6.02 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 16.4 s (plays without its styles) |
| preload-helper-DVGy2Y_0.js | FAIL: plays at 3.71 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 13.35 s (plays without its styles) |
| game-Dhb_WkE5.js | FAIL: plays at 4.48 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 15.39 s (plays without its styles) |
| Dragon-1TQkj604.js | FAIL: plays at 3.51 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 14.87 s (plays without its styles) |
| rig-Ki7cCu9t.js | FAIL: plays at 3.6 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 15.33 s (plays without its styles) |
| build.worker-CfSK9BAT.js | FAIL: plays at 3.98 s (plays without its styles) | FAIL: plays at 14.74 s, without it (plays without its styles) | FAIL: plays at 9.11 s (plays without its styles) |
| dragon-high.bin | FAIL: plays at 6.81 s (plays without its styles) | FAIL: plays at 12.34 s, without it (plays without its styles) | FAIL: plays at 7.74 s (plays without its styles) |
| dragon-wing.webp | FAIL: plays at 4.11 s (plays without its styles) | PASS: says "Tap to try again", tap works | FAIL: plays at 13 s (plays without its styles) |
| Audio-B-5YHkGJ.js | FAIL: plays at 3.67 s, never asked again (plays without its styles) | FAIL: plays at 3.4 s, without it (plays without its styles) | FAIL: plays at 8.56 s, never asked again (plays without its styles) |
| bank.worker-AwtkEU59.js | FAIL: plays at 5.9 s, never asked again (plays without its styles) | FAIL: plays at 4.81 s, without it (plays without its styles) | FAIL: plays at 5.7 s, never asked again (plays without its styles) |
| Dragon-CzGwWw4c.js | FAIL: plays at 6.88 s, never asked again (plays without its styles) | FAIL: plays at 4.2 s, without it (plays without its styles) | FAIL: plays at 7.3 s, never asked again (plays without its styles) |
| rig-CEeWcsYK.js | FAIL: plays at 4.87 s, never asked again (plays without its styles) | FAIL: plays at 5 s, without it (plays without its styles) | FAIL: waits for ever |
| dragon-low.bin | FAIL: plays at 4.4 s (plays without its styles) | FAIL: plays at 5.17 s, without it (plays without its styles) | FAIL: plays at 4.85 s, never asked again (plays without its styles) |

## Other bad days

| Run | What happened | Result |
|---|---|---|
| No Workers, phone | plays at 9.19 s, plays without its styles, longest blank 0.8 s, longest freeze 0.7 s | FAIL |
