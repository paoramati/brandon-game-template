// Takes pictures of the game, for judging how it looks. Run: node shots.js
//   node shots.js crouch run     only those scenes
//   node shots.js --out folder   put them somewhere else (default: shots/)
// The scenes are in shots.scenes.js. Each gives <name>.png (the whole screen at game
// size) and <name>-x5.png (the player close up). sheet.png has all the close-ups.
const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { chromium } = require("playwright");
const scenes = require("./shots.scenes.js");

const SCREEN = { width: 480, height: 270 };
const CLOSE_UP = { width: 128, height: 96 };
const ZOOM = 5;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string", default: path.join(__dirname, "shots") } },
});
const unknown = positionals.filter((name) => !scenes.some((s) => s.name === name));
const wanted = scenes.filter((s) => !positionals.length || positionals.includes(s.name));

// Plays the game up to the moment the scene asks for, freezes it and looks.
async function take(browser, url, { name, setup, hold = [], until }) {
  const page = await browser.newPage({ viewport: SCREEN });
  page.on("pageerror", (e) => console.error(`${name}: ${e.message}`));
  await page.goto(url);
  await page.waitForFunction(() => window.game?.scene.isActive("title"));
  await page.waitForTimeout(600); // the title screen ignores buttons at first
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => window.game.scene.isActive("level") && window.game.scene.getScene("level").players[0].body.blocked.down,
  );
  const level = `window.game.scene.getScene("level")`;
  if (setup) await page.evaluate(`(${setup})(${level})`);
  // A jump key that is already down when the level starts is ignored, so let it start.
  await page.evaluate(
    () =>
      new Promise((done) => {
        let frames = 0;
        const count = () => ++frames === 3 && (window.game.events.off("postrender", count), done());
        window.game.events.on("postrender", count);
      }),
  );
  for (const key of hold) await page.keyboard.down(key);
  // Checked after each frame, so the freeze lands on the very frame that matched.
  await page.evaluate(`new Promise((done, fail) => {
    let frames = 0;
    const until = ${until ?? "() => ++frames > 5"};
    const look = () => {
      if (!until(${level})) return;
      window.game.events.off("postrender", look);
      window.game.loop.sleep();
      done();
    };
    window.game.events.on("postrender", look);
    setTimeout(() => fail(new Error("${name}: the scene never happened")), 15000);
  })`);
  const player = await page.evaluate(() => {
    const scene = window.game.scene.getScene("level");
    const { worldView } = scene.cameras.main;
    const [{ x, y }] = scene.players; // y is their feet
    return { x: x - worldView.x, y: y - 24 - worldView.y };
  });
  const whole = await page.screenshot({ path: path.join(values.out, `${name}.png`) });
  await page.close();
  const within = (middle, size, most) => Math.round(Math.max(0, Math.min(most - size, middle - size / 2)));
  return {
    name,
    image: whole.toString("base64"),
    x: within(player.x, CLOSE_UP.width, SCREEN.width),
    y: within(player.y, CLOSE_UP.height, SCREEN.height),
  };
}

// Cuts out the close-ups and enlarges them with hard pixels.
async function enlarge(browser, shots) {
  const page = await browser.newPage();
  const pictures = await page.evaluate(
    async ({ shots, size, zoom }) => {
      const canvas = (width, height) => {
        const c = Object.assign(document.createElement("canvas"), { width, height });
        const pen = c.getContext("2d");
        pen.imageSmoothingEnabled = false;
        return [c, pen];
      };
      const [w, h, label] = [size.width * zoom, size.height * zoom, 28];
      const across = Math.min(3, shots.length);
      const [sheet, pen] = canvas(across * w, Math.ceil(shots.length / across) * (h + label));
      pen.fillRect(0, 0, sheet.width, sheet.height);
      pen.font = "18px monospace";
      const out = {};
      for (const [i, { name, image, x, y }] of shots.entries()) {
        const picture = new Image();
        picture.src = "data:image/png;base64," + image;
        await picture.decode();
        const [close, closePen] = canvas(w, h);
        closePen.drawImage(picture, x, y, size.width, size.height, 0, 0, w, h);
        out[`${name}-x${zoom}`] = close.toDataURL();
        const [left, top] = [(i % across) * w, Math.floor(i / across) * (h + label)];
        pen.drawImage(close, left, top + label);
        pen.fillStyle = "#fff";
        pen.fillText(name, left + 8, top + 20);
      }
      return { ...out, sheet: sheet.toDataURL() };
    },
    { shots, size: CLOSE_UP, zoom: ZOOM },
  );
  for (const [name, data] of Object.entries(pictures)) {
    fs.writeFileSync(path.join(values.out, `${name}.png`), Buffer.from(data.split(",")[1], "base64"));
  }
}

async function main() {
  if (unknown.length) {
    throw new Error(`No scene called ${unknown.join(", ")}. There are: ${scenes.map((s) => s.name).join(", ")}`);
  }
  const { build, preview } = await import("vite");
  // Its own build, so tests running at the same time are left alone.
  const outDir = path.join(__dirname, "node_modules", ".shots");
  await build({ root: __dirname, logLevel: "warn", build: { outDir, emptyOutDir: true } });
  const server = await preview({ root: __dirname, build: { outDir }, preview: { port: 4283 } });
  // Drawn in software from the start. Left to choose, a hidden browser tries the
  // graphics card, loses it, and freezes for seconds in the middle of a scene.
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    fs.mkdirSync(values.out, { recursive: true });
    const url = server.resolvedUrls.local[0];
    const shots = [];
    for (let i = 0; i < wanted.length; i += 4) {
      shots.push(...(await Promise.all(wanted.slice(i, i + 4).map((scene) => take(browser, url, scene)))));
    }
    await enlarge(browser, shots);
    console.log(`Took ${shots.length}. See them all in ${path.join(values.out, "sheet.png")}`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
