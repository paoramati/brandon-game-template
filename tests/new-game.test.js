// Tests of the wizard's command line. Run: node --test tests/new-game.test.js
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, describe, test } = require("node:test");

const root = path.join(__dirname, "..");
const starters = require("../starters/starters.json");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "new-game-"));
after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));

const env = {
  ...process.env,
  // Signed out of GitHub, so no test can ever reach a real account.
  GH_CONFIG_DIR: path.join(temp, "no-gh"),
  GH_TOKEN: "",
  GITHUB_TOKEN: "",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};
// Otherwise a game's own "node --test" sees it is inside another test run and skips itself.
delete env.NODE_TEST_CONTEXT;

const run = (command, args, options = {}) =>
  new Promise((resolve) => {
    const child = execFile(command, args, { env, cwd: temp, maxBuffer: 1e8, ...options }, (error, stdout, stderr) =>
      resolve({ code: error ? (error.code ?? 1) : 0, out: stdout + stderr }),
    );
    child.stdin.end();
  });

/** An empty folder standing in for "where my projects live". */
const projects = () => fs.mkdtempSync(path.join(temp, "projects-"));
const wizard = (into, ...args) => run(process.execPath, [path.join(root, "new-game.js"), "--into", into, ...args]);

describe("a game from each starter", { concurrency: true }, () => {
  for (const { name: starter } of starters) {
    test(starter, async () => {
      const into = projects();
      const made = await wizard(into, "--name", "sky-hop", "--title", "Sky & $& Hop", "--starter", starter, "--builder", "Sam", "--github", "no");
      assert.equal(made.code, 0, made.out);
      const game = path.join(into, "sky-hop");
      const read = (file) => fs.readFileSync(path.join(game, file), "utf8").replaceAll("\r\n", "\n");

      assert.match(read("index.html"), /<title>Sky &amp; \$&amp; Hop<\/title>/);
      for (const file of ["README.md", "CLAUDE.md"]) assert.ok(read(file).startsWith("# Sky & $& Hop\n"), file);
      assert.match(read("README.md"), /Sam/);
      assert.equal(JSON.parse(read("package.json")).name, "sky-hop");

      const skills = fs.readdirSync(path.join(root, ".claude/skills")).filter((s) => !["new-game"].includes(s));
      const copied = path.join(game, ".claude/skills");
      assert.deepEqual(fs.existsSync(copied) ? fs.readdirSync(copied) : [], skills);
      for (const file of ["starters", "new-game.js", "node_modules", "dist"]) assert.ok(!fs.existsSync(path.join(game, file)), file);

      const git = async (...args) => (await run("git", args, { cwd: game })).out.trim();
      assert.equal(await git("rev-list", "--count", "main"), "1");
      assert.equal(await git("status", "--porcelain"), "");
      assert.match(await git("ls-files", "-s", ".githooks/pre-commit"), /^100755 /, "the commit hook can run anywhere");

      const npm = (command) => run("npm " + command, [], { cwd: game, shell: true });
      const install = await npm("ci --prefer-offline --no-audit --no-fund");
      assert.equal(install.code, 0, install.out);
      const [check, tests] = await Promise.all([npm("run check"), npm("test")]);
      assert.equal(check.code, 0, check.out);
      assert.equal(tests.code, 0, tests.out);
      assert.match(tests.out, /pass [1-9]/);
    });
  }
});

describe("bad answers write nothing", { concurrency: true }, () => {
  const good = { name: "sky-hop", title: "Sky Hop", starter: "canvas", github: "no" };
  const cases = [
    ["a name with spaces", { name: "Sky Hop" }, /name/i],
    ["a name that climbs out of the folder", { name: "../sky-hop" }, /name/i],
    ["a name Windows cannot use", { name: "con" }, /name/i],
    ["an unknown starter", { starter: "unity" }, /canvas[^]*phaser/],
    ["a missing title", { title: undefined }, /title/i],
    ["an unknown GitHub choice", { github: "maybe" }, /--github/],
  ];
  for (const [what, change, message] of cases) {
    test(what, async () => {
      const into = projects();
      const args = Object.entries({ ...good, ...change }).flatMap(([k, v]) => (v === undefined ? [] : ["--" + k, v]));
      const { code, out } = await wizard(into, ...args);
      assert.notEqual(code, 0);
      assert.match(out, message);
      assert.deepEqual(fs.readdirSync(into), []);
    });
  }

  test("a folder that already exists", async () => {
    const into = projects();
    fs.mkdirSync(path.join(into, "sky-hop"));
    const { code, out } = await wizard(into, "--name", "sky-hop", "--title", "Sky Hop", "--starter", "canvas", "--github", "no");
    assert.notEqual(code, 0);
    assert.match(out, /already/);
    assert.deepEqual(fs.readdirSync(path.join(into, "sky-hop")), []);
  });
});

