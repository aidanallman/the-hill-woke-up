# Proof that the game is really being played

Started 2026-12-29T11:06:40.835Z, against http://localhost:5219/ (what is public now). 10 pass, 0 fail, 0 not run.

A short rerun: only the checks listed here were run on this build. The full set is in proof.md.

Hands are CDP touch, mouse and key events through qa/session.mjs, the path the judges use. The clock is stepped. window.__game is only read: by the players to pick a move, and here to check what happened. Players are in tools/players.mjs.

## b. A run can end home and can end lost

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: a run can end home and a run can end lost | PASS | skilled home 3:37 with 49; tries home 3:43 with 26; thrash lost 0:41 with 9; rest lost 3:07 with 9 |
| phone touch, seed 2: a run can end home and a run can end lost | PASS | skilled home 3:34 with 51; tries home 3:46 with 19; thrash lost 0:40 with 9; rest lost 3:07 with 9 |

## c. Losing is earned and visible

| Check | Result | Numbers |
|---|---|---|
| phone touch, seed 1: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 43 for skilled (34 fewer); lost 0:41 with 9, 1 hits, 18 fell |
| phone touch, seed 1: a resting hand is hit by visible things and loses | PASS | lost 3:07 with 9, 20 aboard at 1:00, hit 11 times (geese, tower, arch, cell, dragon), 32 fell |
| phone touch, seed 1: every drop in the count has a cause on screen | PASS | 116 falls in 4 runs, 0 drops with no cause |
| phone touch, seed 2: thrashing is clearly losing by 1:00 and loses | PASS | at 1:00 already over aboard against 43 for skilled (34 fewer); lost 0:40 with 9, 1 hits, 17 fell |
| phone touch, seed 2: a resting hand is hit by visible things and loses | PASS | lost 3:07 with 9, 22 aboard at 1:00, hit 11 times (geese, tower, arch, cell, dragon), 36 fell |
| phone touch, seed 2: every drop in the count has a cause on screen | PASS | 133 falls in 4 runs, 0 drops with no cause |

## d. The real judges' recorded hands

| Check | Result | Numbers |
|---|---|---|
| judge a1's recorded hands (resting finger) lose | PASS | lost 1:30 with 9, 14 aboard at 1:00, 4 hits, 23 fell, 7 caught; 21 recorded commands, last one repeated 0 times; 0 drops with no cause |
| judge a2's recorded hands (thrasher) lose | PASS | lost 1:05 with 8, 13 aboard at 1:00, 1 hits, 19 fell, 3 caught; 5 recorded commands, last one repeated 0 times; 0 drops with no cause |

## Every run

| Run | Ended | At | Aboard | Aboard at 1:00 | Hits | Fell | Caught | Drops with no cause |
|---|---|---|---|---|---|---|---|---|
| replay a1, phone touch, seed 1 | lost | 1:30 | 9 | 14 | 4 | 23 | 7 | 0 |
| replay a2, phone touch, seed 1 | lost | 1:05 | 8 | 13 | 1 | 19 | 3 | 0 |
| skilled, phone touch, seed 1 | home | 3:37 | 49 | 43 | 6 | 28 | 53 | 0 |
| tries, phone touch, seed 1 | home | 3:43 | 26 | 22 | 8 | 38 | 40 | 0 |
| thrash, phone touch, seed 1 | lost | 0:41 | 9 | - | 1 | 18 | 3 | 0 |
| rest, phone touch, seed 1 | lost | 3:07 | 9 | 20 | 11 | 32 | 17 | 0 |
| skilled, phone touch, seed 2 | home | 3:34 | 51 | 43 | 8 | 35 | 62 | 0 |
| tries, phone touch, seed 2 | home | 3:46 | 19 | 17 | 10 | 45 | 40 | 0 |
| thrash, phone touch, seed 2 | lost | 0:40 | 9 | - | 1 | 17 | 1 | 0 |
| rest, phone touch, seed 2 | lost | 3:07 | 9 | 22 | 11 | 36 | 20 | 0 |

## Why each loss happened, in order

Time on the game clock, what took people, how many, and how many were aboard after. "slid" means the hill was leaning hard or someone was hanging off the rim just before.

**replay a1, phone touch, seed 1**, lost at 1:30 with 9: 0:10 the hill tearing loose -16 (24); 0:22 slid -4 (21); 0:31 slid -4 (17); 0:34 slid -1 (16); 0:48 slid -1 (18); 0:57 hit tower -7 (14); 1:06 hit tower -3 (12); 1:19 hit tower -2 (10); 1:30 hit tower -1 (9)

**replay a2, phone touch, seed 1**, lost at 1:05 with 8: 0:06 the hill tearing loose -16 (24); 0:13 slid -5 (19); 0:16 slid -2 (17); 0:29 slid -2 (16); 0:46 slid -1 (17); 0:52 slid -2 (15); 0:58 slid -2 (13); 1:04 hit tower -5 (8)

**thrash, phone touch, seed 1**, lost at 0:41 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -6 (19); 0:21 slid -2 (17); 0:24 slid -6 (12); 0:33 hit geese -4 (9)

**rest, phone touch, seed 1**, lost at 3:07 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -4 (21); 0:51 hit tower -3 (20); 1:06 hit arch -4 (18); 1:23 hit arch -3 (19); 1:42 hit cell -1 (22); 1:54 hit cell -1 (21); 2:14 hit cell -4 (20); 2:27 hit dragon -3 (18); 2:38 hit dragon -2 (16); 2:52 hit geese -4 (12); 3:01 hit geese -3 (9)

**thrash, phone touch, seed 2**, lost at 0:40 with 9: 0:07 the hill tearing loose -16 (24); 0:11 slid -6 (18); 0:17 slid -2 (17); 0:21 slid -1 (16); 0:26 slid -3 (13); 0:30 slid -2 (11); 0:33 hit geese -3 (9)

**rest, phone touch, seed 2**, lost at 3:07 with 9: 0:07 the hill tearing loose -16 (24); 0:33 hit geese -3 (22); 0:51 hit tower -2 (22); 1:06 hit arch -4 (20); 1:23 hit arch -3 (21); 1:42 hit cell -3 (22); 1:54 hit cell -5 (17); 2:14 hit cell -2 (20); 2:27 hit dragon -3 (19); 2:38 hit dragon -3 (16); 2:52 hit geese -4 (12); 3:01 hit geese -3 (9)

## Page errors seen

None.
