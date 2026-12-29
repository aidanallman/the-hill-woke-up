# Proof that the game is really being played

Run 2026-12-29T06:36:19.701Z on http://localhost:5213/ (frozen copy of commit 7b86174) with seed 1 (reckless and hands-off runs on seeds 1, 2, 3). **1 of 41 rows FAILED. Scores should not be trusted until this is fixed.**

The bots may read the game state to decide. Their input goes in only as CDP mouse, touch and key events, the same way the judges play. The control runs do everything the same with the events withheld.

| # | Check | What was measured | Result |
|---|---|---|---|
| 1 | mouse, turn right: flight answers within 0.3s of play | bank changed +0.050 rad with events sent (stick x +0.997), -0.002 with the channel cut (stick x +0.000) | PASS |
| 1 | mouse, turn right: control with input cut does nothing | 0 events sent, 12 withheld, stick x 0 | PASS |
| 1 | mouse, turn left: flight answers within 0.3s of play | bank changed -0.054 rad with events sent (stick x -0.997), -0.002 with the channel cut (stick x +0.000) | PASS |
| 1 | mouse, turn left: control with input cut does nothing | 0 events sent, 12 withheld, stick x 0 | PASS |
| 1 | touch, turn right: flight answers within 0.3s of play | bank changed +0.034 rad with events sent (stick x +0.992), -0.003 with the channel cut (stick x +0.000) | PASS |
| 1 | touch, turn right: control with input cut does nothing | 0 events sent, 19 withheld, stick x 0 | PASS |
| 1 | touch, turn left: flight answers within 0.3s of play | bank changed -0.040 rad with events sent (stick x -0.992), -0.003 with the channel cut (stick x +0.000) | PASS |
| 1 | touch, turn left: control with input cut does nothing | 0 events sent, 19 withheld, stick x 0 | PASS |
| 1 | keyboard, turn right: flight answers within 0.3s of play | bank changed +0.031 rad with events sent (stick x +0.335), -0.001 with the channel cut (stick x +0.000) | PASS |
| 1 | keyboard, turn right: control with input cut does nothing | 0 events sent, 2 withheld, stick x 0 | PASS |
| 1 | keyboard, turn left: flight answers within 0.3s of play | bank changed -0.033 rad with events sent (stick x -0.335), -0.001 with the channel cut (stick x +0.000) | PASS |
| 1 | keyboard, turn left: control with input cut does nothing | 0 events sent, 2 withheld, stick x 0 | PASS |
| 1 | laptop: one press wakes the hill, and only if it arrives | phase waking with the press, title with the channel cut | PASS |
| 1 | phone: wake | could not be run: the game did not start: Waiting failed: 180000ms exceeded | error: Failed to load resource: net::ERR_SOCKET_NOT_CONNECTED | error: Failed to load resource: net::ERR_SOCKET_NOT_CONNECTED | FAIL |
| 2 | mouse: play changes bank, position, aboard count and stage | bank up to 0.8 rad, flew 11316 m, 10 different aboard counts (low 39), stages waking, meadow, clouds, needles, weather, herd, home, postcard | PASS |
| 2 | touch: play changes bank, position, aboard count and stage | bank up to 0.91 rad, flew 11316 m, 9 different aboard counts (low 39), stages waking, meadow, clouds, needles, weather, herd, home, postcard | PASS |
| 2 | keyboard: play changes bank, position, aboard count and stage | bank up to 0.88 rad, flew 11316 m, 10 different aboard counts (low 39), stages waking, meadow, clouds, needles, weather, herd, home, postcard | PASS |
| 3 | mouse: a careful bot reaches the postcard with most aboard | card screen, won=true, 48 aboard after 275.7s, 1 fell, 9 caught | PASS |
| 3 | touch: a careful bot reaches the postcard with most aboard | card screen, won=true, 48 aboard after 276.4s, 1 fell, 9 caught | PASS |
| 3 | keyboard: a careful bot reaches the postcard with most aboard | card screen, won=true, 48 aboard after 277.4s, 1 fell, 9 caught | PASS |
| 4 | mouse, seed 1: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 135.4s, 34 fell, 2 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | mouse, seed 2: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 167.9s, 34 fell, 3 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | mouse, seed 3: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 153.9s, 34 fell, 3 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | touch, seed 1: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 153.9s, 32 fell, 1 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | touch, seed 2: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 172.9s, 34 fell, 4 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | touch, seed 3: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 157.9s, 34 fell, 3 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | keyboard, seed 1: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 211.2s, 41 fell, 11 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | keyboard, seed 2: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 178.2s, 33 fell, 2 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 4 | keyboard, seed 3: a reckless bot loses the village and gets the losing scene | lost screen, won=false, 9 aboard after 189.2s, 39 fell, 7 caught, fewest aboard 9, screen says "Only 9 left, and nobody to ring the bell" | PASS |
| 5 | laptop: never touching anything does not win | title screen, won=false, 40 aboard after 343s, 0 fell, 0 caught | PASS |
| 5 | laptop, seed 1: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 34 fell, 3 caught | PASS |
| 5 | laptop, seed 2: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 33 fell, 2 caught | PASS |
| 5 | laptop, seed 3: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 37 fell, 5 caught | PASS |
| 5 | phone: never touching anything does not win | title screen, won=false, 40 aboard after 343s, 0 fell, 0 caught | PASS |
| 5 | phone, seed 1: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 34 fell, 2 caught | PASS |
| 5 | phone, seed 2: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 35 fell, 3 caught | PASS |
| 5 | phone, seed 3: one press to wake, then hands off, does not win | lost screen, won=false, 9 aboard after 143.4s, 34 fell, 3 caught | PASS |
| 6 | laptop with mouse: the same results | 9 of 9 checks passed | PASS |
| 6 | phone emulation with touch: the same results | 9 of 9 checks passed | PASS |
| 6 | laptop with keyboard: the same results | 9 of 9 checks passed | PASS |
| 7 | A full run through pad commands only (phone, touch) | card, won=true, 47 aboard, 331 do commands, game clock 280s, 291s real | PASS |

## Page errors seen

- error: Failed to load resource: net::ERR_SOCKET_NOT_CONNECTED
- error: Failed to load resource: net::ERR_CONNECTION_RESET
