# Proof that the game is really being played

Started 2026-12-29T13:19:51.473Z, against http://localhost:5219/. 38 pass, 0 fail, 0 not run.

A short rerun: only the checks listed here were run on this build. The full set is in proof.md.

Hands are CDP touch, mouse and key events through qa/session.mjs, the path the judges use. The clock is stepped. window.__game is only read: by the players to pick a move, and here to check what happened. Players are in tools/players.mjs.

## a. Input reaches the game

| Check | Result | Numbers |
|---|---|---|
| phone touch, turn right: input reaches the game and the hill answers | PASS | after 0.3 s stick x +0.992, bank +0.040 rad (cut -0.003); after 1.5 s moved +16.403 m sideways (cut +4.681 m); 19 events sent |
| phone touch, turn left: input reaches the game and the hill answers | PASS | after 0.3 s stick x -0.992, bank -0.046 rad (cut -0.003); after 1.5 s moved -7.696 m sideways (cut +4.681 m); 19 events sent |
| phone touch: with input cut nothing steers | PASS | right: 0 sent, 19 withheld, stick x 0, bank -0.003, moved +4.681 m; left: 0 sent, 19 withheld, stick x 0, bank -0.003, moved +4.681 m |
| phone touch: a press wakes the hill, and only if it arrives | PASS | phase "waking" after the press, "title" with it withheld |
| laptop mouse, turn right: input reaches the game and the hill answers | PASS | after 0.3 s stick x +0.997, bank +0.060 rad (cut -0.002); after 1.5 s moved +16.919 m sideways (cut +4.419 m); 12 events sent |
| laptop mouse, turn left: input reaches the game and the hill answers | PASS | after 0.3 s stick x -0.997, bank -0.065 rad (cut -0.002); after 1.5 s moved -8.740 m sideways (cut +4.419 m); 12 events sent |
| laptop mouse: with input cut nothing steers | PASS | right: 0 sent, 12 withheld, stick x 0, bank -0.002, moved +4.419 m; left: 0 sent, 12 withheld, stick x 0, bank -0.002, moved +4.419 m |
| laptop mouse: a press wakes the hill, and only if it arrives | PASS | phase "waking" after the press, "title" with it withheld |
| laptop keys, turn right: input reaches the game and the hill answers | PASS | after 0.3 s stick x +0.347, bank +0.094 rad (cut -0.001); after 1.5 s moved +18.208 m sideways (cut +4.922 m); 4 events sent |
| laptop keys, turn left: input reaches the game and the hill answers | PASS | after 0.3 s stick x -0.347, bank -0.099 rad (cut -0.001); after 1.5 s moved -9.208 m sideways (cut +4.922 m); 4 events sent |
| laptop keys: with input cut nothing steers | PASS | right: 0 sent, 4 withheld, stick x 0, bank -0.001, moved +4.922 m; left: 0 sent, 4 withheld, stick x 0, bank -0.001, moved +4.922 m |
| laptop keys: a press wakes the hill, and only if it arrives | PASS | phase "waking" after the press, "title" with it withheld |
| phone: the judges' own commands (qa/pad.mjs) reach the game | PASS | phase "play" after press and 10 s; then stick x 1.00, moved 14.7 m to the right in 1.5 s |
| laptop: the judges' own commands (qa/pad.mjs) reach the game | PASS | phase "play" after press and 10 s; then stick x 1.00, moved 14.7 m to the right in 1.5 s |

## b. A run can end home and can end lost

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: a run can end home and a run can end lost | PASS | skilled home 2:46 with 55; tries home 2:59 with 18; thrash lost 0:55 with 8; rest lost 2:28 with 7 |
| phone touch, seed 2: a run can end home and a run can end lost | PASS | skilled home 2:48 with 45; tries home 2:50 with 36; thrash lost 0:59 with 6; rest lost 2:22 with 9 |
| laptop mouse, seed 1: a run can end home and a run can end lost | PASS | skilled home 2:46 with 53; tries home 2:57 with 24; thrash lost 1:10 with 9; rest lost 2:23 with 9 |
| laptop mouse, seed 2: a run can end home and a run can end lost | PASS | skilled home 2:45 with 43; tries home 3:00 with 26; thrash lost 1:17 with 7; rest lost 2:24 with 9 |
| laptop keys, seed 1: a run can end home and a run can end lost | PASS | skilled home 2:44 with 35; tries home 2:52 with 28; thrash lost 1:23 with 9; rest lost 2:28 with 7 |
| laptop keys, seed 2: a run can end home and a run can end lost | PASS | skilled home 2:47 with 37; tries home 2:53 with 33; thrash lost 1:19 with 7; rest lost 2:28 with 8 |

