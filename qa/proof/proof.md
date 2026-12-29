# Proof that the game is really being played

Started 2026-12-29T09:44:14.196Z, against http://localhost:5218/ (frozen public release). 52 pass, 0 fail, 0 not run.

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
| phone touch, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:28 with 54; tries home 3:41 with 22; thrash lost 0:34 with 9; rest lost 2:55 with 9 |
| phone touch, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:27 with 42; tries home 3:49 with 17; thrash lost 0:33 with 9; rest lost 3:03 with 9 |
| phone touch, seed 3: a run can end home and a run can end lost | PASS | skilled home 3:27 with 51; tries home 3:40 with 25; thrash lost 0:33 with 9; rest lost 3:03 with 9 |
| laptop mouse, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:28 with 53; tries home 3:34 with 23; thrash lost 0:33 with 9; rest lost 2:55 with 9 |
| laptop mouse, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:27 with 49; tries home 3:41 with 32; thrash lost 1:02 with 9; rest lost 2:55 with 9 |
| laptop mouse, seed 3: a run can end home and a run can end lost | PASS | skilled home 3:26 with 42; tries home 3:40 with 15; thrash lost 0:38 with 9; rest lost 2:55 with 9 |
| laptop keys, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:34 with 38; tries home 3:31 with 24; thrash lost 0:41 with 9; rest lost 2:55 with 9 |
| laptop keys, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:35 with 28; tries home 3:35 with 22; thrash lost 0:44 with 9; rest lost 2:55 with 9 |
| laptop keys, seed 3: a run can end home and a run can end lost | PASS | skilled home 3:28 with 30; tries home 3:31 with 17; thrash lost 0:44 with 9; rest lost 2:48 with 9 |

## c. Losing is earned and visible

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 38 for skilled (29 fewer); lost 0:34 with 9, 1 hits, 16 fell |
| phone touch, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 18 aboard at 1:00, hit 11 times (geese, tower, arch, cell, dragon), 31 fell |
| phone touch, seed 1: every drop in the count has a cause on screen | PASS | 108 falls in 4 runs, 0 drops with no cause |
| phone touch, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 38 for skilled (29 fewer); lost 0:33 with 9, 1 hits, 19 fell |
| phone touch, seed 2: a resting hand is hit by visible things and loses | PASS | lost 3:03 with 9, 17 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 33 fell |
| phone touch, seed 2: every drop in the count has a cause on screen | PASS | 119 falls in 4 runs, 0 drops with no cause |
| phone touch, seed 3: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 38 for skilled (29 fewer); lost 0:33 with 9, 1 hits, 18 fell |
| phone touch, seed 3: a resting hand is hit by visible things and loses | PASS | lost 3:03 with 9, 18 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 34 fell |
| phone touch, seed 3: every drop in the count has a cause on screen | PASS | 117 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 38 for skilled (29 fewer); lost 0:33 with 9, 1 hits, 17 fell |
| laptop mouse, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 18 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 34 fell |
| laptop mouse, seed 1: every drop in the count has a cause on screen | PASS | 140 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 9 aboard against 38 for skilled (29 fewer); lost 1:02 with 9, 3 hits, 20 fell |
| laptop mouse, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 17 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 35 fell |
| laptop mouse, seed 2: every drop in the count has a cause on screen | PASS | 106 falls in 4 runs, 0 drops with no cause |
| laptop mouse, seed 3: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 38 for skilled (29 fewer); lost 0:38 with 9, 1 hits, 18 fell |
| laptop mouse, seed 3: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 17 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 36 fell |
| laptop mouse, seed 3: every drop in the count has a cause on screen | PASS | 129 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 26 for skilled (17 fewer); lost 0:41 with 9, 1 hits, 18 fell |
| laptop keys, seed 1: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 18 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 34 fell |
| laptop keys, seed 1: every drop in the count has a cause on screen | PASS | 122 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 23 for skilled (14 fewer); lost 0:44 with 9, 2 hits, 19 fell |
| laptop keys, seed 2: a resting hand is hit by visible things and loses | PASS | lost 2:55 with 9, 17 aboard at 1:00, hit 12 times (geese, tower, arch, cell, dragon), 34 fell |
| laptop keys, seed 2: every drop in the count has a cause on screen | PASS | 148 falls in 4 runs, 0 drops with no cause |
| laptop keys, seed 3: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 22 for skilled (13 fewer); lost 0:44 with 9, 2 hits, 20 fell |
| laptop keys, seed 3: a resting hand is hit by visible things and loses | PASS | lost 2:48 with 9, 17 aboard at 1:00, hit 11 times (geese, tower, arch, cell, dragon), 34 fell |
| laptop keys, seed 3: every drop in the count has a cause on screen | PASS | 125 falls in 4 runs, 0 drops with no cause |

