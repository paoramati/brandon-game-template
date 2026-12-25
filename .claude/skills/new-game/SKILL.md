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
- **Where it lives**: this computer only (`no`), or also on GitHub, `public` or `private`. Public: anyone can see the code, and the game gets a free web page. Private: only people they invite can see the code; protecting `main` and the web page need a paid plan. If unsure, suggest this computer only: it can go online later.

## 2. Confirm

Run the command from step 3 with `--dry-run` in place of `--yes`. It checks the answers and changes nothing. If it rejects one, explain, ask again and rerun.

Tell them in plain words what it will make, where, and who will be able to see it. A private game's web page is still open to anyone if their plan allows one; add `--no-publish` if they do not want that. Then ask for a yes. Only a clear yes from the person counts.

## 3. Run it

`node new-game.js --name <name> --title <title> --starter <starter> --builder <who> --github <no|public|private> --yes`

It prints DONE, REFUSED, FAILED or SKIPPED for each GitHub step. Pass on exactly what was and was not set up, above all if `main` is not protected or there is no web page. If something failed, the game on their computer is still fine: help fix the cause, then run the `--finish` command it printed.

To put an existing local game on GitHub, use `node new-game.js --finish --name <name> --github <public|private>`, with the same dry run and yes first.

## 4. Get it playing

In the new folder run `npm install`, then start `node dev.js` in the background and give them the address it prints. Tell them to open the new folder in Claude next time, and to say "I want to work on my game".
