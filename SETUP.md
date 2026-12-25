# Setting up a new computer

You do this once. It takes you from nothing to a running game.

## 1. Install the tools

You need [Node.js](https://nodejs.org) 22 or newer (runs the game), [Git](https://git-scm.com) (saves your work), the [GitHub CLI](https://cli.github.com) (shares it) and [Claude Code](https://code.claude.com/docs/en/setup) (helps you build).

**Windows:** open PowerShell and run these one at a time.

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install GitHub.cli
irm https://claude.ai/install.ps1 | iex
```

**Mac:** use the links above.

Then close the window. On Windows, use **Command Prompt** from here on, as PowerShell can block some of these commands. On a Mac, open a new Terminal window.

## 2. Sign in to GitHub

Make a free account at [github.com](https://github.com) if you don't have one. Then run:

```sh
gh auth login -s workflow
```

Choose GitHub.com, then HTTPS, say yes to signing in Git, and sign in with the browser.

Tell Git who you are. This name and email are saved with your work, and anyone can see them in a public game. GitHub can give you a private email to use instead: see [github.com/settings/emails](https://github.com/settings/emails).

```sh
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## 3. Get a game

**To work on someone else's game:** ask them to invite you (on GitHub: the game's Settings, then Collaborators), and accept the email. Then, with their account name and the game's name:

```sh
gh repo clone OWNER/GAME
cd GAME
```

Use your own GitHub account. Someone using the owner's sign-in counts as the owner, so nobody is asked to review their changes.

**To make your own:** get this template, then follow "Make a new game" in the [README](README.md).

```sh
gh repo clone paoramati/brandon-game-template
cd brandon-game-template
```

## 4. Run it

In the game's folder:

```sh
npm install
node dev.js
```

Open the address it prints. Press Ctrl+C in the window to stop.

## 5. Build with Claude

In the game's folder, run `claude`, sign in the first time, and say "I want to work on my game".

The game's tests need their own browser. Claude installs it when it is first needed, or you can run `npx playwright install chromium`.
