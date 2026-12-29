# Cold loads and broken connections

Run 2026-12-29T10:04:35.257Z against http://localhost:5218/ (/assets/main-C0gp-_8E.js), processor slowed 6 times, real clock, cache off, a new private context each time. Load average on this Mac during the run: 18 to 89, so times are far worse than on a quiet machine.

Pass means: the title answers a press, and the page is never blank or frozen for more than 12 s. For a file that never arrives, a friendly message the player can tap, which works once the file is back, also passes. Logs and a picture of every load: `qa/out/coldload/`.

## One file at a time goes wrong

| File | Dropped once | Never arrives | Stalls 20 s |
|---|---|---|---|
| main-C0gp-_8E.js | PASS: plays at 4.79 s | PASS: says "Tap to try again", tap works | PASS: plays at 15.17 s |
| modulepreload-polyfill-BnyTyFZV.js | PASS: plays at 4.69 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.52 s |
| rng-D3EMo49G.js | PASS: plays at 3.69 s | PASS: says "Tap to try again", tap works | PASS: plays at 15 s |
| hand-O_U3s6wu.js | PASS: plays at 4.24 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.33 s |
| save-3weiOClA.js | PASS: plays at 3.76 s | PASS: says "Tap to try again", tap works | PASS: plays at 13.99 s |
| preload-helper-DVGy2Y_0.js | PASS: plays at 5.18 s | PASS: says "Tap to try again", tap works | PASS: plays at 13.79 s |
| game-Cmv-jwCl.js | PASS: plays at 4.17 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.42 s |
| Dragon-1TQkj604.js | PASS: plays at 3.82 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.22 s |
| rig-Ki7cCu9t.js | PASS: plays at 3.52 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.68 s |
| build.worker-CfSK9BAT.js | PASS: plays at 6.34 s | PASS: plays at 13.17 s, without it | PASS: plays at 9 s |
| dragon-high.bin | PASS: plays at 4.11 s | PASS: plays at 11.16 s, without it | PASS: plays at 8.05 s |
| dragon-wing.webp | PASS: plays at 4.06 s | PASS: says "Tap to try again", tap works | PASS: plays at 14.42 s |
| Audio-B-5YHkGJ.js | PASS: plays at 3.52 s, never asked again | PASS: plays at 3.29 s, without it | PASS: plays at 5.72 s, never asked again |
| bank.worker-AwtkEU59.js | PASS: plays at 5.5 s, never asked again | PASS: plays at 5.2 s, without it | PASS: plays at 4 s, never asked again |
| Dragon-CzGwWw4c.js | PASS: plays at 4.16 s, never asked again | PASS: plays at 4.61 s, without it | PASS: plays at 4.04 s, never asked again |
| rig-CEeWcsYK.js | PASS: plays at 4.68 s, never asked again | PASS: plays at 3.83 s, without it | PASS: plays at 4.94 s, never asked again |
| dragon-low.bin | PASS: plays at 5 s | PASS: plays at 4.81 s, without it | PASS: plays at 3.74 s, never asked again |

## Other bad days

| Run | What happened | Result |
|---|---|---|
| Slow 3G (400 ms, 400 kbit/s), phone | plays at 40.74 s, longest blank 2.6 s, longest freeze 0.7 s | PASS |
| No Workers, phone | plays at 9.63 s, longest blank 0.9 s, longest freeze 0.7 s | PASS |
