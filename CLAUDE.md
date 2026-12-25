# Game template

Each folder in `starters/` is a complete small game for one framework. `new-game.js` copies one, plus the shared skills, into a new game's own repo.

If someone sounds non-technical or unsure, offer a guided session (the `start-session` skill). Otherwise work as a normal developer assistant.

## Working on a starter

- Work from inside the starter's folder. Its `CLAUDE.md` has its commands and conventions.
- Run its `node check.js` and `npm test` before saying something works.
- Keep each starter self-contained, since it is copied whole. Duplication between starters is fine; imports or links to files outside the folder break the copy.
- `starters/starters.json` lists the starters the wizard offers. A new starter needs a folder and an entry, and a place in CI.
- A starter's `.github/`, `CLAUDE.md` and docs are for the games made from it. The root ones are for this repo.

## Shared skills

`.claude/skills/` is copied into every new game, except `new-game`. Write those skills for a game at the repo root, for any builder.

## Changes

`main` changes only through a pull request. Use the `create-pr` skill.

## Agent skills

### Issue tracker

Issues and specs live in this repo's GitHub Issues, which are public. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, unchanged. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
