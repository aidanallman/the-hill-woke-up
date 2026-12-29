# The live view

An animated window on the studio: every animal is a real agent, everything it does comes from a real event.

## Run it

    ./live/start.sh                    # starts or restarts the collector and the server on 127.0.0.1:5212

- `http://127.0.0.1:5212/` live
- `http://127.0.0.1:5212/?replay` the night so far, with the snail to drag. Space pauses, arrows move and change speed, M is sound
- add `&step` for a frozen clock driven by `window.__step(dt, skipRender)`; `&dur=26`, `&t0=`/`&t1=` (ms), `&ui=0`, `&hour=6.5` (pretend it is that hour)
- add `?test` for `__say(agent, type, text, to)` and `__act(agent, kind, file)` in the page. These never reach the record.

## A second Claude session

Add its id to `live/data/sessions.json` (a plain list of ids, not in git). The collector re-reads the list by itself. It only follows helpers whose first prompt starts with `You are NAME, `. A name that returns is the same animal. Every message, tool call and line is counted once by its own id, so copied transcripts do no harm. `stats.json` has one lead per session in `totals.agents`; the leads' own tokens are not counted.

## Clips and the published replay

    node live/clip.mjs --from 21:43 --to 23:30 --dur 26 --out deliverables/raw/night.mp4
    node live/bake.mjs                 # refresh watch/night.json from the record, then npm run build

Leave out `--from`/`--to` for the whole night. Music is `liveview-music.wav` from the raw folder named by HILL_RAW, or in `deliverables/raw/`, or `--music FILE`, or `--music none`. The server must be running. The same command gives the same frames.

## What the log lines do

| Line | On the hill |
|---|---|
| `task`, `note`, `join` | one short bubble. `short()` in `words.js` keeps the first plain clause (58 letters) and shows nothing when the line is shop talk |
| `handoff --to name` | walks or flies over with a parcel, speaks on arrival, the other one opens it |
| `blocked`, `unblocked` | rain cloud and a leaf umbrella, until `unblocked`, `fixed` or `finished` |
| `broke`, `fixed` | smoke and soot, then hammering |
| `broke` from the director | the goat tears up the big plan and everybody jumps. The next `milestone` pins up a new plan |
| `finished` | the bell, and a piece that stays. The words choose it: house, sheep, storm, eye, music and so on |
| `score "Judge Rosa, 71: 8.5"` | the snail cart brings whoever has scored since its last trip and tips them out. The balloon shows the average of those sitting down, and its height is the score. A second score from a judge starts a second balloon |
| `milestone` | the eye peeks. With the words `final release` it opens for good, and so does one on the far hill |
| a commit | a lantern on the strings. When they are full the oldest float up among the stars |

The eight lanterns on the tail are `STEPS` in `words.js`: each is lit by a real event, in the order it happened. Signs are for animals at work and never show a file name: `doing()` in `words.js` turns the file into a subject a child knows. Whoever has stopped goes to the fire, and a sheep takes over the empty workshop.

Walkers wait at the edge of a bubble so that it never covers them. In a time-lapse the moments that light a lantern, the judges and the torn plan get extra time (`e.star` in `main.js`).

The camera never moves, so nothing is cut off. `Night.spot()` picks where the light falls during big moments.

New agents get a costume from their name or description (test, film or trailer, publish, letter). To choose one, edit `KIND` and `ROLE_KIND` at the top of `public/night.js`.

## Files

`clean.mjs` everything private is removed here. `collector.mjs` transcripts and commits to `data/activity.jsonl` and `data/stats.json`. `server.mjs` serves and streams. In `public/`: `main.js` clock, modes, pacing, dragging the snail. `words.js` signs, bubbles and the eight steps. `night.js` events into behaviour and acting. `stage.js` drawing order, workshops, light, bubbles. `scene.js` the two layouts (`LAYOUTS`), hill, sky, dragon. `critters.js` the animals. `props.js` tools and finished pieces. `hand.js` the lettering. `sound.js` optional sound.
