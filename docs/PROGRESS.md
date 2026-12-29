# Progress (kept short so the build can pick up after a restart)
- 21:41 Dec 28 started. 21:55 six agents briefed (docs/DESIGN.md is the shared brief).
- 21:59 pacing: three agents at a time (dragon, world, village first), one browser at a time via tools/browser.mjs.
- Paused at clean points, to be resumed: sound (docs/score.md says what is left), live view, pilot (gameplay and interface).
- Goal: all five deliverables by 11:00 Dec 29, hard stop 13:00.
- After a restart: `npm run dev` for the game on 5210, live/data/README.md for the live view.
- 22:30 dragon (alder) and village (bramble) finished; world (lark) polishing; pilot joining the real parts; sound (finch) resumed. Next: play pad and proof (docs/briefs/qa-pad.md) by a Sonnet agent, then live view polish (wren).
- Known weak: village triangles high for phones (bramble offered to trim), white sheep on white cloud, frame rate unmeasured because of machine load.
- 23:10 every part is in the joined game. Load-time jobs running (dragon textures, cloud building moved to a worker, sound unlock fixed). Play pad and proof script written (qa/), real input and cut-input control pass, whole-run checks in progress.
- Next: finish proof, live view polish (wren), judge round 1.

## Gameplay and interface hand-over (pilot, 23:20 Dec 28)
Done
- Complete run with everybody's real parts: title, waking, five beats, landing, postcard, lose screen, pause, `Keep flying` and `Head home`.
- Waking camera checked frame by frame in both shapes, no geometry crossing in the frames sampled.
- Sound device opens inside `Game.load` (`sound.load`, then `open()`), before the first drawn frame. Capped at 3 s so sound can never hold the game up. Skipped with `?step`.
- Shader warm-up runs behind the title (`Game.warm`). Finished build is 2.9 MB.
- Measured at load average 190 to 320: scene ready 1.6 to 1.8 s laptop, 2.8 s phone emulation. First press 0.4 to 1.3 ms. Mostly 60 fps over the first 20 s, dips to 53, pixel ratio stepping down from 1.5 to 1.3 on the laptop tier. No console errors.
- Autoplay from the title, simulated time:
  careful wins with 46 (seed 2), 46 (seed 3), 47 (seed 4 at 390x844)
  asleep loses at 118 s and 135 s (seeds 2, 3)
  wild loses at 209 s and 141 s (seeds 2, 3)
  first spill 28 s and first catch 38 s in all three careful runs

Weak or unchecked
- First catch at 38 to 39 s is close to the 40 s target. To bring it forward, lower `BUMPS`.
- Triangles are over the 350k budget: 410k to 520k on the mid tier, 750k to 1M on high. Last low tier reading 277k.
- Nothing has run on a physical phone. Late beats have no real-time frame rate, only stepped captures.
- Strangers are small on a phone. Asleep catches its own first faller, because the lesson guides it in.
- Not tested: gamepad, reduced motion, graphics context loss (it reloads the page), notch safe areas.
- Sound was checked for timing and errors only. Nobody has judged the mix inside the game by ear.
- On the laptop postcard the postmark touches the word "aboard".

Tuning knobs
- `src/game/run.js`: `START` 40, `LONELY` 10 (lose below this). Gust strength `gust.x * 0.043`, clamp 0.78. Untouched-stick drift `nod = smooth(9, 34, idle)` with 1.05 roll and 0.55 pitch. Strangers now come from `moments.js`. Comeback flock when aboard is under 20, `flockT` 21 s.
- `src/game/lesson.js`: `BUMPS` (distance `s`, strength `k`), `star.k.drag`, `star.grip`.
- `src/game/camera.js`: `TITLE`, `HOMESHOT` (land and port), chase numbers `CHASE` (distance, height, look, lens, each landscape then portrait), pull-back `this.wd`, duck under the overtaking dragon `this.ud`, swing in long turns `orb`. The wide range itself is `ctx.wide` in `src/game/game.js`.
- `src/game/game.js`: `pickQuality`, `maxPR`, `minPR`, `measure` (adaptive sharpness).
- `src/game/input.js`: `curve` (dead zone 0.045). `src/dragon/Flight.js`: `MAX_BANK` 50 degrees.
- `src/ui/words.js`: every line of text.