## c. Losing is earned and visible

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 44 for skilled (36 fewer); lost 0:55 with 8, 1 hits, 17 fell |
| phone touch, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:28 with 7, 20 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 20 fell |
| phone touch, seed 1: every drop in the count has a cause on screen | PASS | 75 falls in 4 runs, 0 drops with no cause |
| phone touch, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 44 for skilled (38 fewer); lost 0:59 with 6, 1 hits, 18 fell |
| phone touch, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:22 with 9, 21 aboard at 1:00, hit 7 times (geese, tower, arch, cell, dragon), 17 fell |
| phone touch, seed 2: every drop in the count has a cause on screen | PASS | 70 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 9 aboard against 44 for skilled (35 fewer); lost 1:10 with 9, 2 hits, 18 fell |
| laptop mouse, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:23 with 9, 20 aboard at 1:00, hit 7 times (geese, tower, arch, cell, dragon), 18 fell |
| laptop mouse, seed 1: every drop in the count has a cause on screen | PASS | 78 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 11 aboard against 45 for skilled (34 fewer); lost 1:17 with 7, 3 hits, 20 fell |
| laptop mouse, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:24 with 9, 21 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 17 fell |
| laptop mouse, seed 2: every drop in the count has a cause on screen | PASS | 95 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 13 aboard against 37 for skilled (24 fewer); lost 1:23 with 9, 5 hits, 22 fell |
| laptop keys, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:28 with 7, 21 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 20 fell |
| laptop keys, seed 1: every drop in the count has a cause on screen | PASS | 87 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 12 aboard against 39 for skilled (27 fewer); lost 1:19 with 7, 4 hits, 20 fell |
| laptop keys, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:28 with 8, 22 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 20 fell |
| laptop keys, seed 2: every drop in the count has a cause on screen | PASS | 83 falls in 4 runs, 0 drops with no cause |

## Every run

| Run | Ended | At | Aboard | Aboard at 1:00 | Hits | Fell | Caught | Drops with no cause |
|---|---|---|---|---|---|---|---|---|
| skilled, phone touch, seed 1 | home | 2:46 | 55 | 44 | 2 | 12 | 43 | 0 |
| tries, phone touch, seed 1 | home | 2:59 | 18 | 30 | 4 | 26 | 20 | 0 |
| thrash, phone touch, seed 1 | lost | 0:55 | 8 | - | 1 | 17 | 1 | 0 |
| rest, phone touch, seed 1 | lost | 2:28 | 7 | 20 | 8 | 20 | 3 | 0 |
| skilled, laptop mouse, seed 1 | home | 2:46 | 53 | 44 | 2 | 12 | 41 | 0 |
| tries, laptop mouse, seed 1 | home | 2:57 | 24 | 33 | 4 | 30 | 30 | 0 |
| thrash, laptop mouse, seed 1 | lost | 1:10 | 9 | 9 | 2 | 18 | 3 | 0 |
| rest, laptop mouse, seed 1 | lost | 2:23 | 9 | 20 | 7 | 18 | 3 | 0 |
| skilled, laptop keys, seed 1 | home | 2:44 | 35 | 37 | 7 | 22 | 33 | 0 |
| tries, laptop keys, seed 1 | home | 2:52 | 28 | 26 | 7 | 23 | 27 | 0 |
| thrash, laptop keys, seed 1 | lost | 1:23 | 9 | 13 | 5 | 22 | 6 | 0 |
| rest, laptop keys, seed 1 | lost | 2:28 | 7 | 21 | 8 | 20 | 3 | 0 |
| skilled, phone touch, seed 2 | home | 2:48 | 45 | 44 | 2 | 13 | 34 | 0 |
| tries, phone touch, seed 2 | home | 2:50 | 36 | 37 | 4 | 22 | 34 | 0 |
| thrash, phone touch, seed 2 | lost | 0:59 | 6 | - | 1 | 18 | 1 | 0 |
| rest, phone touch, seed 2 | lost | 2:22 | 9 | 21 | 7 | 17 | 2 | 0 |
| skilled, laptop mouse, seed 2 | home | 2:45 | 43 | 45 | 5 | 27 | 46 | 0 |
| tries, laptop mouse, seed 2 | home | 3:00 | 26 | 29 | 8 | 31 | 33 | 0 |
| thrash, laptop mouse, seed 2 | lost | 1:17 | 7 | 11 | 3 | 20 | 2 | 0 |
| rest, laptop mouse, seed 2 | lost | 2:24 | 9 | 21 | 8 | 17 | 2 | 0 |
| skilled, laptop keys, seed 2 | home | 2:47 | 37 | 39 | 6 | 29 | 42 | 0 |
| tries, laptop keys, seed 2 | home | 2:53 | 33 | 28 | 5 | 14 | 23 | 0 |
| thrash, laptop keys, seed 2 | lost | 1:19 | 7 | 12 | 4 | 20 | 3 | 0 |
| rest, laptop keys, seed 2 | lost | 2:28 | 8 | 22 | 8 | 20 | 4 | 0 |

