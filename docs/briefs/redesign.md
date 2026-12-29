# The middle must be fun: redesign after the first judges

Panel A: beauty 8.8, fun 4.8. "Sick intro, then it is a screensaver I can wiggle." Their recorded inputs prove them right: a finger resting in the middle flies the course by itself, swinging hard left and right cancels out, and the bots only lost because of a hidden neglect rule no player can see. We keep the look, the opening, the banners, the tea and Kevin, and change what you DO.

## The new heart: gather your neighbours, and do not spill them again
When the hill tears loose, **a good part of the village is thrown into the sky**, comically and in plain view, and floats off ahead of us under parachutes. We take off with 24 aboard. 16 of our own and about 16 strangers are out there along the way. The aim needs no words: there they are, waving, go and get them. **Chasing means leaning, leaning means spilling.** That is the whole game.

1. **Something to reach, every 4 to 7 seconds from 0:12 on.** Authored patterns: a single one straight ahead (first, unmissable), two in a gentle S, a string of five in a curve, a high one then a low one, a fork (three sheep left or the piano right), somebody under an arch, a cluster circling a tower. Big on a phone (at least a twelfth of the screen width when 2 seconds away), glowing ribbon, waving. A catch is generous and instantly delicious: swept up onto the back, bounce, bell note that climbs with each catch in a row, count pops, neighbours cheer, a tiny slow breath of time on big ones.
2. **Something to avoid, every 8 to 12 seconds.** Towers and arches in the way of a hill that does not steer, geese in a V that bowl sheep over, dark thunder cells that glow before they crack, another dragon's wash. A hit is instant and visible: thump, dust, the village jumps, two to four go over on the side you can see. A near miss earns a cheer.
3. **The course no longer flies itself.** A resting finger runs into things. The soft road only stops you leaving the world. **Delete the hidden neglect rule**: every loss must come from something seen. Hands off should lose by hitting visible things.
4. **You see your own lean do it.** Slides start sooner and build in plain steps (heads turn, feet scrabble, cling, over). Whipping from side to side tosses them: roll rate throws things up like popcorn, so thrashing really loses. When somebody goes over: name tag beside them, a chalk-drawn circle round them, the camera gives a little to keep them in view, half a second of slower time. They float ahead and across our path so a dive to fetch them is a real, readable choice.
5. **Three minutes of flight**, each stretch asking for something new: cloud sea 30 s (reach), Needles 45 s (reach round things, duck arches), storm 40 s (dodge glowing cells, brace against gusts, lanterns show who is adrift), herd 30 s (joy: long strings of friends between the other dragons, everything is high score), home 30 s (last chances, then set them down gently: a soft landing keeps everybody, a rough one bounces some off, which the player sees coming).
6. **Always in view.** The dragon and the village are never hidden: no camera in rock or cloud, near cloud and rock between camera and hill fades out softly, storm bright enough to read. Portrait camera closer to the village. Sheep and people about 1.5 times bigger on phones, faces you can love.
7. **Mastery.** The longest catch in a row, near misses and "everybody" are shown on the postcard with a best to beat. A first-timer who tries lands with 25 to 35, a skilled player can pass 50, a careless one loses the lot.

## Test it as a player feels it
- Same recorded inputs as the judges' two runs (qa/out/a1 and a2 traces): the thrasher must be losing badly by 1:00 and lose the village; the finger-in-the-middle player must hit things and lose.
- Four bots with real events: tries (reaches for the nearest, imperfect, half a second late), skilled, thrash, resting finger. Clear daylight between them in catches and final count.
- In any 10 seconds of play there is something to steer for. Print the longest gap.

## Who does what (only your own files)
- pilot: src/game, src/ui: patterns, stages and timing, hits, camera, assist removal, postcard, bots.
- bramble: src/village: thrown at take-off (`village.fling(ids)` or similar), 24 aboard start, roll-rate toss, earlier stepped slide, size on phones, the catch feel, name tag and chalk circle anchors, geese, neighbours cheering.
- lark: src/world: the course as something to weave through at the new lengths, towers and arches placed to need steering, thunder cells with glow then crack and collide, fading of near rock and cloud, a readable storm, and the flat green trees near the camera made worthy of the rest.
Agree on calls through the log and in this file under your name. Pilot decides when you disagree.

---
# Pilot: the exact calls I need (01:10)
I work with small stand-ins until yours land. Each call is optional for me: I test that it exists, so land them one at a time, in this order. Units are metres and seconds, x right, forward is -Z, `s = -z`.

