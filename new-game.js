// Makes a new game from one of the starters. Run: node new-game.js
// It asks for anything not given as an argument. See: node new-game.js --help
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { parseArgs } = require("node:util");

const starters = require("./starters/starters.json");
const starterList = starters.map((s) => `  ${s.name}: ${s.description}`).join("\n");

const HELP = `Makes a new game from a starter. Asks for anything you leave out.

  node new-game.js --name sky-hop --title "Sky Hop" --starter canvas --github no

  --name      folder and repo name: lower-case letters, numbers and dashes
  --title     the title players see
  --starter   which starter to copy (--list shows them)
  --builder   who is making it (optional, goes in the README)
  --github    no (this computer only), public or private
  --into      folder to put the game in (default: beside this template)
  --no-publish  do not put the game on the web
  --yes       agree to the GitHub steps without being asked
  --dry-run   show what would happen, and change nothing
  --finish    put a game that is already on this computer on GitHub,
              or finish off GitHub steps that failed (needs --name and --github)
  --list      show the starters

Starters:
${starterList}`;

const options = {
  name: { type: "string" },
  title: { type: "string" },
  starter: { type: "string" },
  builder: { type: "string" },
  github: { type: "string" },
  into: { type: "string", default: path.join(__dirname, "..") },
  "no-publish": { type: "boolean" },
  yes: { type: "boolean" },
  "dry-run": { type: "boolean" },
  finish: { type: "boolean" },
  list: { type: "boolean" },
  help: { type: "boolean" },
};

// Not copied into new games: the wizard itself.
const TEMPLATE_ONLY_SKILLS = ["new-game"];
const NOT_COPIED = ["node_modules", "dist", "test-results", "shots"];

/** A problem to explain to the person, not a bug. */
class Stop extends Error {}
const stop = (message) => {
  throw new Stop(message);
};

/** Runs a program and gives back what it printed. Throws with its error message if it fails. */
function run(command, args, { cwd, input } = {}) {
  const { status, stdout, stderr, error } = spawnSync(command, args, { cwd, input, encoding: "utf8" });
  if (error) throw new Error(error.code === "ENOENT" ? `${command} is not installed` : error.message);
  if (status !== 0) throw Object.assign(new Error((stderr || stdout).trim() || `${command} failed`), { status });
  return stdout.trim();
}
const works = (...args) => {
  try {
    run(...args);
    return true;
  } catch {
    return false;
  }
};

// Each answer: the question to ask, and what is wrong with a reply (nothing if it is fine).
const questions = {
  name: {
    ask: "Name for the folder and repo (like sky-hop)",
    wrong: (v) => {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) || v.length > 60)
        return "The name can only use lower-case letters, numbers and single dashes, like sky-hop.";
      if (/^(con|prn|aux|nul|(com|lpt)[0-9])$/.test(v)) return "Windows does not allow that name for a folder.";
    },
  },
  title: {
    ask: "Title players will see",
    wrong: (v) => (!v.trim() || /[\r\n]/.test(v) ? "The game needs a title, on one line." : undefined),
  },
  starter: {
    ask: `Starters:\n${starterList}\nWhich one`,
    wrong: (v) => (starters.some((s) => s.name === v) ? undefined : `There is no starter called "${v}". Choose one of:\n${starterList}`),
  },
  builder: { ask: "Who is making it (Enter to skip)", optional: true, wrong: () => undefined },
  github: {
    ask: "Put it on GitHub (no, public or private)",
    wrong: (v) => (["no", "public", "private"].includes(v) ? undefined : "For --github, choose no, public or private."),
  },
};

/** Fills in the missing answers by asking, or stops if nobody is there to ask. */
async function getAnswers(given) {
  const answers = { ...given };
  const needed = given.finish ? ["name", "github"] : Object.keys(questions);
  const rl = process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : undefined;
  try {
    for (const key of needed) {
      const { ask, wrong, optional } = questions[key];
      if (answers[key] === undefined && rl) {
        do {
          answers[key] = (await rl.question(ask + ": ")).trim();
          if (wrong(answers[key])) console.log(wrong(answers[key]));
        } while (wrong(answers[key]));
      } else if (answers[key] === undefined) {
        if (!optional) stop(`Missing --${key}. ${wrong("") ?? ""}`);
      } else if (wrong(answers[key])) stop(wrong(answers[key]));
    }
  } finally {
    rl?.close();
  }
  return answers;
}

