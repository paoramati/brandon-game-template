---
name: new-game
description: Makes a brand-new game from a starter. Use when someone wants to start a new game ("let's make a new game", "I want to make a game", "start a new project"), or asks what kinds of game they can begin from.
---

# Make a new game

`new-game.js` in this repo does the work. Gather its answers, get a yes, run it. Speak plainly and skip technical words unless the person uses them.

## 1. Gather the answers

Take what they already told you and ask for the rest, a question or two at a time:

- **Title**: what players will see.
- **Name** for the folder: suggest one from the title, like `sky-hop` for "Sky Hop".
- **Starter**: run `node new-game.js --list` and offer each with its description. Recommend one if they describe a game.
- **Who is making it**: optional. It goes in the README, so use a first name or nickname for a child.

## 2. Confirm

Show the answers and where the game will go (beside this folder). Ask for a yes.

## 3. Run it

`node new-game.js --name <name> --title <title> --starter <starter> --builder <who> --github no`

It checks every answer before it writes anything. If it rejects one, explain, ask again, and rerun.

## 4. Get it playing

In the new folder run `npm install`, then start `node dev.js` in the background and give them the address it prints. Tell them to open the new folder in Claude next time, and to say "I want to work on my game".
