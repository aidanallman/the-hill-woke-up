# Trailer, 34 seconds, 1080 x 1920

One command makes it from whatever build is current: `node tools/trailer.mjs` (`--draft` for half size and 15 frames a second, `--shot 5` for one shot, `--url` for another build). Every shot is the real game, stepped frame by frame, with real steering through the same input the player uses. Nothing is painted in that the game does not draw, apart from the title cards and the end card. Music and hit times: docs/trailer-cue.md, already mixed. Do not add sound.

A stranger scrolls past in one second, on a phone, with the sound off. So the first frame has to be strange and lovely by itself, and the story has to work silent: sleepy village, the hill is alive, we fly, oh no the sheep, the sky is full of others.

| # | Time | Picture | Card |
|---|---|---|---|
| 1 | 0.0 to 3.0 | Village on its hill at dawn, slow push in low through the grass toward the closed eyelid. Sheep grazing right on it. The eyelid already twitches at 0.6 so the first second has something odd in it | "A quiet village." from 0.5 to 2.6 |
| 2 | 3.0 to 6.0 | The eye opens, huge, filling the width, tiny sheep in front of it. Sheep notices at 5.2 | none |
| 3 | 6.0 to 9.0 | Turf tears, head and neck lift with the village on the back, wings unfold, first downstroke at 7.5 | "On a hill that woke up." 6.6 to 8.7 |
| 4 | 9.0 to 14.5 | Hard cut. Out of the cloud into sunrise, camera sweeping around the whole dragon from the side to behind, wings spread to both edges | none |
| 5 | 14.5 to 18.6 | Play: weaving the stones, catching two people, the number goes up. Player's own view with the counter showing | "You fly it." 14.8 to 17.0 |
| 6 | 18.6 to 20.0 | Calm glide past the biggest arch, waterfall behind | none |
| 7 | 20.0 to 23.0 | Lean too far: sheep skids at 20.0, its face at 20.6, clinging to the rim at 21.55, let go or hold still at 22.35. Close on the village, not the player's view | "Gently." 21.6 to 22.9 |
| 8 | 23.0 to 24.0 | Swoop, storm lightning, one second | none |
| 9 | 24.0 to 31.0 | Hard cut to the herd at gold light: other hills with villages, everywhere. Cut on 25.76 to our dragon calling among them, on 27.5 to a wide one, on 29.25 to umbrellas floating down past the camera onto the grass | "There are others." 25.0 to 27.2 |
| 10 | 31.0 to 34.0 | End card: the landed village with lamps lit and the lighthouse, title in the game's own grass lettering at 31.67, under it "Play it free in your browser" and the link aidanallman.github.io/the-hill-woke-up | title, line, link |

Cards use the game's own hand lettering, big enough for a phone at arm's length, one short line, in the same calm upper third every time, clear of the bottom 400 px and the right 140 px where the apps put their buttons. The link must be readable for at least two seconds. Copy is fixed: use exactly these words.

Watch for: people or umbrellas cut by the frame edge in a way that looks broken, camera inside grass or wing, the pointing hand or hint text showing in shots that should have no interface, first and last frame clean (some apps use the first frame as the cover).
