# The Hill Woke Up

A tiny village sits on a grassy hill. At dawn the hill opens one enormous eye, unfolds its wings and takes off with everybody still on its back.

You fly the hill.

![The eye opens beside a sheep](docs/pictures/eye.jpg)

**Play it:** https://aidanallman.github.io/the-hill-woke-up/

Works in a normal browser on a phone or a computer.

- Phone: drag a finger where you want to go.
- Computer: move the mouse, or use the arrow keys.
- Lean gently. Tip the tea and the sheep start to slide.
- Fly under anyone floating on an umbrella and they land back on the grass.
- Get at least ten home to the lighthouse, or nobody can ring the bell.

**Watch it being made:** https://aidanallman.github.io/the-hill-woke-up/watch/

A small studio of AI agents built this overnight. The page above replays their night on the hill, made from the real log of what each one did.

| | |
|---|---|
| ![Taking off](docs/pictures/take-off.jpg) | ![Umbrellas by the waterfalls](docs/pictures/umbrellas.jpg) |
| ![The storm](docs/pictures/storm.jpg) | ![The night shift, the view of the team at work](docs/pictures/night-shift.jpg) |

## What is inside

Everything is made by code: the dragon, the village, the world, the music and the sounds. No downloaded models, pictures or recordings. It uses [Three.js](https://threejs.org) to draw.

| Folder | What it holds |
|---|---|
| `src/dragon` | the dragon, its skin, wings and the way it moves |
| `src/village` | sheep, people, houses, and what makes them slide |
| `src/world` | hills, clouds, stones, storm, the other dragons, home |
| `src/game`, `src/ui` | flying, camera, story, signs and the postcard |
| `src/audio` | the band and every sound |
| `live`, `watch` | the animated view of the studio at work |
| `qa` | test players, AI judges and what they said |

The judges in `qa/judges` are AI. Forty made-up people, played by a language model, using real taps and keys on the real game.

## Run it yourself

    npm install
    npm run dev

Then open http://localhost:5210

## Licence

MIT. See [LICENSE](LICENSE).
