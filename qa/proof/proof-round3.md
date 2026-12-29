# Proof that the game is really being played

Started 2026-12-29T12:09:52.867Z, against http://localhost:5219/. 38 pass, 0 fail, 0 not run.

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
| phone touch, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:33 with 56; tries home 3:40 with 33; thrash lost 0:51 with 8; rest lost 2:50 with 8 |
| phone touch, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:32 with 33; tries home 3:49 with 24; thrash lost 0:54 with 9; rest lost 2:41 with 8 |
| laptop mouse, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:27 with 49; tries home 3:45 with 26; thrash lost 1:23 with 8; rest lost 2:51 with 9 |
| laptop mouse, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:34 with 47; tries home 3:47 with 24; thrash lost 0:49 with 11; rest lost 2:51 with 9 |
| laptop keys, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:25 with 33; tries home 3:33 with 30; thrash lost 1:21 with 9; rest lost 2:41 with 8 |
| laptop keys, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:26 with 44; tries home 3:34 with 33; thrash lost 0:58 with 9; rest lost 2:51 with 7 |

## c. Losing is earned and visible

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 46 for skilled (38 fewer); lost 0:51 with 8, 0 hits, 16 fell |
| phone touch, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:50 with 8, 19 aboard at 1:00, hit 9 times (geese, tower, arch, cell, dragon), 18 fell |
| phone touch, seed 1: every drop in the count has a cause on screen | PASS | 60 falls in 4 runs, 0 drops with no cause |
| phone touch, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 45 for skilled (36 fewer); lost 0:54 with 9, 0 hits, 15 fell |
| phone touch, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:41 with 8, 21 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 19 fell |
| phone touch, seed 2: every drop in the count has a cause on screen | PASS | 100 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 10 aboard against 37 for skilled (27 fewer); lost 1:23 with 8, 4 hits, 21 fell |
| laptop mouse, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:51 with 9, 20 aboard at 1:00, hit 9 times (geese, tower, arch, cell, dragon), 18 fell |
| laptop mouse, seed 1: every drop in the count has a cause on screen | PASS | 90 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 36 for skilled (25 fewer); lost 0:49 with 11, 1 hits, 15 fell |
| laptop mouse, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:51 with 9, 21 aboard at 1:00, hit 9 times (geese, tower, arch, cell, dragon), 18 fell |
| laptop mouse, seed 2: every drop in the count has a cause on screen | PASS | 104 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 13 aboard against 37 for skilled (24 fewer); lost 1:21 with 9, 4 hits, 19 fell |
| laptop keys, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:41 with 8, 21 aboard at 1:00, hit 8 times (geese, tower, arch, cell, dragon), 19 fell |
| laptop keys, seed 1: every drop in the count has a cause on screen | PASS | 102 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 37 for skilled (28 fewer); lost 0:58 with 9, 2 hits, 16 fell |
| laptop keys, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:51 with 7, 22 aboard at 1:00, hit 9 times (geese, tower, arch, cell, dragon), 20 fell |
| laptop keys, seed 2: every drop in the count has a cause on screen | PASS | 106 falls in 4 runs, 0 drops with no cause |

## Every run

| Run | Ended | At | Aboard | Aboard at 1:00 | Hits | Fell | Caught | Drops with no cause |
|---|---|---|---|---|---|---|---|---|
| skilled, phone touch, seed 1 | home | 3:33 | 56 | 46 | 3 | 10 | 42 | 0 |
| tries, phone touch, seed 1 | home | 3:40 | 33 | 27 | 3 | 16 | 25 | 0 |
| thrash, phone touch, seed 1 | lost | 0:51 | 8 | - | 0 | 16 | 0 | 0 |
| rest, phone touch, seed 1 | lost | 2:50 | 8 | 19 | 9 | 18 | 2 | 0 |
| skilled, laptop mouse, seed 1 | home | 3:27 | 49 | 37 | 4 | 25 | 50 | 0 |
| tries, laptop mouse, seed 1 | home | 3:45 | 26 | 32 | 4 | 26 | 28 | 0 |
| thrash, laptop mouse, seed 1 | lost | 1:23 | 8 | 10 | 4 | 21 | 5 | 0 |
| rest, laptop mouse, seed 1 | lost | 2:51 | 9 | 20 | 9 | 18 | 3 | 0 |
| skilled, laptop keys, seed 1 | home | 3:25 | 33 | 37 | 6 | 27 | 36 | 0 |
| tries, laptop keys, seed 1 | home | 3:33 | 30 | 27 | 11 | 37 | 43 | 0 |
| thrash, laptop keys, seed 1 | lost | 1:21 | 9 | 13 | 4 | 19 | 5 | 0 |
| rest, laptop keys, seed 1 | lost | 2:41 | 8 | 21 | 8 | 19 | 3 | 0 |
| skilled, phone touch, seed 2 | home | 3:32 | 33 | 45 | 5 | 30 | 39 | 0 |
| tries, phone touch, seed 2 | home | 3:49 | 24 | 19 | 8 | 36 | 36 | 0 |
| thrash, phone touch, seed 2 | lost | 0:54 | 9 | - | 0 | 15 | 0 | 0 |
| rest, phone touch, seed 2 | lost | 2:41 | 8 | 21 | 8 | 19 | 3 | 0 |
| skilled, laptop mouse, seed 2 | home | 3:34 | 47 | 36 | 9 | 33 | 56 | 0 |
| tries, laptop mouse, seed 2 | home | 3:47 | 24 | 16 | 7 | 38 | 38 | 0 |
| thrash, laptop mouse, seed 2 | lost | 0:49 | 11 | - | 1 | 15 | 2 | 0 |
| rest, laptop mouse, seed 2 | lost | 2:51 | 9 | 21 | 9 | 18 | 3 | 0 |
| skilled, laptop keys, seed 2 | home | 3:26 | 44 | 37 | 8 | 33 | 53 | 0 |
| tries, laptop keys, seed 2 | home | 3:34 | 33 | 23 | 10 | 37 | 46 | 0 |
| thrash, laptop keys, seed 2 | lost | 0:58 | 9 | - | 2 | 16 | 1 | 0 |
| rest, laptop keys, seed 2 | lost | 2:51 | 7 | 22 | 9 | 20 | 3 | 0 |

