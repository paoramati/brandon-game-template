# Working on the game

The game is TypeScript and [Phaser 4](https://phaser.io), built with Vite. You need Node 22 or newer. Run `npm install` once.

## The loop

1. In the project folder, run `node dev.js`
2. Open the address it prints (usually http://localhost:5173)
3. Edit a file in `src/` and save. The page reloads by itself.
4. If you make a mistake, a red box appears at the bottom of the game with the error.

## Controls

| Action | Keyboard      | Gamepad             |
| ------ | ------------- | ------------------- |
| Move   | Arrows or A/D | Left stick or D-pad |
| Aim up | Up or W       | Left stick or D-pad |
| Jump   | K or Space    | A                   |
| Shoot  | J or X        | X                   |

## Good things to change first

Search `src/` for `TWEAK ME`.

- `src/data/tuning.ts`: speeds, lives and colours. Change one number, save, and watch what happens.
- `src/data/level.ts`: the level, drawn with letters. Add an `e` for another enemy.
- `src/audio/sound.ts`: the sounds.

## Where things are

| Folder          | What is in it                                      |
| --------------- | -------------------------------------------------- |
| `src/data/`     | numbers, colours and the level                     |
| `src/scenes/`   | the title screen, and the level with its rules     |
| `src/entities/` | the player and the enemies                         |
| `src/art/`      | pictures, drawn with code (image files work too)   |
| `src/audio/`    | sounds                                             |
| `src/core/`     | screen size, keyboard and gamepad                  |

## Checks

```sh
node check.js   # type check
npm test        # build, then the browser tests (npx playwright install chromium, once)
node shots.js   # pictures of the game in shots/, to judge how it looks
```

## Sharing a change

Changes go on a branch and reach `main` through a pull request. GitHub then checks the game, and publishes it if publishing is set up.
