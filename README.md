# Game template

Makes new browser games. Pick a starter, which is a small game that already works, and turn it into your own.

New computer? Follow [SETUP.md](SETUP.md) first.

## Make a new game

Open Claude in this folder and say "let's make a new game". It asks a few questions and does the rest.

Or run the wizard yourself:

```sh
node new-game.js          # asks for each answer
node new-game.js --help   # every option
```

The game gets its own folder next to this one. It can stay on your computer or go on GitHub too. Nothing goes online until you say yes.

## Starters

| Starter                              | What it is                                                       |
| ------------------------------------ | ---------------------------------------------------------------- |
| [`starters/canvas`](starters/canvas) | A star-catching game drawn on a canvas, no runtime dependencies  |
| [`starters/phaser`](starters/phaser) | A run, jump and shoot side-scroller in Phaser 4, gamepad support |

To add one, make a folder in `starters/`, list it in `starters/starters.json` and add it to `.github/workflows/check.yml`.

## Working with Claude

Open Claude in your game's folder. By default it works as a developer assistant. These skills come with every new game, and you can ask for them in your own words:

| Skill            | Say something like         | What it does                                             |
| ---------------- | -------------------------- | -------------------------------------------------------- |
| `/start-session` | "I want to work on my game" | A guided session in plain language, for non-coders       |
| `/create-pr`     | "Share this"               | Checks your work and sends it to the owner to look at    |

`/new-game` works only in this template.

## Checks

```sh
node --test tests/new-game.test.js   # the wizard, and a game made from each starter
```

Each starter also has its own checks: see its `HACKING.md`.