## d. The real judges' recorded hands

| Check | Result | Numbers |
|---|---|---|
| judge a1's recorded hands (resting finger) lose | PASS | lost 1:15 with 9, 14 aboard at 1:00, 4 hits, 20 fell, 5 caught; 21 recorded commands, last one repeated 0 times; 0 drops with no cause |
| judge a2's recorded hands (thrasher) lose | PASS | lost 0:53 with 9, - aboard at 1:00, 0 hits, 15 fell, 0 caught; 5 recorded commands, last one repeated 0 times; 0 drops with no cause |

## Every run

| Run | Ended | At | Aboard | Aboard at 1:00 | Hits | Fell | Caught | Drops with no cause |
|---|---|---|---|---|---|---|---|---|
| replay a1, phone touch, seed 1 | lost | 1:15 | 9 | 14 | 4 | 20 | 5 | 0 |
| replay a2, phone touch, seed 1 | lost | 0:53 | 9 | - | 0 | 15 | 0 | 0 |
| skilled, phone touch, seed 1 | home | 3:28 | 54 | 38 | 4 | 17 | 47 | 0 |
| tries, phone touch, seed 1 | home | 3:41 | 22 | 22 | 9 | 44 | 42 | 0 |
| thrash, phone touch, seed 1 | lost | 0:34 | 9 | - | 1 | 16 | 1 | 0 |
| rest, phone touch, seed 1 | lost | 2:55 | 9 | 18 | 11 | 31 | 16 | 0 |
| skilled, laptop mouse, seed 1 | home | 3:28 | 53 | 38 | 6 | 29 | 58 | 0 |
| tries, laptop mouse, seed 1 | home | 3:34 | 23 | 17 | 10 | 60 | 59 | 0 |
| thrash, laptop mouse, seed 1 | lost | 0:33 | 9 | - | 1 | 17 | 2 | 0 |
| rest, laptop mouse, seed 1 | lost | 2:55 | 9 | 18 | 12 | 34 | 17 | 0 |
| skilled, laptop keys, seed 1 | home | 3:34 | 38 | 26 | 10 | 31 | 45 | 0 |
| tries, laptop keys, seed 1 | home | 3:31 | 24 | 26 | 9 | 39 | 39 | 0 |
| thrash, laptop keys, seed 1 | lost | 0:41 | 9 | - | 1 | 18 | 2 | 0 |
| rest, laptop keys, seed 1 | lost | 2:55 | 9 | 18 | 12 | 34 | 18 | 0 |
| skilled, phone touch, seed 2 | home | 3:27 | 42 | 38 | 5 | 21 | 39 | 0 |
| tries, phone touch, seed 2 | home | 3:49 | 17 | 25 | 11 | 46 | 39 | 0 |
| thrash, phone touch, seed 2 | lost | 0:33 | 9 | - | 1 | 19 | 1 | 0 |
| rest, phone touch, seed 2 | lost | 3:03 | 9 | 17 | 12 | 33 | 17 | 0 |
| skilled, laptop mouse, seed 2 | home | 3:27 | 49 | 38 | 5 | 19 | 44 | 0 |
| tries, laptop mouse, seed 2 | home | 3:41 | 32 | 26 | 7 | 32 | 40 | 0 |
| thrash, laptop mouse, seed 2 | lost | 1:02 | 9 | 9 | 3 | 20 | 4 | 0 |
| rest, laptop mouse, seed 2 | lost | 2:55 | 9 | 17 | 12 | 35 | 17 | 0 |
| skilled, laptop keys, seed 2 | home | 3:35 | 28 | 23 | 14 | 48 | 52 | 0 |
| tries, laptop keys, seed 2 | home | 3:35 | 22 | 26 | 13 | 47 | 45 | 0 |
| thrash, laptop keys, seed 2 | lost | 0:44 | 9 | - | 2 | 19 | 1 | 0 |
| rest, laptop keys, seed 2 | lost | 2:55 | 9 | 17 | 12 | 34 | 17 | 0 |
| skilled, phone touch, seed 3 | home | 3:27 | 51 | 38 | 5 | 23 | 50 | 0 |
| tries, phone touch, seed 3 | home | 3:40 | 25 | 25 | 9 | 42 | 43 | 0 |
| thrash, phone touch, seed 3 | lost | 0:33 | 9 | - | 1 | 18 | 0 | 0 |
| rest, phone touch, seed 3 | lost | 3:03 | 9 | 18 | 12 | 34 | 17 | 0 |
| skilled, laptop mouse, seed 3 | home | 3:26 | 42 | 38 | 5 | 24 | 42 | 0 |
| tries, laptop mouse, seed 3 | home | 3:40 | 15 | 25 | 8 | 51 | 42 | 0 |
| thrash, laptop mouse, seed 3 | lost | 0:38 | 9 | - | 1 | 18 | 3 | 0 |
| rest, laptop mouse, seed 3 | lost | 2:55 | 9 | 17 | 12 | 36 | 19 | 0 |
| skilled, laptop keys, seed 3 | home | 3:28 | 30 | 22 | 9 | 33 | 39 | 0 |
| tries, laptop keys, seed 3 | home | 3:31 | 17 | 27 | 9 | 38 | 31 | 0 |
| thrash, laptop keys, seed 3 | lost | 0:44 | 9 | - | 2 | 20 | 2 | 0 |
| rest, laptop keys, seed 3 | lost | 2:48 | 9 | 17 | 11 | 34 | 18 | 0 |

