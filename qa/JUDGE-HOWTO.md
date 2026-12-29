# How to play, for judges

You play a browser game in turns, and you see only pictures. Run these from the game's folder.

    node qa/pad.mjs open --id YOURNAME --device phone     (or laptop)
    node qa/pad.mjs do --id YOURNAME "press 0.5 0.5; wait 2"
    node qa/pad.mjs close --id YOURNAME

Each `open` and `do` prints the path of one picture. Open it and look. It reads left to right, then top to bottom, and the play time is under each frame. The game waits for you between commands.

Positions go from 0 to 1 across the screen: `0 0` is top left, `1 1` is bottom right. Put several actions in one command with `;`, up to 20 seconds of play at a time.

| Action | Phone | Laptop |
|---|---|---|
| `press x y` | tap | click |
| `point x y` | | move the mouse |
| `drag x y` | finger slides to x y and stays down (if it was up, it lands at 0.5 0.7 first) | mouse button held while moving |
| `drag x1 y1 x2 y2` | finger lands at the first spot, slides to the second | same with the mouse |
| `lift` | finger up | button up |
| `key NAME seconds` | | hold a key, for example `key ArrowUp 1.2` (two at once: `ArrowUp+ArrowLeft`) |
| `wait seconds` | let time pass | let time pass |

A finger, button or mouse position stays where you left it until you change it. A session closes after 15 minutes without a command. If all three places are taken, `open` waits.
