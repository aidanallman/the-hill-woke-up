# Trailer music, 34 seconds

File: `deliverables/raw/trailer-music.wav`, 48 kHz stereo, -14 LUFS, true peak -1.9 dB. The sound effects listed below are already in it.
`trailer-music-only.wav` is the same cue with no effects, for a cut that brings its own.

Times were measured in the finished file. Cut picture to these.

| Time | What you hear | What it wants on screen |
|---|---|---|
| 0.13 | Quiet whistle, birds, one far sheep | The meadow, nothing wrong |
| 3.0 | Low creak starts softly, strongest from 3.2 | The eye opens |
| 5.2 | One worried bleat | The tiny sheep notices |
| 6.00 | Ground tears, one deep thud | Turf splits |
| 7.5 | First wing thump | First downstroke |
| 9.01 | Theme opens, second wing thump | Out of the cloud into sunrise. Hard cut |
| 14.50 | Second line of the tune | Change of place |
| 18.6 | Theme lands and lets go | Last calm shot |
| 20.0 | Music drops away, hooves skid | A sheep starts sliding |
| 20.6 | Panicked bleat over plucked bass | Its face |
| 21.55 | Squeaks | Clinging to the rim |
| 22.35 | Small worried bleat, then almost nothing | Hold still |
| 23.02 | Run up | Start the swoop |
| 24.01 | Full peak, a whole tone higher | The herd. Biggest shot. Hard cut |
| 25.76 | Highest note, dragon call begins under it | The dragon with other hills |
| 27.51 | The tune comes down | |
| 29.26 | Last phrase | |
| 31.01 | Last chord, bell | End card |
| 31.67 | Solo whistle, the three notes | Name of the game |
| 32.75 | One happy bleat | |
| 33.0 to 34.0 | Fades to silence | |

From 9.01 to 20 a bar is 1.375 s. From 24.01 to 31 a bar is 1.75 s. Cuts on those bars will sit with the music.

# Live view music, 26 seconds

File: `deliverables/raw/liveview-music.wav`, -18 LUFS, a night in the workshop. Quieter than the trailer on purpose.

| Time | What you hear |
|---|---|
| 0.2 | Harp alone, a small fire ticking |
| 2.54 | Dulcimer plays the tune, humming under it |
| 11.86 | Whistle takes over |
| 21.17 | Winding down |
| 23.5 | Last chord |
| 25.0 to 26.0 | Fades to silence |

Make them again: `node tools/audio/render.mjs --cue trailer --lufs -14 --out deliverables/raw/trailer-music.wav`, and `--cue liveview --lufs -18`. Check the times with `tools/audio/hits.py`.