## Why each loss happened, in order

Time on the game clock, what took people, how many, and how many were aboard after. "slid" means the hill was leaning hard or someone was hanging off the rim just before.

**replay a1, phone touch, seed 1**, lost at 1:15 with 9: 0:10 the hill tearing loose -16 (24); 0:22 slid -4 (21); 0:30 slid -3 (18); 0:34 hit geese -4 (14); 0:47 slid -1 (15); 0:57 slid -1 (16); 0:57 hit tower -2 (14); 1:06 hit tower -3 (11); 1:15 hit tower -2 (9)

**replay a2, phone touch, seed 1**, lost at 0:53 with 9: 0:06 the hill tearing loose -16 (24); 0:13 slid -5 (19); 0:16 slid -2 (17); 0:29 slid -2 (15); 0:46 slid -1 (14); 0:52 slid -5 (9)

**thrash, phone touch, seed 1**, lost at 0:34 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -6 (19); 0:21 slid -2 (17); 0:24 slid -4 (13); 0:31 hit geese -4 (9)

**rest, phone touch, seed 1**, lost at 2:55 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -3 (18); 0:51 hit tower -2 (16); 1:06 hit arch -3 (17); 1:23 hit arch -3 (17); 1:42 hit cell -2 (19); 1:54 hit cell -3 (16); 2:14 hit cell -3 (15); 2:27 hit dragon -3 (14); 2:38 hit dragon -2 (12); 2:52 hit geese -3 (9)

**thrash, laptop mouse, seed 1**, lost at 0:33 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -8 (17); 0:25 slid -3 (14); 0:29 slid -2 (12); 0:31 hit geese -3 (9)

**rest, laptop mouse, seed 1**, lost at 2:55 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:42 hit geese -3 (18); 0:52 hit tower -2 (16); 1:07 hit arch -3 (19); 1:23 hit arch -3 (18); 1:42 hit cell -1 (21); 1:54 hit cell -2 (19); 2:14 hit cell -3 (18); 2:27 hit dragon -3 (17); 2:38 hit dragon -2 (15); 2:45 hit dragon -3 (12); 2:53 hit geese -4 (9)

**thrash, laptop keys, seed 1**, lost at 0:41 with 9: 0:06 the hill tearing loose -16 (24); 0:11 slid -9 (17); 0:25 slid -2 (15); 0:29 slid -1 (14); 0:31 hit geese -4 (10); 0:39 slid -1 (9)

**rest, laptop keys, seed 1**, lost at 2:55 with 9: 0:06 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -3 (18); 0:51 hit tower -2 (16); 1:06 hit arch -3 (19); 1:23 hit arch -3 (18); 1:42 hit cell -1 (21); 1:54 hit cell -3 (18); 2:14 hit cell -3 (18); 2:27 hit dragon -3 (17); 2:38 hit dragon -2 (15); 2:45 hit dragon -3 (12); 2:53 hit geese -4 (9)

**thrash, phone touch, seed 2**, lost at 0:33 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -6 (18); 0:17 slid -2 (17); 0:21 slid -1 (16); 0:26 slid -4 (12); 0:30 slid -1 (11); 0:31 hit geese -2 (9)

