// The scenes shots.js takes pictures of. Each may have:
//   setup   changes the level first      hold   keys to keep down
//   until   the moment to catch (a few frames in, if left out)
// These run inside the game's page, so they can only use what they are given.
const alone = (level) => level.enemies.clear(true, true);

module.exports = [
  { name: "idle", setup: alone },
  { name: "run", setup: alone, hold: ["ArrowRight"], until: (level) => level.players[0].x > 90 },
  { name: "jump", setup: alone, hold: ["k"], until: (level) => level.players[0].body.velocity.y > -150 && !level.players[0].body.blocked.down },
  { name: "shoot", setup: alone, hold: ["j"], until: (level) => level.bullets.countActive() > 1 },
  { name: "enemy", setup: (level) => level.enemies.getChildren()[0].body.reset(90, level.players[0].y) },
];