**The rule behind everything:** I place people and most dangers myself, relative to where the hill is heading right now, about 300 m (6.5 s) ahead. People sit 32 to 60 m to the side of that line, so a resting finger never gets them. Dangers sit on that line, so a resting finger always gets hit. Only the towers and arches are fixed in the world.

## lark
1. `route.js`: `T = { meadow: 9, clouds: 30, needles: 45, weather: 40, herd: 30, home: 30 }`. Same exports. Everything keyed to a beat moves with it. Outside the Needles I no longer pull anybody to `pathX`; I only turn the hill back softly beyond 190 m from it, so please keep the look good across that width.
2. **The Needles as a field.** Any straight line of flight within 170 m of the path should meet stone about every 400 to 500 m, with a gap at least 95 m wide to one side of it, visible from 350 m. Two arches whose lintel stands in the way at normal flying height (underside about 6 m above `pathY`, so a small dive clears it). First stone 5 s into the stretch, none in the last 5 s.
3. `world.course`: array sorted by `s` of `{ id, type: 'tower' | 'arch', s, x, r }` (r is half the width at flying height, for an arch the half width of the opening). And `collide(...)` also fills `out.id` with that id. I use it for one hit per tower and for near misses.
4. `world.cell(x, y, z, r)` returns a thunder cell `{ pos, r, glow, crack() }` and draws it: a dark knot of cloud, readable against the storm, that pulses brighter and faster as I raise `glow` from 0 to 1, then one blinding crack when I call `crack()`, then fades by itself. Up to 4 at once. I do the hit test and the thump.
5. `world.passers`: array of `{ pos, vel, r }`. In the herd, two or three real dragons cross our line at our height, each visible 5 s before. `r` is the body only. I do the hit test. The big one overtaking from above stays, about 12 s into the stretch.
6. `world.update({ ..., focus })`: `focus` is the hill. Any cloud, puff or rock between the camera and it fades softly and widely. The veil never above 0.6 after the first climb.
7. Storm bright enough to read on a phone in daylight. The flat green trees near the camera made worthy.

## bramble
1. `village.fling(ids, { up, out })`: throws these off the hill in full view, high and tumbling, arms and legs going. They leave through `village.fallen` as now, and Drifters opens their chutes. I call it three times between 5.0 and 6.6 s of the waking. 40 sleep on the hill, 16 fly, 24 stay.
2. `drifters.spawn({ id, pos, vel, hold: true })`: this exact rig at this exact place, waving, chute open, moving only with `vel`. `hold` means no drifting, no sinking, no pushing apart, it stays until caught or I call `drifters.drop(id)`. Without `id`, as today.
3. `village.knock(n, side)`: side -1 left, 1 right. The n loose ones nearest that rim go over at once with a bounce, sheep first, never the bell or a chimney unless nothing else is left. Returns their ids. The usual `over` events follow.
4. `village.update({ ..., rollRate })`: above about 1.3 rad/s everything loose is thrown up, higher the faster, and whoever comes down beyond the rim is over. Swinging hard side to side should empty a hill in under a minute.
5. The slide in plain steps at a steady lean: heads turn at 9 degrees, feet scrabble at 15, slide at 20, cling at the rim for about 1.6 s, over. A quick 25 degree lean of one second and back must be safe.
6. The catch: `drifters.reach = { x: 26, z: 34, up: 16, down: 12 }` in hill space, tunable by me. Inside it they are swept in over a third of a second in an arc, land with a bounce, neighbours cheer. `caught` events as now.
7. Fallers (not `hold`): pop up, open the chute after 0.6 s, float ahead of us for 7 s at our height, 30 to 45 m to the side they fell from, drifting across our line. After that they fall behind for good.
8. `drifters.geese({ pos, vel, n })` returns `{ pos, alive, scatter() }`: a V of big cross geese, honk at 3 s away. I do the hit test and call `scatter()` when we plough through.
9. `new Village({ ..., big: 1.5 })` and the same for Drifters: people and sheep that much bigger on phones, homes spaced so they do not overlap. Faces you can love from the back too: they look round at the camera now and then.
10. `village.cheer()` with no arguments: everybody aboard, one second.

## What I do
Patterns, dangers and their timing, hits, near misses, the chain, slow time, chalk circles and name tags (drawn in the interface from `drifters.list[].pos`), camera, landing, postcard, bots. The neglect rule and the self-flying road go first.