/** Everything that could stop the game being made, checked before anything is written. */
function checkComputer({ into, folder, finish }) {
  if (!fs.existsSync(into)) stop(`The folder ${into} does not exist.`);
  if (finish) {
    if (!fs.existsSync(path.join(folder, ".git"))) stop(`There is no game at ${folder}.`);
    if (run("git", ["branch", "--show-current"], { cwd: folder }) !== "main") stop("Switch the game to its main branch first: git checkout main");
  } else if (fs.existsSync(folder)) stop(`There is already a folder at ${folder}. Choose another name.`);
  if (!works("git", ["--version"])) stop("Git is not installed. Get it from https://git-scm.com and try again.");
  if (!works("git", ["var", "GIT_COMMITTER_IDENT"]))
    stop('Git does not know who you are yet. Run these, then try again:\n  git config --global user.name "Your Name"\n  git config --global user.email "you@example.com"');
}

/** Names the owner, whose review other people's changes need. */
function addCodeowners(folder, owner) {
  const file = path.join(folder, ".github", "CODEOWNERS");
  if (fs.existsSync(file)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# Other people's changes need this person's review.\n* @${owner}\n`);
  return true;
}

function createLocally({ name, title, starter, builder, folder, owner }) {
  fs.mkdirSync(folder); // fails if it exists, so nothing is ever overwritten
  try {
    fs.cpSync(path.join(__dirname, "starters", starter), folder, {
      recursive: true,
      filter: (from) => !NOT_COPIED.includes(path.basename(from)),
    });
    const skills = path.join(__dirname, ".claude", "skills");
    for (const skill of fs.existsSync(skills) ? fs.readdirSync(skills) : []) {
      if (!TEMPLATE_ONLY_SKILLS.includes(skill)) fs.cpSync(path.join(skills, skill), path.join(folder, ".claude", "skills", skill), { recursive: true });
    }

    const fill = (file, from, to) => {
      const full = path.join(folder, file);
      if (fs.existsSync(full)) fs.writeFileSync(full, fs.readFileSync(full, "utf8").replaceAll(from, () => to));
    };
    const html = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    fill("index.html", "My Game", html);
    fill("CLAUDE.md", "My Game", title);
    fill("README.md", "# My Game", `# ${title}${builder ? `\n\nMade by ${builder}.` : ""}`);
    for (const file of ["package.json", "package-lock.json"]) fill(file, '"name": "my-game"', `"name": "${name}"`);

    if (owner) addCodeowners(folder, owner);

    run("git", ["init", "-b", "main"], { cwd: folder });
    run("git", ["add", "-A"], { cwd: folder });
    // Windows has no "can be run" mark, and other computers ignore a hook without it.
    run("git", ["add", "--chmod=+x", ".githooks/pre-commit"], { cwd: folder });
    run("git", ["commit", "-m", `Start ${title} from the ${starter} starter`], { cwd: folder });
  } catch (error) {
    fs.rmSync(folder, { recursive: true, force: true }); // this run made it, so nothing of yours is in it
    stop(`Could not make the game, so nothing was kept: ${error.message}`);
  }
}

/** The GitHub account signed in to gh, or undefined. */
function githubAccount() {
  try {
    const reply = run("gh", ["api", "user", "--include"]);
    const scopes = reply.match(/^x-oauth-scopes:(.*)$/im)?.[1];
    return { login: JSON.parse(reply.slice(reply.indexOf("{"))).login, scopes };
  } catch (error) {
    // gh exits with 4 when it needs a sign-in.
    if (error.status === 4 || /HTTP 401|gh is not installed/.test(error.message)) return undefined;
    stop(`Could not reach GitHub, so nothing was changed: ${error.message}`);
  }
}

/** Stops before anything is written if GitHub would turn the game away. */
function checkGitHub(account, { name, folder, finish, github }) {
  if (!account) stop("You are not signed in to GitHub. Install gh from https://cli.github.com, run gh auth login, then try again.");
  if (account.scopes?.trim() && !/\bworkflow\b/.test(account.scopes))
    stop("Your GitHub sign-in cannot add the game's automatic checks. Run this, then try again:\n  gh auth refresh -s workflow");
  const repo = `${account.login}/${name}`;
  if (finish && works("git", ["remote", "get-url", "origin"], { cwd: folder })) {
    const origin = run("git", ["remote", "get-url", "origin"], { cwd: folder });
    const [, onGitHub] = origin.match(/github\.com[/:](.+?)(?:\.git)?\/?$/i) ?? []; // https or ssh
    if (onGitHub?.toLowerCase() !== repo.toLowerCase()) stop(`This game already belongs to ${origin}, not ${repo}.`);
    if (works("gh", ["api", `repos/${repo}`])) {
      const actual = run("gh", ["api", `repos/${repo}`, "-q", ".visibility"]);
      if (actual !== github) stop(`${repo} is ${actual} on GitHub, so use --github ${actual}.`);
    }
  } else if (works("gh", ["api", `repos/${repo}`])) stop(`You already have a GitHub repo called ${repo}. Choose another name.`);
}

// Rules on main. They are two sets because the owner skips only the second: GitHub does
// not let anyone approve their own pull request, but the checks must pass for everyone.
const onMain = {
  target: "branch",
  enforcement: "active",
  conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
};
const review = (needed) => ({
  type: "pull_request",
  parameters: {
    required_approving_review_count: needed ? 1 : 0,
    require_code_owner_review: needed,
    dismiss_stale_reviews_on_push: needed,
    require_last_push_approval: false,
    required_review_thread_resolution: false,
  },
});
const REPO_ADMIN = 5; // GitHub's id for the admin role, which only the owner has in a personal repo
const CHECKS_RULESET = {
  name: "Main: pull request and checks",
  ...onMain,
  rules: [
    { type: "deletion" },
    { type: "non_fast_forward" },
    review(false),
    {
      type: "required_status_checks",
      parameters: {
        strict_required_status_checks_policy: false,
        // Job names in every starter's check.yml. A name that never reports blocks all merging.
        required_status_checks: [{ context: "syntax" }, { context: "smoke-tests" }],
      },
    },
  ],
};
const REVIEW_RULESET = {
  name: "Main: owner reviews other people's work",
  ...onMain,
  bypass_actors: [{ actor_type: "RepositoryRole", actor_id: REPO_ADMIN, bypass_mode: "exempt" }],
  rules: [review(true)],
};

/**
 * The GitHub steps, in order. Each has the commands it runs, and may have:
 * already (true when an earlier run did it), needed (later steps are pointless without
 * it), id and after (skip this step if the one with that id failed), tries (for something GitHub takes a moment to notice).
 */
function onlineSteps({ name, github, folder, owner, "no-publish": noPublish }) {
  const repo = `${owner}/${name}`;
  const gitHas = (...args) => works("git", args, { cwd: folder });
  const protect = (what, ruleset) => ({
    what,
    already: () => run("gh", ["api", `repos/${repo}/rulesets`, "-q", ".[].name"]).split("\n").includes(ruleset.name),
    commands: [["gh", ["api", "-X", "POST", `repos/${repo}/rulesets`, "--input", "-"], JSON.stringify(ruleset)]],
  });
  const steps = [
    {
      what: `Create the ${github} repo ${repo}`,
      needed: true,
      already: () => gitHas("remote", "get-url", "origin"),
      commands: [
        ["gh", ["repo", "create", repo, `--${github}`]],
        ["git", ["remote", "add", "origin", `https://github.com/${repo}.git`]],
      ],
    },
    {
      what: "Send the game to GitHub",
      needed: true,
      // Once it is there, main moves on by pull request and this copy may be behind.
      already: () => works("gh", ["api", `repos/${repo}/branches/main`]),
      // Uses gh's sign-in, so it works whatever git itself has saved.
      commands: [["git", ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential", "push", "-u", "origin", "main"]]],
    },
    protect("Protect main: changes need a pull request with passing checks", CHECKS_RULESET),
    protect("Protect main: other people's changes need the owner's review", REVIEW_RULESET),
  ];
  if (!noPublish)
    steps.push(
      {
        what: "Turn on the game's web page (GitHub Pages)",
        id: "pages",
        already: () => works("gh", ["api", `repos/${repo}/pages`]),
        commands: [["gh", ["api", "-X", "POST", `repos/${repo}/pages`, "-f", "build_type=workflow"]]],
      },
      {
        what: "Publish the game",
        after: "pages",
        tries: 5,
        commands: [["gh", ["workflow", "run", "deploy.yml", "--repo", repo, "--ref", "main"]]],
      },
    );
  return steps;
}

const pageAddress = ({ owner, name }) => `https://${owner.toLowerCase()}.github.io/${name}/`;

function summary(answers) {
  const { title, name, starter, builder, folder, github, finish, owner } = answers;
  const publish = !answers["no-publish"];
  const lines = finish ? [`Game: ${folder}`] : [`Title: ${title}`, `Starter: ${starter}`, `Folder: ${folder}`];
  if (builder) lines.push(`Made by: ${builder}`);
  if (github === "no") lines.push("GitHub: no, this computer only");
  else {
    lines.push(`GitHub: ${owner}/${name}, ${github}${github === "public" ? " (anyone can see the code)" : ""}`);
    if (publish) lines.push(`Web page: ${pageAddress(answers)} (anyone can play it${github === "private" ? ", even though the code is private" : ""})`);
    if (github === "private") lines.push("Protecting main and web pages for a private repo need a paid plan. Without one, GitHub refuses them and the rest still works.");
  }
  return lines.join("\n");
}

const shown = ([command, args, input]) =>
  `     ${[command, ...args].map((a) => (/[\s!]/.test(a) ? `"${a}"` : a)).join(" ")}${input ? `\n     ${input}` : ""}`;
const showPlan = (steps) => steps.map((step, i) => `${i + 1}. ${step.what}\n${step.commands.map(shown).join("\n")}`).join("\n");

/** Runs one step. Gives back what went wrong, or nothing. */
async function runStep(step, folder) {
  try {
    if (step.already?.()) return undefined;
  } catch {
    // Could not tell, so try the step: its own error says more.
  }
  for (let left = step.tries ?? 1; ; left--) {
    try {
      for (const [command, args, input] of step.commands) run(command, args, { cwd: folder, input });
      return undefined;
    } catch (error) {
      if (left <= 1) return error.message;
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

/** Runs the GitHub steps and reports each one. Carries on past any the others do not need. */
async function putOnline(answers) {
  const { name, into, github, folder, owner, finish } = answers;
  if (finish && addCodeowners(folder, owner)) {
    run("git", ["add", ".github/CODEOWNERS"], { cwd: folder });
    run("git", ["commit", "-m", "Name the owner", "--", ".github/CODEOWNERS"], { cwd: folder });
  }

  const failed = [];
  let blocked = false;
  for (const step of onlineSteps(answers)) {
    if (blocked || failed.some((f) => f.id && f.id === step.after)) {
      console.log(`SKIPPED  ${step.what}`);
      continue;
    }
    const problem = await runStep(step, folder);
    if (problem === undefined) {
      console.log(`DONE     ${step.what}`);
      continue;
    }
    const plan = /\bplan\b|upgrade to/i.test(problem);
    failed.push({ ...step, plan });
    blocked = !!step.needed;
    console.log(`${plan ? "REFUSED" : "FAILED "}  ${step.what}\n         ${problem.replaceAll("\n", "\n         ")}`);
  }

  if (!blocked) console.log(`\nThe game is at https://github.com/${owner}/${name}`);
  const published = !answers["no-publish"] && !blocked && !failed.some((f) => f.id === "pages" || f.after === "pages");
  if (published) console.log(`It will be playable in a few minutes at ${pageAddress(answers)}`);
  if (!failed.length) return;
  const again = `node "${__filename}" --finish --name ${name} --into "${into}" --github ${github}${answers["no-publish"] ? " --no-publish" : ""}`;
  console.log(`\nThe game on your computer is fine. Steps marked DONE are finished; the others are not set up.`);
  if (failed.some((f) => f.plan)) console.log("REFUSED means your GitHub plan does not include it for this repo. Make the repo public or upgrade your plan if you want it.");
  console.log(`To finish the rest, fix the problem and run:\n  ${again}`);
  if (failed.some((f) => !f.plan)) process.exitCode = 1;
}

async function agreed() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const reply = await rl.question("\nGo ahead? (yes or no): ");
  rl.close();
  return /^y(es)?$/i.test(reply.trim());
}

async function main() {
  let given;
  try {
    given = parseArgs({ options }).values;
  } catch (error) {
    stop(`${error.message}\nSee: node new-game.js --help`);
  }
  if (given.help) return console.log(HELP);
  if (given.list) return console.log(starterList);

  const answers = await getAnswers(given);
  const { finish, yes, "dry-run": dryRun } = answers;
  const online = answers.github !== "no";
  if (finish && !online) stop("--finish puts a game on GitHub, so it needs --github public or --github private.");
  answers.title = answers.title?.trim();
  answers.into = path.resolve(answers.into);
  answers.folder = path.join(answers.into, answers.name);
  checkComputer(answers);

  const cannotAgree = !yes && !process.stdin.isTTY; // nobody to ask, so this run only shows the plan
  const account = online ? githubAccount() : undefined;
  if (online) {
    if (account || !(dryRun || cannotAgree)) checkGitHub(account, answers);
    answers.owner = account?.login ?? "YOUR-ACCOUNT";
  }

  console.log(summary(answers));
  if (dryRun) {
    if (online) console.log(`\nGitHub steps:\n${showPlan(onlineSteps(answers))}`);
    return console.log("\nThis was a dry run. Nothing was changed.");
  }
  if (online && !yes) {
    if (cannotAgree) stop("\nNothing was made. Add --yes to agree to this.");
    if (!(await agreed())) return console.log("Nothing was made.");
  }

  if (!finish) {
    createLocally(answers);
    console.log(`\nMade the game in ${answers.folder}`);
  }
  if (online) await putOnline(answers);
  if (!finish)
    console.log(`\nTo play it:\n  cd "${answers.folder}"\n  npm install\n  node dev.js`);
}

main().catch((error) => {
  console.error(error instanceof Stop ? error.message : error);
  process.exitCode = 1;
});