## Why each loss happened, in order

Time on the game clock, what took people, how many, and how many were aboard after. "slid" means the hill was leaning hard or someone was hanging off the rim just before.

**thrash, phone touch, seed 1**, lost at 0:51 with 8: 0:07 the hill tearing loose -16 (24); 0:11 slid -8 (16); 0:22 slid -1 (15); 0:27 slid -4 (11); 0:38 slid -3 (8)

**rest, phone touch, seed 1**, lost at 2:50 with 8: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -4 (20); 0:53 hit tower -1 (19); 1:06 hit arch -2 (18); 1:11 hit tower -3 (16); 1:43 hit cell -2 (14); 2:09 hit cell -1 (13); 2:15 hit cell -1 (12); 2:28 hit dragon -2 (10); 2:38 hit dragon -2 (8)

**thrash, laptop mouse, seed 1**, lost at 1:23 with 8: 0:07 the hill tearing loose -16 (24); 0:11 slid -6 (18); 0:20 slid -2 (16); 0:24 slid -1 (17); 0:27 slid -1 (16); 0:31 slid -1 (16); 0:33 hit geese -3 (13); 0:43 slid -1 (12); 0:50 slid -2 (11); 0:56 slid -1 (10); 0:59 hit tower -1 (10); 1:09 slid -1 (9); 1:09 hit arch -1 (8)

**rest, laptop mouse, seed 1**, lost at 2:51 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -4 (20); 0:51 hit tower -1 (19); 1:06 hit arch -2 (19); 1:11 hit tower -3 (17); 1:44 hit cell -2 (15); 2:09 hit cell -1 (14); 2:16 hit cell -1 (13); 2:28 hit dragon -2 (11); 2:39 hit dragon -2 (9)

**thrash, laptop keys, seed 1**, lost at 1:21 with 9: 0:06 the hill tearing loose -16 (24); 0:11 slid -3 (21); 0:17 slid -1 (20); 0:22 slid -2 (18); 0:27 slid -2 (16); 0:31 slid -1 (15); 0:33 hit geese -3 (12); 0:39 slid -1 (11); 0:47 slid -1 (12); 0:55 slid -1 (13); 1:02 hit tower -1 (12); 1:05 slid -1 (11); 1:07 hit tower -2 (9)

**rest, laptop keys, seed 1**, lost at 2:41 with 8: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:51 hit tower -1 (20); 1:06 hit arch -2 (21); 1:11 hit tower -4 (17); 1:44 hit cell -2 (15); 2:09 hit cell -2 (13); 2:16 hit cell -3 (10); 2:28 hit dragon -2 (8)

**thrash, phone touch, seed 2**, lost at 0:54 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -8 (16); 0:23 slid -2 (14); 0:29 slid -1 (13); 0:35 slid -1 (12); 0:38 slid -1 (11); 0:41 slid -2 (9)

**rest, phone touch, seed 2**, lost at 2:41 with 8: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:51 hit tower -1 (21); 1:06 hit arch -2 (20); 1:11 hit tower -3 (18); 1:43 hit cell -1 (18); 2:09 hit cell -6 (12); 2:15 hit cell -2 (10); 2:28 hit dragon -2 (8)

**thrash, laptop mouse, seed 2**, lost at 0:49 with 11: 0:07 the hill tearing loose -16 (24); 0:12 slid -2 (22); 0:15 slid -6 (16); 0:28 slid -1 (15); 0:31 slid -3 (12); 0:33 hit geese -2 (10); 0:36 slid -1 (9)

**rest, laptop mouse, seed 2**, lost at 2:51 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (21); 0:51 hit tower -1 (20); 1:06 hit arch -2 (20); 1:11 hit tower -3 (18); 1:43 hit cell -1 (17); 2:09 hit cell -1 (16); 2:15 hit cell -2 (14); 2:28 hit dragon -2 (12); 2:38 hit dragon -3 (9)

**thrash, laptop keys, seed 2**, lost at 0:58 with 9: 0:06 the hill tearing loose -16 (24); 0:12 slid -5 (19); 0:21 slid -4 (16); 0:33 slid -1 (15); 0:33 hit geese -4 (11); 0:39 slid -1 (10); 0:45 slid -1 (9)

**rest, laptop keys, seed 2**, lost at 2:51 with 7: 0:06 the hill tearing loose -16 (24); 0:33 hit geese -2 (22); 0:51 hit tower -1 (21); 1:06 hit arch -2 (21); 1:11 hit tower -3 (19); 1:44 hit cell -2 (17); 2:09 hit cell -4 (13); 2:15 hit cell -1 (12); 2:28 hit dragon -2 (10); 2:38 hit dragon -3 (7)

## Page errors seen

None.