test("--list describes every starter", async () => {
  const { code, out } = await wizard(temp, "--list");
  assert.equal(code, 0);
  for (const { name, description } of starters) assert.ok(out.includes(name) && out.includes(description));
});

// Online steps are only ever planned here, never run.
describe("putting a game on GitHub", { concurrency: true }, () => {
  const answers = ["--name", "sky-hop", "--title", "Sky Hop", "--starter", "canvas"];

  /** The plan's text, and the settings it would send GitHub (each on its own line). */
  async function plan(...args) {
    const into = projects();
    const { code, out } = await wizard(into, ...answers, "--dry-run", ...args);
    assert.equal(code, 0, out);
    assert.deepEqual(fs.readdirSync(into), [], "a dry run writes nothing");
    const sent = out.split("\n").filter((line) => line.trim().startsWith("{")).map((line) => JSON.parse(line));
    return { out, rulesets: sent };
  }
  const rule = (ruleset, type) => ruleset.rules.find((r) => r.type === type)?.parameters;

  test("a public game is created, pushed, protected and published, in that order", async () => {
    const { out } = await plan("--github", "public");
    assert.match(out, /repo create \S+\/sky-hop --public[^]*push [^]*\/sky-hop\/rulesets[^]*\/sky-hop\/pages[^]*workflow run deploy\.yml/);
    assert.doesNotMatch(out, /--private/);
  });

  test("a private game says what a free plan leaves out, and that its page is public", async () => {
    const { out } = await plan("--github", "private");
    assert.match(out, /repo create \S+\/sky-hop --private/);
    assert.doesNotMatch(out, /--public/);
    assert.match(out, /paid plan/);
    assert.match(out, /anyone can (open|play)/i);
  });

  test("--no-publish leaves the web page out", async () => {
    const { out } = await plan("--github", "private", "--no-publish");
    assert.match(out, /rulesets/);
    assert.doesNotMatch(out, /\/pages|workflow run/);
  });

  test("main needs a pull request and passing checks from everyone, and the owner's review from others", async () => {
    const { rulesets } = await plan("--github", "public");
    const forEveryone = rulesets.filter((r) => !r.bypass_actors?.length);
    const notOwner = rulesets.filter((r) => r.bypass_actors?.length);
    assert.equal(forEveryone.length, 1);
    assert.equal(notOwner.length, 1);
    const checks = rule(forEveryone[0], "required_status_checks").required_status_checks.map((c) => c.context);
    assert.deepEqual(checks.sort(), ["smoke-tests", "syntax"]);
    // The owner cannot approve their own pull request, so no approval may be asked of everyone.
    assert.equal(rule(forEveryone[0], "pull_request").required_approving_review_count, 0);
    assert.equal(rule(forEveryone[0], "pull_request").require_code_owner_review, false);
    assert.equal(rule(notOwner[0], "pull_request").required_approving_review_count, 1);
    assert.equal(rule(notOwner[0], "pull_request").require_code_owner_review, true);
    assert.equal(rule(notOwner[0], "required_status_checks"), undefined);
  });

  test("nothing is made without a yes", async () => {
    const into = projects();
    const { code, out } = await wizard(into, ...answers, "--github", "public");
    assert.notEqual(code, 0);
    assert.match(out, /--yes/);
    assert.deepEqual(fs.readdirSync(into), []);
  });

  test("nothing is made when signed out of GitHub", async () => {
    const into = projects();
    const { code, out } = await wizard(into, ...answers, "--github", "public", "--yes");
    assert.notEqual(code, 0);
    assert.match(out, /gh/);
    assert.deepEqual(fs.readdirSync(into), []);
  });

  test("a game already on this computer can be put online later", async () => {
    const into = projects();
    const finish = ["--name", "sky-hop", "--github", "public", "--finish", "--dry-run"];
    assert.notEqual((await wizard(into, ...finish)).code, 0, "there is no such game yet");
    assert.equal((await wizard(into, ...answers, "--github", "no")).code, 0);
    const { code, out } = await wizard(into, ...finish);
    assert.equal(code, 0, out);
    assert.match(out, /repo create \S+\/sky-hop --public[^]*rulesets/);
  });
});
