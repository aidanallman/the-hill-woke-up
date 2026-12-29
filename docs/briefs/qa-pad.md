# The play pad: how the judges really play

`qa/pad.mjs` is a small program that keeps one headless Chrome open on the game per session and lets a judge play in turns, seeing only pictures.

- `node qa/pad.mjs open --id judge3 --device phone|laptop [--url ...] [--seed n]` starts a background session (a detached process with a tiny local HTTP or socket control), and prints the path of the first picture.
- `node qa/pad.mjs do --id judge3 "press 0.5 0.5; wait 2"`: actions separated by `;`. Positions are 0 to 1 across the screen. Verbs: `press x y` (tap or click), `point x y` (move the mouse), `drag x y` / `lift` (finger down and move, finger up), `key ArrowLeft 1.2`, `wait s`. Movement between points is spread over several real events like a hand would make.
- The game runs with `?step`, so its clock only advances with play time and a slow machine changes nothing. Input goes in only through the browser's own input channel (CDP mouse, touch and key events), never through page code.
- Each `do` prints the path of ONE picture: a strip of up to 6 frames from that stretch with the play time written under each. No state, no numbers, no code: judges see what a player sees. State goes to `qa/out/<id>/trace.jsonl` for the referee only.
- `node qa/pad.mjs close --id judge3` ends it. Idle sessions close themselves after 15 minutes. Never more than 3 sessions at once: `open` waits for a free place.

# Proof before scores: `qa/prove.mjs`

Must show, with a saved log in `qa/proof/`:
1. Real input arrives: with a pointer event the flight state changes the matching way within 0.3 s of play time; with the input channel cut (same script, events not sent) it does not.
2. State changes as a result of play: bank, position, aboard count, stage.
3. A run can succeed: a careful bot reaches the postcard with most aboard.
4. A run can fail: a reckless bot loses the village and gets the losing scene.
5. A bot that never touches anything does not win.
6. The same on phone emulation with touch and on laptop with mouse, plus keyboard.
7. The pad itself: a full run through pad commands only.
If any check fails the scores are worthless, so it exits non-zero and says why.