**rest, phone touch, seed 2**, lost at 3:03 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -4 (17); 0:51 hit tower -2 (15); 1:06 hit arch -3 (18); 1:23 hit arch -2 (18); 1:42 hit cell -2 (20); 1:54 hit cell -2 (18); 2:14 hit cell -2 (18); 2:27 hit dragon -3 (17); 2:38 hit dragon -2 (15); 2:52 hit geese -3 (12); 3:01 hit geese -4 (9)

**thrash, laptop mouse, seed 2**, lost at 1:02 with 9: 0:07 the hill tearing loose -16 (24); 0:12 slid -2 (22); 0:17 slid -1 (22); 0:20 slid -2 (20); 0:26 slid -4 (16); 0:31 hit geese -4 (12); 0:38 slid -1 (11); 0:51 slid -1 (10); 0:53 hit tower -3 (10); 1:00 slid -1 (9)

**rest, laptop mouse, seed 2**, lost at 2:55 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -4 (17); 0:51 hit tower -2 (16); 1:06 hit arch -3 (16); 1:23 hit arch -2 (18); 1:42 hit cell -2 (20); 1:55 hit cell -3 (17); 2:14 hit cell -2 (17); 2:27 hit dragon -3 (16); 2:38 hit dragon -2 (14); 2:45 hit dragon -3 (11); 2:53 hit geese -2 (9)

**thrash, laptop keys, seed 2**, lost at 0:44 with 9: 0:06 the hill tearing loose -16 (24); 0:12 slid -6 (19); 0:23 slid -1 (18); 0:27 slid -1 (17); 0:31 hit geese -5 (12); 0:38 slid -1 (11); 0:42 hit geese -2 (9)

**rest, laptop keys, seed 2**, lost at 2:55 with 9: 0:06 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -4 (17); 0:51 hit tower -2 (15); 1:06 hit arch -3 (16); 1:22 hit arch -2 (18); 1:42 hit cell -1 (21); 1:54 hit cell -3 (18); 2:14 hit cell -2 (18); 2:27 hit dragon -3 (17); 2:38 hit dragon -2 (15); 2:45 hit dragon -3 (12); 2:53 hit geese -3 (9)

**thrash, phone touch, seed 3**, lost at 0:33 with 9: 0:07 the hill tearing loose -16 (24); 0:10 slid -12 (12); 0:29 slid -2 (10); 0:31 hit geese -1 (9)

**rest, phone touch, seed 3**, lost at 3:03 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -4 (21); 0:41 hit geese -4 (17); 0:51 hit tower -1 (16); 1:06 hit arch -3 (17); 1:23 hit arch -2 (19); 1:42 hit cell -3 (20); 1:54 hit cell -1 (19); 2:14 hit cell -3 (18); 2:27 hit dragon -3 (17); 2:38 hit dragon -3 (14); 2:52 hit geese -4 (10); 3:01 hit geese -1 (9)

**thrash, laptop mouse, seed 3**, lost at 0:38 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -3 (21); 0:16 slid -9 (15); 0:31 hit geese -5 (10); 0:35 slid -1 (9)

**rest, laptop mouse, seed 3**, lost at 2:55 with 9: 0:07 the hill tearing loose -16 (24); 0:31 hit geese -5 (20); 0:42 hit geese -4 (16); 0:52 hit tower -1 (15); 1:06 hit arch -3 (16); 1:23 hit arch -2 (18); 1:42 hit cell -1 (21); 1:54 hit cell -5 (16); 2:14 hit cell -3 (17); 2:27 hit dragon -3 (16); 2:38 hit dragon -3 (13); 2:45 hit dragon -3 (10); 2:53 hit geese -2 (9)

**thrash, laptop keys, seed 3**, lost at 0:44 with 9: 0:06 the hill tearing loose -16 (24); 0:11 slid -4 (21); 0:18 slid -4 (17); 0:26 slid -3 (14); 0:31 hit geese -4 (10); 0:39 slid -1 (10); 0:42 hit geese -1 (9)

**rest, laptop keys, seed 3**, lost at 2:48 with 9: 0:06 the hill tearing loose -16 (24); 0:31 hit geese -5 (20); 0:41 hit geese -4 (16); 0:51 hit tower -1 (15); 1:06 hit arch -3 (16); 1:23 hit arch -2 (18); 1:42 hit cell -5 (17); 1:54 hit cell -2 (15); 2:14 hit cell -3 (15); 2:27 hit dragon -3 (14); 2:37 hit dragon -3 (11); 2:45 hit dragon -3 (9)

## Page errors seen

None.
