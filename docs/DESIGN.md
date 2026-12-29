# The Hill Woke Up: director's brief

A tiny village sits on a grassy hill at dawn. The hill opens one enormous eye, unfolds its wings and takes off with everybody still on its back. You steer the dragon. Lean too hard and sheep, carts and chimneys start sliding. Fly something epic while trying not to spill it.

Two feelings must both be true at every moment: **awe** (a creature the size of a hill, moving beautifully) and **worry for small silly things** (a sheep skidding past the chapel with its legs going).

## The run, about four minutes

| Beat | Time | What happens |
|---|---|---|
| Meadow | title | A real hill in a dawn valley. Chimney smoke, sheep, somebody hanging washing. The hill breathes, barely. Title in the sky. The first press, tap or key wakes it. |
| Waking | 0 to 9 s | An enormous eye opens beside one tiny sheep. The ground tears loose: turf, dust, birds. Wings unfold. Two huge downstrokes and the village climbs through the cloud layer into sunrise. Steering already works from about 5 s, and it says so by behaving, with a drawn pointer gesture and no paragraph of text. |
| Cloud sea | to 0:45 | Open sky at sunrise. Learn to lean. First sheep slides. First catch. |
| The Needles | to 1:40 | Tall mossy stone towers with waterfalls. You must weave, so you must lean. Brushing a tower jolts the whole village. |
| The Weather | to 2:35 | A storm wall. Gusts shove you, lightning, rain, the village lights its lanterns. |
| The Herd | to 3:25 | You burst out above the storm into gold evening light and find other hills flying, each with its own village, bells ringing to yours. The wow moment. |
| Home | to 4:10 | A coast valley with a hill-shaped gap in it. Come down gently. The dragon curls up, the eye closes, it is a hill again, now with a sea view. A postcard counts who is aboard. |

**Aboard** is the only number: 40 named souls and things (sheep, villagers, carts, a cow, a chapel bell, chimneys). Falling things do not die. Sheep fluff up into woolly parachutes, villagers open umbrellas and skirts and sheets, carts hang from their own canvas. They drift for several seconds and **you can swoop under them and catch them on your back**. That is the skill loop: lean, spill, dive, catch. Some strangers are already out there drifting (a goat on a balloon, a postman on an umbrella, a sheep on a small cloud); catching them takes you past the number you started with. There are no rings and no collectible gems.

**Losing**: if fewer than 10 remain aboard, the bell stops, the hill gets lonely and glides down to sleep. Try again is instant and skips the waking.

**Leaning is a cheat**: real coordinated turns would hold everything in place. Ours do not. Loose things feel gravity along the tilted ground plus jolts. They have moods, in order: calm, worried (heads turn, legs brace), skidding (legs running on the spot, dust), clinging to the rim for about two seconds, then over. Level off and they scramble back. The player must always be able to see trouble coming and fix it.

## Look

A storybook painting that moves. Stylised and warm with real light: soft painted shading, coloured shadows, warm rim light, thick aerial perspective, big simple shapes with small precise details on top. No photo realism, no default low-poly flat shading, no neon, no purple gradient skies. Each beat has its own colour script. Every silhouette should read as a paper cut-out.

The dragon is a landscape first and an animal second. Grass, thyme, heather, stone and roots grow over it, thick on the back and thinning to weathered hide, slate-like scales and mossy horn on neck, tail and limbs. Kind, ancient, sleepy, huge. Gold eye with a slit pupil. Never a fantasy-logo dragon: no spikes for the sake of spikes, no red and black.

**Scale**: about 170 units nose to tail, 190 wingspan. Back meadow is `src/shared/back.js`. Houses about 6 units, sheep about 1.8 long, people about 2 tall.

**Motion is the main risk and the main prize.** Weight first: the body heaves up on each downstroke and sinks on the upstroke. The head decides, the neck follows, then the chest, then the tail, each a beat later along the path really flown. Wings beat with a wave from shoulder to fingertip, fold at the wrist on the way up, cup air on the way down, and mostly glide. Nothing moves in sync and nothing stops dead.

## Code contracts

Plain modern JavaScript modules, three.js r188, WebGL2, Vite. No other runtime dependencies. No downloaded models, textures or samples: everything is made in code, so the whole thing is ours to license as MIT. One font file, open licence, is fine.

