# My Game

Phaser 4 + TypeScript + Vite side-scroller. `HACKING.md` says which folder holds what. `IDEAS.md` is the wish list.

If someone sounds non-technical or unsure, offer a guided session (the `start-session` skill). Otherwise work as a normal developer assistant.

## Commands

- `node dev.js`: dev server with live reload, on http://localhost:5173 or the next free port. Check whether it is already running first.
- `node check.js`: type check. Run after every change.
- `npm test`: build, then browser smoke tests. Update a test when the game changes so it no longer fits.

Run both checks before saying something works, and keep the game playable between changes.

## Conventions

- This is Phaser 4; most examples online are for Phaser 3. The matching docs are in `node_modules/phaser/skills/`: read the matching `SKILL.md` before writing code for physics groups and overlaps, input, particles, cameras, tilemaps or textures.
- The screen is 480 x 270, scaled up. Work in those pixels.
- Don't assume one player. The level holds a list of players, each with its own `Controls`.
- When two groups overlap, Phaser may pass the pair either way round. Tell them apart by type, not argument order.
- Numbers worth playing with go in `src/data/`, marked `TWEAK ME`.
- `window.game` is there for the browser tests. A new feature's tests go in their own file, since files run in parallel.
- After changing how anything looks, run `node shots.js` and look at `shots/sheet.png`. Its scenes are in `shots.scenes.js`.