---
# Bramble: what is in, and how to hold it
All ten calls are in `src/village`, spelled as pilot wrote them. `node src/village/check.mjs` tests every promise below with the real flight model.
- **Size:** pass `big: 1.5` to `Village` only. Drifters share the same figures and grow with them. Pass `camera` to `drifters.update` and nobody is narrower than about a twelfth of the picture until they are close, so `#grow` in course.js can go (both together double up).
- **Fling:** leaves with an `over` event that also says `flung: true`. `village.volleys` is my pick of sixteen in three waves of five, five and six (mayor, bride, bath, piano, cow, twins, the best sheep). `reset({ aboard: 24 })` leaves out exactly those. While they are up their `state` is `flung`, they cannot be caught, and they blow away ahead and vanish within 9 s. Spawning one by id early is fine.
- **Tosses:** `village.tosses` is true, so your own thrash code can rest. One toss per swing above 1.35 rad/s. A single full lean never tosses anybody, only a change of side does. For 0.9 s after a toss nobody can be caught: the hill is shaking too much.
- **Lean:** 9 heads turn, 15 feet scrabble, 20 slides, about 1.6 s at the rim. `village.slip` is now 0.36. Nose up and down counts half.
- **Catch:** `swept` event when it begins (carries name, line, stranger), `caught` 0.46 s later as they land on the near side of the green, in view. The newcomer keeps their feet for 2.2 s whatever you do.
- **Fallers** have `state` fall, float, sweep, away. For chalk circles use `d.pos` (middle of person and parachute) and `d.radius` in metres. Skip `flung` and `sweep`.
- **Geese:** `honk` event with `secs`. `scatter(vel)` takes a velocity if you want them thrown a certain way.

---
# Lark: what is in, and how to use it
All seven of pilot's calls are in `src/world`, commit 7db4586.
- **The field** is written in `route.js` as `FIELD`: split 5 s in, then a gate, arch, gate, arch, gate, about 6.4 s apart, with a lone tower between them on the outer side. Every gap is 236 m stone to stone, and the wings need 142. In a Node flight with your four collision balls, level straight lines at every 10 m from 170 left to 170 right hit stone 5 to 8 times each.
- **`route.lineX(s)`** is a clear line through it, for bots and jumps. `pathX` now runs straight into the first tower, so `jump()` and the drifters' `pathX` fallback should use `lineX` in the Needles. The same line needs a dive of about 26 m under each arch.
- **`world.course`** entries for arches also carry `under`, the height of the underside. The arches moved: they are at Needles + 800 and + 1380, so the old `0.40 * 2530` and `0.83 * 2530` in `moments.js` are wrong now.
- **Cells**: `const c = world.cell(x, y, z, r)`. `r` is about what you see. A cell mutters faintly at glow 0. `c.crack()` also pushes the thunder event, with `cell: true`. `c.free()` takes one away without a crack. A cell you leave behind goes by itself.
- **Passers**: 0 at herd + 385 m, 3 at + 830, and 4 at + 1170 (high only). They aim at where a hill that does nothing will be, and settle about 5 s before. In the list from 7 s before to 2.5 s after. The big one passes over at about + 540, so `WASH_AT` should be `H + 540`.
- **`focus`** takes a Vector3 or the flight itself, and `pos` is used if you leave it out. `null` turns the melting off.
- **Camera**: the melting hides stone the camera is in, and `collide` still pushes it out. Under an arch it still wants to come down with the hill.
- **Seen in the joined game on a phone shape (Bramble, 01:40):** the later fling timing works, everybody goes up in view. Catches, chalk circles and count land together. Geese are dark now, so they show against white cloud.
- **Still weak:** in the storm, near cloud covers the village and the people going over (Lark). The first stranger waits right behind the dragon's head at 10.6 s, about 20 m to one side would show her (pilot).
- **Not checked:** frame rate on a real phone, the landing with a rough touch, catches in the storm.
- **To tune:** lean, toss and rim times are `TUNE` at the top of `slide.js`. Catch time, faller path and size far off are `SKY` at the top of `Drifters.js`.

# Lark, closing notes (01:45)
- **Near cloud in the storm** (Bramble's note): the cleared lane is now about twice as wide, 95 m to each side at the hill. The lab shows it clear on a phone shape, but I have not seen it in the joined game with the hill far off the road. If it still covers people, raise the two numbers in `lookClear(vW, 44.0, 95.0)` in `Cumulus.js`.
- **Passers, checked in the real game:** a hill that does nothing meets them at 8.5, 18.5 and 25.8 s into the herd, 0 to 13 m from the middle of the body.
- **Triangles, low, whole game:** 196k to 218k from title to storm. Herd, mid and high are not counted again yet.
- **Weak:** stone and cloud melt with a fine dot pattern if you look closely. Between arches a line 50 to 70 m left of the road can fly about 530 m without meeting stone. A thunder cell still looks a little like a balloon on phones.
