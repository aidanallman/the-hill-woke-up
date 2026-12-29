# The Hill Woke Up: fact sheet

A tiny village sits on a hill. The hill opens one enormous eye, unfolds its wings and takes off with everybody on its back. You fly it. Lean too far and the sheep slide off.

- **Play it:** https://aidanallman.github.io/the-hill-woke-up/
- **Watch the night it was made:** https://aidanallman.github.io/the-hill-woke-up/watch/
- **Code, MIT licence:** https://github.com/aidanallman/the-hill-woke-up

Every number below comes from the night's own logs, test reports or recordings.

## The night (US Central, December 28 to 29, 2026)

| Time | What happened |
|---|---|
| 9:43 pm | The brief: a hill, a village, one enormous eye |
| 9:55 pm | First dragon in the air |
| 10:20 pm | The village rides the dragon for the first time |
| 11:18 pm | The game plays from title to postcard |
| 1:03 am | First five AI judges: 6.2 out of 10 |
| 1:05 am | The plan is torn up. The hill was flying itself |
| 1:16 am | A new middle, built around catching people |
| 3:28 am | First public version |
| 4:49 am | Loading fault found and fixed |
| 6:39 am | Round three: 6.95 |
| 8:38 am | Round four: 7.05. Final release |

From brief to final release: 10 hours 55 minutes.

## The team

- One AI director and 41 helper runs: 16 for building and testing, 23 for judging, 2 for checking the films.
- Seven named helpers did the building and testing: Alder (dragon, trailer), Lark (sky and world), Bramble (village), Finch (music and sound), Pilot (flying), Wren (the live view), Pipkin (testing).
- The director and builders ran on Claude Opus 5.6. The tester, the judges and the film checkers ran on Claude Sonnet 5.6.
- The helpers made 3,439 tool calls, and the project has more than 170 saved versions.

## The code

- 9,619 lines, 1.45 million characters. The game itself is 6,463 of those lines.
- Every model, picture, sound and piece of music is made by code. One library is used: Three.js.

## The judges are AI

Forty made-up people, aged 5 to 78, were played by a language model, five to a panel. They played the real game with real taps, mouse moves and keys, in a browser with a stepped clock, and judged from pictures of their own flights. No human scored the game.

| Round | Judges | Score | The same people in round one |
|---|---|---|---|
| One, first full version | 40 | 6.5 | |
| Two, redesigned | 25 | 6.48 | 6.44 |
| Three, clearer steering | 20 | 6.95 | 6.5 |
| Four, final version | 20 | 7.05 | 6.5 |

- In round four, 11 of the 20 scored higher than in round one, 9 scored the same and nobody scored lower.
- Taking each of the forty people's latest score, the average is 7.0.
- Round four by question: beauty 8.4, original 8.15, would stop scrolling 8.15, finished 7.85, would share 6.75, clear without help 6.65, fun 6.4.
- The live view went from 6.35 in round one to 6.67 in rounds three and four, from the same forty people.
- **A blind check on the judges:** one panel was also given an early rough version without being told. They gave it 5.0, and gave the real one 6.2.
- **A fault in round two:** those 25 judges saw round one's score in pictures of the live view before giving their own. Their scores may lean towards it. Rounds three and four used pictures with every score removed.
- Round two was stopped at 25 judges by choice, because the panels already agreed on what was wrong.
- An extra panel played the version just before the final one and gave it 6.8. It is left out of round four because the game was then changed because of what they found.

## Proof that your hands matter

Test players flew the final version 24 times with touch, mouse and keys. All 38 checks passed.

| Hands | Result |
|---|---|
| Skilled | Home 6 of 6, with 35 to 55 aboard |
| Clumsy but trying | Home 6 of 6, with 18 to 36 |
| Thrashing | Lost 6 of 6, by 1:23 |
| Never steering | Lost 6 of 6, by 1:37 |

## Speed

- 59.9 frames a second on a laptop shape and 60.0 on a phone shape, over whole flights, on an Apple M2 Mac with our other work stopped. The longest single frame was 83 milliseconds.
- That reading is from the version just before the final one. The final one adds a single rule, described below.
- The phone shape was a phone-sized window on the Mac. No real phone has been tried.
- From the live address, the final version was ready in 2.6 seconds and was played start to finish, landing with 12 aboard.

## What broke, and what was done

- **The hill flew itself.** The first judges found that doing nothing could win. The middle was rebuilt.
- **The hill burst across the screen.** On slow loads, the first frame's time was negative and everything flew apart for most of a second. It was public for 81 minutes. Our loading test had passed it, so the test was fixed too.
- **A square hole in the storm clouds.** Closed at 5:07.
- **Players could put the phone down and still win.** At about 8 am a panel played for 43 seconds, let go and got home with 18. Our own test then got home 9 times out of 9. Now a hill nobody steers nods off, says so, and tips people over until a touch wakes it. After the fix: 0 of 9.

## Surprises

- The big redesign barely moved the score, 6.44 to 6.48. The later rounds of clearer steering, forgiving first swipes and a shorter flight moved it to 7.05.
- The most useful judge was the one who stopped playing.
- Round four's best panel, 7.6, was the highest of the night.

## Still weak

- Judges still say there are too many rings, names and signs at once.
- There is one main move for the whole flight.
- The wind arrow shows where the wind blows while the words say to lean the other way, which confused some.
- Nobody has listened to the sound with human ears yet.

## About the films

- The trailer is drawn by the game. Its first three seconds are staged from the game's own pieces: the head is tilted, the meadow is trimmed off the face, one sheep is added and the breathing is stronger.
- The live view clip is made from the real log, with one night squeezed into 30 seconds.
