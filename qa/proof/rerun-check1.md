# Proof that the game is really being played

Run 2026-12-29T06:55:39.413Z on http://localhost:5213/ (frozen copy of commit 7b86174) with seed 1 (reckless and hands-off runs on seeds 1, 2, 3), PARTIAL run (1). All 14 rows passed.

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
| 1 | phone: one press wakes the hill, and only if it arrives | phase waking with the press, title with the channel cut | PASS |

No page errors were seen.
