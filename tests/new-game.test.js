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

      const skills = fs.readdirSync(path.join(root, ".claude/skills")).filter((s) => !["new-game", "share-with-dad"].includes(s));
      const copied = path.join(game, ".claude/skills");
      assert.deepEqual(fs.existsSync(copied) ? fs.readdirSync(copied) : [], skills);
      for (const file of ["starters", "new-game.js", "node_modules", "dist"]) assert.ok(!fs.existsSync(path.join(game, file)), file);

      const git = async (...args) => (await run("git", args, { cwd: game })).out.trim();
      assert.equal(await git("rev-list", "--count", "main"), "1");
      assert.equal(await git("status", "--porcelain"), "");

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
