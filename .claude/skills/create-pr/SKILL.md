---
name: create-pr
description: Checks the work, pushes the branch and opens or updates its pull request. Use when someone wants to share or send in their work, in developer words ("open a PR", "push this") or everyday ones ("share this", "I'm done", "show dad", "put it in the real game").
---

# Create a pull request

First settle who you are talking to. In a guided session, or when the person sounds non-technical, they are a **builder**: do the git steps quietly and speak in short, plain sentences ("I'm sending your changes to be looked at"). Otherwise they are a **developer**: be brief and technical. If you cannot tell, treat them as a builder.

Hard limits: only ever push the work branch, with an ordinary push. Never push to `main`, force-push or merge.

## 1. Get on a branch and commit

- `git remote get-url origin` fails: the game is only on this computer. Say it needs a GitHub repo before it can be shared, and stop.
- Run `git fetch origin +refs/heads/main:refs/remotes/origin/main`.
- On `main`: create a branch from where you are, which keeps unsaved edits. Builder: `<name>-YYYY-MM-DD`, lower case, with `-2` and so on if taken. Developer: a short name for the change.
- Commit the unsaved work with a plain-English message. For a developer, leave out edits unrelated to this change and mention them.

Done when `git log origin/main..HEAD` shows the work. If it shows nothing, say there is nothing new to share and stop.

## 2. Check for project setup files

Builders only. Run `git diff --name-only origin/main...HEAD`. Stop, without pushing, if it lists any of these:

- anything in `.github/`, `.githooks/` or `.claude/`
- `.gitattributes`, `CLAUDE.md`, `check.js`, `dev.js`, `vite.config.mts`, `tsconfig.json`, `package.json`, `package-lock.json`

Tell the builder a file that runs the project has changed, so the owner needs to decide first. Name the file, and say what changed, for the owner. Continue only when the owner says so.

## 3. Run the checks

Run `node check.js` and `npm test`. In the template repo (it has a `starters/` folder), run them inside each starter that changed, plus anything else `.github/workflows/check.yml` runs for the changed files.

- `node_modules` missing: `npm ci`. Browser missing: `npx playwright install chromium`.
- A check fails: fix it, commit, and run both again. If the fix changed files, repeat step 2 for a builder. If you cannot fix it, report what is broken and stop without pushing.

Done when every check passes on the committed work.

## 4. Push

Run `git push -u origin <branch>`.

- Rejected because GitHub has newer commits on this branch: `git pull --no-rebase origin <branch>`, repeat step 3, push again.
- Any other failure: stop and show the exact error. Tell a builder to ask the owner for help.

## 5. Open or update the pull request

Write the body to a temporary file outside the repo. Describe only what `git log origin/main..HEAD` and the diff show, in words someone who does not code can follow, for a developer's work too:

- **What changed:** one bullet per change a player would notice, then any others.
- **Ideas built:** boxes ticked in `IDEAS.md`, if any.
- **How to try it:** `git fetch`, `git checkout <branch>`, `npm ci`, `node dev.js`, then open the address it prints. Say what to do in the game to see the change.

Title: short and plain, such as "Pink rocket and faster stars". Start a builder's title with their name.

Then run `gh pr list --head <branch> --base main --state open --json number,url`:

- **One is open:** the push updated it. Refresh its text with `gh pr edit <number> --title <title> --body-file <file>`, keeping anything a person added by hand.
- **None is open:** `gh pr create --base main --head <branch> --title <title> --body-file <file>`.
- **`gh` is missing or signed out:** give the link `https://github.com/<owner>/<repo>/compare/main...<branch>?expand=1` with the title and body to paste in.

## 6. Watch the checks and report

Wait about 30 seconds for the checks to start, then run `gh pr checks <branch> --watch`. If one fails because of this work, go back to step 3. "No checks reported" after a second try means the repo has none: say so.

Finish with the link, the check result and the next step:

- **The repo owner's own work:** they can merge it once the checks pass.
- **Anyone else's:** the owner reviews and merges it.

Tell a builder it is sent, and to show the owner. It joins the real game only after the owner merges it.
