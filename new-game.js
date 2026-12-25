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
  --github    no (this computer only)
  --into      folder to put the game in (default: beside this template)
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
  list: { type: "boolean" },
  help: { type: "boolean" },
};

// Not copied into new games: the wizard itself and the old sharing skill.
const TEMPLATE_ONLY_SKILLS = ["new-game", "share-with-dad"];
const NOT_COPIED = ["node_modules", "dist", "test-results"];

/** A problem to explain to the person, not a bug. */
class Stop extends Error {}
const stop = (message) => {
  throw new Stop(message);
};

/** Runs a program and gives back what it printed. Throws with its error message if it fails. */
function run(command, args, { cwd, input } = {}) {
  const { status, stdout, stderr, error } = spawnSync(command, args, { cwd, input, encoding: "utf8" });
  if (error) throw new Error(error.code === "ENOENT" ? `${command} is not installed` : error.message);
  if (status !== 0) throw new Error((stderr || stdout).trim() || `${command} failed`);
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
    ask: "Put it on GitHub: no",
    wrong: (v) => (["no"].includes(v) ? undefined : "For --github, choose no."),
  },
};

/** Fills in the missing answers by asking, or stops if nobody is there to ask. */
async function getAnswers(given) {
  const answers = { ...given };
  const rl = process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : undefined;
  try {
    for (const [key, { ask, wrong, optional }] of Object.entries(questions)) {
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
function checkComputer({ name, into, folder }) {
  if (!fs.existsSync(into)) stop(`The folder ${into} does not exist.`);
  if (fs.existsSync(folder)) stop(`There is already a folder at ${folder}. Choose another name.`);
  if (!works("git", ["--version"])) stop("Git is not installed. Get it from https://git-scm.com and try again.");
  if (!works("git", ["var", "GIT_COMMITTER_IDENT"]))
    stop('Git does not know who you are yet. Run these, then try again:\n  git config --global user.name "Your Name"\n  git config --global user.email "you@example.com"');
}

function createLocally({ name, title, starter, builder, folder }) {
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

    run("git", ["init", "-b", "main"], { cwd: folder });
    run("git", ["add", "-A"], { cwd: folder });
    run("git", ["commit", "-m", `Start ${title} from the ${starter} starter`], { cwd: folder });
  } catch (error) {
    fs.rmSync(folder, { recursive: true, force: true }); // this run made it, so nothing of yours is in it
    stop(`Could not make the game, so nothing was kept: ${error.message}`);
  }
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
  answers.title = answers.title.trim();
  answers.into = path.resolve(answers.into);
  answers.folder = path.join(answers.into, answers.name);
  checkComputer(answers);
  createLocally(answers);
  console.log(`Made ${answers.title} in ${answers.folder}

To play it:
  cd "${answers.folder}"
  npm install
  node dev.js`);
}

main().catch((error) => {
  console.error(error instanceof Stop ? error.message : error);
  process.exitCode = 1;
});
