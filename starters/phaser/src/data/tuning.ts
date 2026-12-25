// TWEAK ME: change a number, save, and watch what happens.
// Distances are in pixels (the screen is 480 x 270) and times are in milliseconds.
export const TUNING = {
  gravity: 900, // how hard everything is pulled down
  lives: 3,

  runSpeed: 140,
  jumpSpeed: 340, // bigger jumps higher
  safeTime: 1500, // how long you flash and can't be hurt after losing a life

  bulletSpeed: 420,
  fireEvery: 160, // time between shots while fire is held

  enemySpeed: 40,
  enemyHealth: 2, // shots needed to beat one
  enemyPoints: 100,
};

// TWEAK ME: the colours.
export const COLOURS = {
  sky: 0x6fa8c9,
  hills: 0x4f7f7a,
  ground: 0x6b4a32,
  grass: 0x7fae4a,
  plank: 0xa9793f,
  player: 0x4ee1a0,
  enemy: 0xe0564f,
  bullet: 0xffe27a,
  flag: 0xffd23f,
};
