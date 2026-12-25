// All the art, drawn with code. Each picture is drawn once, then used by name.
// To use an image file instead: put it in public/, load it with this.load.image()
// in a scene's preload(), and delete the picture of the same name here.
import Phaser from "phaser";
import { TILE } from "../core/screen";
import { COLOURS } from "../data/tuning";

export function makeTextures(scene: Phaser.Scene) {
  const g = scene.make.graphics({}, false);
  const picture = (
    name: string,
    width: number,
    height: number,
    draw: () => void,
  ) => {
    if (scene.textures.exists(name)) return;
    g.clear();
    draw();
    g.generateTexture(name, width, height);
  };
  const box = (
    colour: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => g.fillStyle(colour).fillRect(x, y, width, height);

  const person = (colour: number, stride: number) => {
    box(0x2a2d3a, 5 - stride, 22, 4, 8); // legs
    box(0x2a2d3a, 10 + stride, 22, 4, 8);
    box(colour, 4, 11, 11, 12); // body
    box(0xf0c39a, 6, 4, 8, 7); // face
    box(colour, 5, 1, 10, 5); // hat
    box(0x1a1c26, 11, 6, 2, 2); // eye
  };
  picture("player-0", 20, 30, () => person(COLOURS.player, 0));
  picture("player-1", 20, 30, () => person(COLOURS.player, 3));
  picture("enemy-0", 20, 30, () => person(COLOURS.enemy, 0));
  picture("enemy-1", 20, 30, () => person(COLOURS.enemy, 3));

  picture("gun", 14, 4, () => box(0x1a1c26, 0, 0, 14, 4));
  picture("bullet", 6, 3, () => box(COLOURS.bullet, 0, 0, 6, 3));
  picture("spark", 3, 3, () => box(0xffffff, 0, 0, 3, 3));

  picture("ground", TILE, TILE, () => {
    box(COLOURS.ground, 0, 0, TILE, TILE);
    box(0x000000, 3, 5, 3, 2);
    box(0x000000, 10, 11, 3, 2);
  });
  picture("grass", TILE, TILE, () => {
    box(COLOURS.ground, 0, 0, TILE, TILE);
    box(COLOURS.grass, 0, 0, TILE, 5);
    box(COLOURS.grass, 3, 5, 3, 2);
    box(COLOURS.grass, 11, 5, 2, 3);
  });
  picture("plank", TILE, 6, () => {
    box(COLOURS.plank, 0, 0, TILE, 6);
    box(0x000000, TILE - 1, 0, 1, 6);
  });
  picture("flag", 20, 40, () => {
    box(0xdddddd, 0, 0, 2, 40);
    box(COLOURS.flag, 2, 1, 18, 12);
  });
  picture("hills", 240, 90, () => {
    g.fillStyle(COLOURS.hills);
    g.fillEllipse(60, 90, 160, 110);
    g.fillEllipse(180, 90, 160, 150);
    g.fillEllipse(-60, 90, 160, 150); // the left end matches the right end
    g.fillEllipse(300, 90, 160, 110);
  });
  g.destroy();
}

export function makeAnimations(scene: Phaser.Scene) {
  for (const who of ["player", "enemy"]) {
    if (scene.anims.exists(who + "-run")) continue;
    scene.anims.create({
      key: who + "-run",
      frames: [{ key: who + "-0" }, { key: who + "-1" }],
      frameRate: 8,
      repeat: -1,
    });
  }
}
