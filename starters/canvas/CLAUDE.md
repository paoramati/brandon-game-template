# My Game

TypeScript + Vite game drawn on a 2D canvas. `HACKING.md` says which folder holds what. `IDEAS.md` is the wish list.

If someone sounds non-technical or unsure, offer a guided session (the `start-session` skill). Otherwise work as a normal developer assistant.

## Commands

- `node dev.js`: dev server with live reload, on http://localhost:5173 or the next free port. Check whether it is already running first.
- `node check.js`: type check. Run after every change.
- `npm test`: build, then browser smoke tests. Update a test when the game changes so it no longer fits.

Run both checks before saying something works, and keep the game playable between changes.

## Conventions

- No runtime dependencies.
- Game rules go in `src/sim/`, drawing in `src/render/`. Drawing never changes game state.
- Numbers worth playing with go in `src/data/tuning.ts`, marked `TWEAK ME`.
