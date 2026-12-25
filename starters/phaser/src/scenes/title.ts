import Phaser from "phaser";
import { makeAnimations, makeTextures } from "../art/textures";
import { H, W } from "../core/screen";
import { COLOURS } from "../data/tuning";

export class Title extends Phaser.Scene {
  constructor() {
    super("title");
  }

  create(result: { message?: string; score?: number }) {
    makeTextures(this);
    makeAnimations(this);
    this.cameras.main.setBackgroundColor(COLOURS.sky);
    this.add.tileSprite(0, H, W, 90, "hills").setOrigin(0, 1);

    const line = (y: number, size: number, words: string) =>
      this.add
        .text(W / 2, y, words, {
          fontFamily: "monospace",
          fontSize: size,
          color: "#ffffff",
          stroke: "#14161f",
          strokeThickness: 4,
          align: "center",
        })
        .setOrigin(0.5);
    line(80, 32, result.message ?? document.title);
    if (result.score !== undefined) line(115, 16, "Score " + result.score);
    line(160, 14, "Press Enter, click, or press A on a gamepad");
    line(200, 11, "Arrows or WASD: move    K or Space: jump");
    line(216, 11, "J or X: shoot    hold up to aim up");

    const play = () => this.scene.start("level");
    // A short wait, so a button still held from the last game doesn't skip this.
    this.time.delayedCall(300, () => {
      this.input.keyboard!.once("keydown-ENTER", play);
      this.input.once("pointerdown", play);
      this.input.gamepad?.on(
        "down",
        (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
          if (button.index === 0) play();
        },
      );
    });
  }
}