Checks to re-run
- `node tools/autoplay.mjs careful asleep wild --full --seed 2` (add `--w 390 --h 844` for the phone shape). One character at a time is safer on a loaded Mac.

## After the director's phone test (pilot, 23:50 Dec 28)
Changed
- First minute forgives (`#mercy` in `src/game/run.js`): nobody falls before `SOFT_FROM` 700 m or while cloud hides the view, then one every 3 s at most, 8 at most until `SOFT_TO` 3100 m. Full physics from `SOFT_END`, the last tower. Everyone else hangs on the rim.
- `src/game/moments.js` runs the events. `PLAN` is the list with distances, `LONG` the lengths, `stray` and `flock` the start positions. Banners for strays wait until they are on screen (`#call`). Far ones are drawn up to 2.5 times bigger (`#drift`).
- Portrait camera pulled back, breathes, stays low while the big dragon passes over, head stays in frame in a climb.
- Banners readable from their first frame. Enter works on pause and postcard, checked.
Measured, stepped time, from the title
- Real touch drag to (0.75, 0.7): 0 lost after 8 s and after 18 s. Held for the whole first minute: 7 lost (measured before the last camera and event tuning).
- gentle: 14 events after the first minute (seed 2, phone shape), 13 (seed 5). Longest quiet 16 to 17 s. Wins with 42 and 46.
- careful wins with 48 (seed 2) and 47 (seed 3), both phone shape. asleep loses at 226 s and 227 s (seeds 2, 3).
- wild loses at 230 s on seed 2 and scrapes home with 12 on seed 3. Its quiet gaps reach 34 s.
- Phone emulation in real time, first 27 s only: 60 fps, scene ready 1.6 s, load average about 330.
Weak or unchecked
- The three hung loads are explained and fixed, see the next section.
- In a full dive in portrait the head can still slip behind the village.
- Landscape was seen in a held turn only since the camera change, the later beats have not been looked at again.
- Not played by hand since these changes.
- 23:55 director played twice; pilot on last fixes from the proof. Judges ready: docs/briefs/judge.md, qa/judges/people.json (40 people, 8 panels), qa/judges/tally.mjs. Blind control: git tag rough-1.

## Last fixes before the judges (pilot, 00:35 Dec 29)
- Hung loads, cause found: `src/world/foundry.js` `_end` sent the workers home once its sculpting jobs were done, even if one was still making the meadow. Guarded from `src/game/guard.js` (lark told, the one-line fix belongs in foundry). A worker silent for 7 s has its work done on the page. Dragon download retried twice. After 30 s the page reloads once, then says so. Forced on purpose: slow worker up in 5.3 s, silent worker 9.5 s, broken wing picture 1.5 s. Without the guard the slow worker hangs. 40 of 40 fresh browsers loaded.
- `neglect` in `src/game/run.js` runs 0 to 1 for hands off (`idle` 7 to 20 s) or near full stick all the time (`hard` 0.73 to 0.83). It tips the hill further, weakens grips and stops strays and flocks. Zero in the first minute.
- `node tools/sweep.mjs asleep keys thumb gentle third` plays many seeds in one browser, no pictures, about 5 to 20 s a run.
  asleep, phone, seeds 1 to 5: lost at 135 to 142 s. Laptop seeds 1 and 2: 135 s. Seeds 3 to 5 on laptop last ran on slightly different settings
  keys, laptop, seeds 1 to 5: lost at 158 to 204 s
  thumb, phone, seeds 1 to 5: lost at 155 to 196 s
  gentle, phone, seeds 1 to 5: home with 45 to 47. Laptop seeds 1, 3, 5: 40 to 45
  third (mouse swapping between 30 and 70 percent), seeds 1 to 4: home with 10 to 18. That is close to the line, soften `firm` in `src/game/input.js` if it feels harsh
  careful, seed 2: home with 48, first spill 29 s, first catch 39 s
  Some of these ran before the last small changes to `hard`, Kevin's lesson and the cart.
- Losing: count frozen in `lostAt`, then `#bedtime` in `src/game/game.js` puts the hill to sleep in the night meadow.
- Kevin cannot be saved for ever: he hangs 1.7 s in all (`hang` in `src/game/lesson.js`).
- Not checked: the reload after 30 s, the losing scene on the low tier, any of this on a real phone.
- 00:59 Dec 29: proof on frozen 7b86174: 40 of 41 pass, the one that could not load the page passed on rerun. Next: judge round 1 against the frozen build.

