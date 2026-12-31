# Dry Run

A touch arcade game for SERVPRO Team Fox. Water runs down a carpet in narrow and wide bands. Drag the green wand to extract it before it reaches the hardwood.

## Play

Open `index.html` in any modern browser. No install or server needed. Keep `index.html`, `game.js` and `assets.js` in the same folder.

- Touch or mouse: drag the wand
- Keyboard: arrow keys or WASD, `1` air mover, `2` wide wand, `P` pause

## Rules

- Extracting water scores points and charges the air mover (slows the water) and the wide wand (double width).
- Clearing a whole band with no leaks raises the score multiplier. A leak resets it.
- Every 8 bands is a new job with faster water. Gray water starts at job 4, black water at job 7.
- The game ends when the floor damage bar fills.

- The top 10 scores are saved with player names in the browser of the device they were played on. They are not shared between devices.

## Change it

- Speed, spacing, suction and damage limits are in `TUNE` at the top of `game.js`.
- The art is rendered in Blender (Cycles) from the scripts in `blender/`, then packed into `assets.js` by `build.py`. The scripts expect `pip install bpy numpy pillow` and use paths under `/home/claude/game`, so adjust those first.