- Units are metres, +Y up. **Forward is -Z**, right is +X. Positive roll = right wing down = turning right.
- `src/shared/back.js`: the hilltop surface. Do not change without telling the director.
- `src/shared/rng.js`: seeded random. Never `Math.random()` in anything that affects shape or play.
- Every system is a class with `update(dt, ...)`, never reads the wall clock, and exposes `.object3d`. All motion must be a function of accumulated dt so captures are exact.
- Every page (labs and the game) exposes `window.__step(dt, skipRender)`: advance and, unless skipRender, render one frame. With `?step` in the URL the page does not run its own loop.
- `flight` object (produced by `src/dragon/flight.js`, read by everybody): `{ pos:Vector3, quat:Quaternion, vel:Vector3, heading, pitch, roll, speed, rollRate, heave, jolt }` where `quat` and `pos` place the back of the dragon and `jolt` is a Vector3 of sudden shake that decays.
- `Dragon`: `new Dragon({quality})`, `.object3d`, `.back` (Object3D at the centre of the back; the village is its child), `.update(dt, flight, input)`, `.pose` for scripted moments (`sleep` 1..0, `eye` 0..1, `wings` 0..1 unfold, `look` direction, `jaw`), `.headWorld(out)`, `.eyeWorld(out)`.
- `Village`: `new Village({seed, quality})`, `.object3d` (child of `dragon.back`), `.update(dt, {tilt:{x,z}, up:Vector3 local gravity direction, jolt, airspeed, light})`, `.aboard`, `.events` (array drained each frame: `{type:'worried'|'skid'|'cling'|'over'|'caught'|'home'|'crash', id, kind, name, pos}`).
- `World`: `new World({renderer, scene, quality})`, `.update(dt, {pos, heading, t, stage, stageT, camera})`, `.sun` (direction, colour), `.fog` uniforms shared with every material.
- Shared light and air: `src/shared/look.js` (owned by the world artist) exports `applyLook(material)`, which adds the common painted light ramp, rim and aerial haze to any three.js material, and the uniforms object everything reads.
- Quality tiers `low | mid | high`. Budget on a phone (`low`/`mid`): under 250 draw calls, 350k triangles, pixel ratio capped and adaptive. Target 60 fps on an M-series laptop at 1440 by 900 and 30 or better on a 3 year old phone.

## House rules for everybody

- Work only inside this repository. Your brief names the files you own. Do not edit other people's files; tell them or the director.
- The machine is shared and busy. At most one headless Chrome of yours at a time, always closed. Dev server: port 5210 is already running, do not start another; labs live at `http://localhost:5210/lab/<name>.html`.
- The machine is busy tonight, so we pace ourselves. Always open Chrome through `launch()` in tools/browser.mjs (shot.mjs does): it makes the whole studio take turns, one browser at a time. If a shot waits, that is why. Prefer one good sheet over many shots. Check `uptime` before anything heavy.
- The Desktop syncs to iCloud: bulky or temporary files go only in shots/, deliverables/raw/ or qa/out/ (all links to folders that do not sync). Delete raw frames when you are done with them.
- Heavy work (frame-rate tests, long video renders) only while holding the lock: `mkdir "../.gpu-lock"` succeeds, then `rmdir` it when done. Single screenshots and sheets do not need it.
- **Look at your own work.** Use `node tools/shot.mjs` (read its header) and open the images with Read. Judge them like a stranger would. Iterate until you would post it with your name on it. For motion, use a sheet of many closely spaced frames.
- Log real moments so the live view can show them: `node tools/say.mjs <you> <type> "short plain sentence" [--to someone]`. Types: `task` when you start something new, `handoff` when you pass something on, `blocked` / `unblocked`, `broke` / `fixed`, `finished` for a finished piece. Under 90 characters, no private details, no file paths. Only log what truly happened. Aim for one every few minutes while working.
- Commit your own files only (`git add <paths>`, then commit), small and often, never `git add -A`, never switch branches, never stash or reset. If git says the index is locked, wait a second and retry. End every commit message with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` (swap in your own model name if you are a different one).
- Copy style, everywhere a person can read it: plain spoken words, no emojis, no middle dots, no "it's not X, it's Y".