## Pilot, the new middle (02:32, Dec 29)
**The loop.** 40 asleep on the hill, 16 flung at take-off, 24 stay. `src/game/course.js` places everybody and most dangers relative to where a hill with nobody steering will be (`drift()`): people sit off that line, dangers on it. Lean is a step to the side: let go and the hill faces forward again (`FACE`, 2.4 s). The hidden neglect rule and the self-flying road are gone. The only help left: past the first clouds, when fewer than 27 are aboard, more friends wait ahead, and they still take a lean to fetch.
**Knobs, all in course.js:** `PLAN` (seconds into each stretch, what), `TUNE.side`, `TUNE.bump` (how many a hit sends over), `TUNE.rest`, `TUNE.near`, `MET` (strangers per stretch). In run.js: `WAVES` (the fling), the stick curve at the top of `#shape`, `#touchdown` (soft or rough landing), `#mercy` (one cling lets go at a time).
**Checks.** `node tools/autoplay.mjs tries skilled thrash rest --seeds 1,2,3 -v`. `node tools/replay.mjs a1 a2` plays the two judges' recorded hands again. Players live in `tools/players.mjs`.
**At the door.** The watchman is inline in index.html: hears a script that never came, starts over twice (second time on the light tier), then shows a drawn hill to tap. It retries the dragon files itself. `game.js` tells it how loading goes (`__door.beat`, `.up`, `.again`).
**Weak.** The clumsy bot now lands 23 to 38 (seeds 1 to 6), so somebody worse than it can still lose in the Needles. One second of plain white between storm and herd. Geese are small until close, hence the red chalk. No real phone, gamepad or reduced motion check since the redesign.

## Public release

First public build 03:28 on Dec 29 from fa3f509, at https://aidanallman.github.io/the-hill-woke-up/ (replay at watch/). The public repo has its own short history: main holds the files, gh-pages holds the build. The working history stays on this machine. To update: `tools/publish.sh "what changed" workfolder`, where workfolder holds checkouts `pub` (main), `site` (gh-pages) and `scan.sh`. Checked on release: 30 of 30 cold loads with the processor slowed six times (slowest 5.1 s), one full flight won with 12 on the frozen copy, one lost with 9 on the live address.

## Pilot, after the director's phone flight (04:28, Dec 29)
**Changed.** Name tags are laid out in one place, `arrange()` in `src/ui/chalk.js`: one arrow a side, shared; rings that touch become one; a tag that finds no free spot is left off. The red low note reads its number off the sheet. Any knock against stone says so (`graze()` in run.js), and "Oof" stays up 2 s because people go over about 0.8 s after the hit and the old word was fading by then. First picture is a still of the real title view (`public/title-tall.webp` 33 KB, `title-wide.webp` 62 KB, made with `shot.mjs --webp`); remake both if `TITLE` in camera.js changes. The drawn hill shows only if the still never came and loading has failed. Share tags and `public/og.jpg`.
**First minute.** `PLAN` meadow and clouds: more people, closer, one flock of geese (was two). Arches cost four (was three).
**Bots, phone shape, seeds 1, 2, 3.** `gentle` is new: slow and smooth side to side, roughly toward people.
- gentle at 0:45: 27, 30, 32. At 1:00: 25, 30, 28. Home with 20, 33, 22. On a laptop, seed 3: 28 at 0:45
- tries home with 27, 24, 23. skilled home with 46, 55, 42
- thrash lost at 34, 42, 35 s
- rest 23, 24, 23 at 0:45, 20, 22, 22 at 1:00, lost at 173, 181, 181 s
**Looked at.** Load frame by frame in both shapes, "Tap to try again" with and without the still, key hint, arrow steering, Escape and Enter, tapping a sheep, soft and rough landing (Bump, three over), reduced motion (title camera still, shake switched off).
**Weak.** A resting hand is only 2 to 4 down at 1:00 and loses at the very end of its luck: two near variants of the tuning got it home with 10 and 11. It gets shoved into waiting people when stone pushes it aside. An off-screen arrow can still sit on top of a ring at the edge. Real phone still unchecked.
