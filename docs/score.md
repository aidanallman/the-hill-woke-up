# The score

Everything is made in code. No recordings, no samples from anywhere. I cannot hear, so each claim here comes from a measurement or from reading the notes.

## The tune

D major, 6/8, sixteen bars. Lengths are in eighth notes.

    A1  D5 2  E5 1  A5 3  | B5 2  A5 1  F#5 3 | G5 2  F#5 1  E5 2  D5 1 | E5 5
    A2  D5 2  E5 1  A5 3  | B5 2  D6 1  A5 3  | G5 2  E5 1  F#5 2  E5 1 | D5 5
    B1  F#5 2 A5 1  D6 3  | C#6 2 B5 1  A5 3  | B5 2  A5 1  G5 2  B5 1  | A5 5
    B2  D6 2  E6 1  F#6 3 | E6 2  D6 1  B5 3  | A5 2  F#5 1 G5 2  E5 1  | D5 5

The seed is three notes, D E A, long short long. A child can whistle it after one hearing. The dragon sings the same three notes, the far hills ring them back on bells, and the storm and the needles are built from them.

**Why I think it holds.** 44 notes: 29 steps, 9 thirds and 5 leaps, all of them fourths. Every leap is followed by a step or a turn back. That is the ordinary recipe of tunes people keep: mostly walking, a few clear jumps, each jump paid back. The range is a tenth, wide for a hum but the same as many folk airs.

**Shape.** The first two lines start the same and end differently: an open question on E, then an answer on D. The second half lifts the same rhythm to D6, then to F#6. That top note is touched once, in bar 13 of 16. Londonderry Air saves its highest note for the last quarter too. The long note in every fourth bar is where the whistle breathes and the other hills answer.

**Risk.** The rhythm long short long is very common in 6/8, so the tune leans on its pitches to be itself.

## Harmony

    A  D | G, D/F# | Em, G | Asus, A | Bm | G, D/F# | Em, A | D
    B  D/F# | A/E, F#m | G, Em | Asus, A | G with the tune's F# on top | A/C#, Bm/D | D/A, A7 | D

The second line meets the same melody with B minor under it, so the repeat feels like a new thought. `node tools/audio/harmony.mjs` reads every part for parallel fifths and octaves, clashes on strong beats and notes out of range. Two small things remain and both are meant: a held note over a moving chord in the climb, and the jig doubling its bass for one bar.

## What each part of the flight does

| Part | Key | Beats a minute | Music |
|---|---|---|---|
| Meadow | D | 45 | One whistle with long rests for birds, a far chapel bell, a little humming on the last time round |
| Waking | D | 40 | Follows the dragon's own times. Low note at 0.5 s, strings from 1.9, silence at the crouch, the three notes in low strings on the launch at 5.0, one step higher on the second beat at 6.65 |
| Climb | A, wanting D | 40 | Holds until the hill is about a second from the cloud top, then a run up. The theme opens on the crossing itself |
| Cloud sea | D | 64 | Everybody once, then light: whistle, harp, humming |
| Needles | D | 104 | The tune as a jig on hammered dulcimer, bodhran, plucked bass, whistle for the third strain |
| Weather | B minor | 88 | The tune's shape low in the cellos, drums that go two against three, choir |
| Herd | E | 59 | The whole band a tone higher. Bells answer from left and right in every long bar. The dragon calls and is answered |
| Home | D | 43 | Low strings, harp, then the whistle alone while the hill curls up |
| Lonely | B minor | 40 | Solo cellos, no bell |

## Checking it

- `tools/audio/ears.py` one sound: pitch, tone, attack, clicks. `tools/audio/spec.sh` a wall of spectrograms.
- `tools/audio/render.mjs` any mix to WAV. `tools/audio/mix.py` level and tone balance of a mix.
- `tools/audio/record.mjs` flies the real game silently and saves every sound it asked for. `render.mjs --log` turns that into a WAV that fits the captured picture.
