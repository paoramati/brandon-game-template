# Coding standards

For reviewing a change. Anything a script can check belongs in `check.js`, the tests or CI instead.

- **Play where features meet.** For each thing the change adds, play it together with what it touches: dying, coming back, an enemy in the way, a plank, the edge of the level. Report what you saw, apart from what you only read.
- **What you see is what happens.** A shot that misses looks like a miss, and a hit looks like a hit. Judge it on enlarged pictures (`node shots.js`) as well as in the numbers.
- **One place per kind of thing.** Adding a weapon, enemy or vehicle means adding its own data and file. If the change makes the level scene learn about one particular kind, ask for that to move into the kind itself.