## Why each loss happened, in order

Time on the game clock, what took people, how many, and how many were aboard after. "slid" means the hill was leaning hard or someone was hanging off the rim just before.

**thrash, phone touch, seed 1**, lost at 0:55 with 8: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:39 slid -10 (11); 0:43 slid -4 (8)

**rest, phone touch, seed 1**, lost at 2:28 with 7: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:51 hit tower -1 (20); 1:00 scraped the rock -1 (19); 1:04 hit arch -2 (17); 1:08 hit tower -3 (17); 1:13 slid -1 (16); 1:29 hit cell -1 (15); 2:00 hit dragon -3 (12); 2:11 hit dragon -2 (10); 2:17 hit geese -3 (7)

**thrash, laptop mouse, seed 1**, lost at 1:10 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:39 slid -7 (14); 0:43 slid -4 (13); 0:51 slid -4 (9)

**rest, laptop mouse, seed 1**, lost at 2:23 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:51 hit tower -1 (20); 1:00 scraped the rock -1 (19); 1:04 hit arch -2 (17); 1:09 hit tower -3 (17); 1:13 slid -1 (16); 1:29 hit cell -2 (14); 2:00 hit dragon -3 (11); 2:11 hit dragon -2 (9)

**thrash, laptop keys, seed 1**, lost at 1:23 with 9: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:39 slid -10 (11); 0:44 slid -3 (9); 1:01 slid -1 (12); 1:03 hit tower -1 (11); 1:06 slid -1 (10); 1:13 slid -1 (10); 1:17 hit tower -1 (9)

**rest, laptop keys, seed 1**, lost at 2:28 with 7: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:50 hit tower -1 (20); 1:00 scraped the rock -1 (20); 1:04 hit arch -2 (18); 1:09 hit tower -3 (17); 1:14 scraped the rock -1 (16); 1:28 hit cell -1 (15); 2:00 hit dragon -3 (12); 2:11 hit dragon -2 (10); 2:17 hit geese -3 (7)

**thrash, phone touch, seed 2**, lost at 0:59 with 6: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:39 slid -16 (6)

**rest, phone touch, seed 2**, lost at 2:22 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:50 hit tower -1 (21); 1:00 scraped the rock -1 (20); 1:04 hit arch -2 (18); 1:09 hit tower -3 (17); 1:13 scraped the rock -1 (16); 1:29 hit cell -1 (15); 2:00 hit dragon -3 (12); 2:11 hit dragon -3 (9)

**thrash, laptop mouse, seed 2**, lost at 1:17 with 7: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:39 slid -5 (17); 0:43 slid -5 (13); 0:52 slid -3 (12); 0:59 slid -2 (10); 1:04 hit tower -3 (7)

**rest, laptop mouse, seed 2**, lost at 2:24 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:51 hit tower -1 (21); 1:00 scraped the rock -1 (20); 1:04 hit arch -2 (18); 1:09 hit tower -3 (17); 1:13 slid -1 (16); 1:29 hit cell -1 (15); 2:00 hit dragon -3 (12); 2:11 hit dragon -3 (9)

**thrash, laptop keys, seed 2**, lost at 1:19 with 7: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:39 slid -8 (14); 0:45 slid -1 (14); 0:48 slid -1 (13); 0:52 slid -2 (13); 0:58 slid -1 (12); 1:00 hit tower -2 (10); 1:09 slid -1 (9); 1:10 hit arch -2 (7)

**rest, laptop keys, seed 2**, lost at 2:28 with 8: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:50 hit tower -1 (21); 1:00 scraped the rock -1 (21); 1:04 hit arch -2 (19); 1:09 hit tower -3 (19); 1:13 scraped the rock -1 (18); 1:29 hit cell -1 (17); 2:00 hit dragon -3 (14); 2:11 hit dragon -3 (11); 2:17 hit geese -3 (8)

## Page errors seen

None.
