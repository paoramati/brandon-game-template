// Quick browser tests: the built game (dist/) in a real browser. Keep them true of
// any game you turn this into.
const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { chromium } = require("playwright");

let server, browser, url;

before(async () => {
  const { preview } = await import("vite");
  server = await preview({ preview: { port: 4183 } });
  url = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    channel: process.env.CI ? "chrome" : undefined,
  });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t) {
  const page = await browser.newPage();
  t.after(() => page.close());
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url);
  await inScene(page, "title");
  return { page, errors };
}

const inScene = (page, key) =>
  page.waitForFunction((k) => window.game?.scene.isActive(k), key);

async function play(t) {
  const { page, errors } = await open(t);
  await page.waitForTimeout(600); // the title screen ignores buttons at first
  await page.keyboard.press("Enter");
  await inScene(page, "level");
  await page.waitForFunction(
    () => window.game.scene.getScene("level").players[0].body.blocked.down,
  );
  return { page, errors };
}

const look = (page) =>
  page.evaluate(() => {
    const level = window.game.scene.getScene("level");
    const [player] = level.players;
    return {
      x: player.x,
      y: player.y,
      lives: player.lives,
      score: level.score,
      enemies: level.enemies.getLength(),
    };
  });

test("loads cleanly", async (t) => {
  const { errors } = await open(t);
  assert.deepEqual(errors, []);
});

test("the player runs and jumps", async (t) => {
  const { page, errors } = await play(t);
  const start = await look(page);
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(
    (x) => window.game.scene.getScene("level").players[0].x > x + 40,
    start.x,
  );
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("k");
  await page.waitForFunction(
    (y) => window.game.scene.getScene("level").players[0].y < y - 30,
    start.y,
  );
  await page.keyboard.up("k");
  assert.deepEqual(errors, []);
});

test("shooting beats an enemy and scores", async (t) => {
  const { page, errors } = await play(t);
  const start = await look(page);
  await page.evaluate(() => {
    const level = window.game.scene.getScene("level");
    const [player] = level.players;
    level.enemies.getChildren()[0].body.reset(player.x + 80, player.y);
  });
  await page.keyboard.down("j");
  await page.waitForFunction(
    () => window.game.scene.getScene("level").score > 0,
  );
  await page.keyboard.up("j");
  const end = await look(page);
  assert.equal(end.enemies, start.enemies - 1);
  assert.deepEqual(errors, []);
});

test("falling costs a life and puts you back", async (t) => {
  const { page, errors } = await play(t);
  const start = await look(page);
  await page.evaluate(() => {
    const [player] = window.game.scene.getScene("level").players;
    player.body.reset(player.x, 400);
  });
  await page.waitForFunction(
    (lives) => window.game.scene.getScene("level").players[0].lives < lives,
    start.lives,
  );
  const end = await look(page);
  assert.equal(end.lives, start.lives - 1);
  assert.ok(end.y < 272, "back on the ground");
  assert.deepEqual(errors, []);
});

test("reaching the flag ends the level", async (t) => {
  const { page, errors } = await play(t);
  await page.evaluate(() => {
    const level = window.game.scene.getScene("level");
    const [player] = level.players;
    player.body.reset(level.physics.world.bounds.right - 40, player.y);
  });
  await inScene(page, "title");
  assert.deepEqual(errors, []);
});
