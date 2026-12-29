# The live view

An animated window on the studio: every animal is a real agent, everything it does comes from a real event.

## Run it

    ./live/start.sh                    # starts or restarts the collector and the server on 127.0.0.1:5212

- `http://127.0.0.1:5212/` live
- `http://127.0.0.1:5212/?replay` the night so far, with the snail to drag. Space pauses, arrows move and change speed, M is sound
- add `&step` for a frozen clock driven by `window.__step(dt, skipRender)`; `&dur=26`, `&t0=`/`&t1=` (ms), `&ui=0`, `&hour=6.5` (pretend it is that hour)
- add `&judging` to leave out every score, balloon, paddle and opinion. Judges still arrive by cart. Use it for any picture a judge will see
- add `&rehearse=6.9` to try the ending: a pretend final release at that hour. Only for testing, never for anything published
- add `?test` for `__say(agent, type, text, to)` and `__act(agent, kind, file)` in the page. These never reach the record.

## A second Claude session

Add its id to `live/data/sessions.json` (a plain list of ids, not in git). The collector re-reads the list by itself. It only follows helpers whose first prompt starts with `You are NAME, `. A name that returns is the same animal. Every message, tool call and line is counted once by its own id, so copied transcripts do no harm. `stats.json` has one lead per session in `totals.agents`; the leads' own tokens are not counted.

## The storybook

The replay is a book. Each page is one real event: the animal steps forward large with the thing it made, one sentence says who made what, everything else goes quiet. When the page turns, the thing flies to its place on the hill, small.

- `TELL` in `words.js` maps a line in the log to its sentence, the thing beside the animal and its weight. Weight 3 always makes a short film, 2 fills it up, 1 is only in the long replay. A new line needs a row here to get a page in the replay
- `rounds()` in `words.js` makes the judges' pages. Count and average are worked out from the scores in the log, and 45 minutes without a score starts a new round
- `THINGS` in `page.js` draws what stands on the page, and the same drawing small on the hill
- `plan()` in `main.js` chooses the pages and times them. `&pages=sun,cart,torn` shows only those
- live, a finished piece or a milestone opens a page for eight seconds, then the hill is itself again

The clock stands still at the event's own minute while its page is up, and runs on between pages. In between, whoever is next carries the finished thing round the edge of the hill to the stage, the last one goes home, the director's notes go out as paper planes and everybody else's as parcels (any log line with `--to`). Nobody is in two places: whoever is on stage or on the way is gone from the workshop, and judges are animals no builder uses, in straw hats. The first time an animal is on stage a plank says its job (`JOB` in `words.js`). On the launch page everybody comes up.

## Clips and the published replay

    node live/clip.mjs                 # THE clip: the whole night, 28 s, 1080x1920, music, to deliverables/raw/liveview.mp4
    node live/clip.mjs --log FILE --out qa/out/wren-try.mp4    # rehearse with a copy of events.jsonl, never with a false line in the real one

The clip ends on the eye opening when the log holds a milestone with the words `final release`, and says so when it does not. Its last page shows the address (`HOME` in `page.js`).

    node live/stills.mjs --judging --out qa/judges/liveview3   # eight stills and a strip of ten moments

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
| `broke` from the director | the goat tears up the big plan. The next `milestone` pins up a new plan |
| `finished` | the bell, and a piece that stays. The words choose it: house, sheep, storm, eye, music and so on |
| `score "Judge Rosa, 71: 8.5"` | the first cartload of a round gets a page: the snail cart, and paddles with their real numbers. Afterwards twelve of them sit on the hill. The balloon shows the average of the latest round, and its height is the score |
| `milestone` | the eye peeks. `out in the world` lights the last lantern, ready. With the words `final release` that lantern blazes, the eye opens for good, the picture leans in, and one opens on the far hill |
| a commit | a lantern on the strings. Only the newest 24 hang there |

The eight lanterns on the tail are `STEPS` in `words.js`: each is lit by a real event, in the order it happened. Signs are for animals at work and never show a file name: `doing()` in `words.js` turns the file into a subject a child knows. Whoever has stopped goes to the fire, and a sheep takes over the empty workshop.

Walkers wait at the edge of a bubble so that it never covers them. In the replay nobody talks: the page does the talking.

The camera never moves until the eye opens at the very end.

New agents get a costume from their name or description (test, film or trailer, publish, letter). To choose one, edit `KIND` and `ROLE_KIND` at the top of `public/night.js`.

## Files

`clean.mjs` everything private is removed here. `collector.mjs` transcripts and commits to `data/activity.jsonl` and `data/stats.json`. `server.mjs` serves and streams. In `public/`: `main.js` clock, modes, pacing, dragging the snail. `words.js` signs, bubbles and the eight steps. `night.js` events into behaviour and acting. `page.js` the storybook page. `stage.js` drawing order, workshops, light, bubbles. `scene.js` the two layouts (`LAYOUTS`), hill, sky, dragon. `critters.js` the animals. `props.js` tools and finished pieces. `hand.js` the lettering. `sound.js` optional sound.
