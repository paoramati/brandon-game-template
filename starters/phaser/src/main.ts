import Phaser from "phaser";
import "./styles.css";
import { H, W } from "./core/screen";
import { TUNING } from "./data/tuning";
import { Level } from "./scenes/level";
import { Title } from "./scenes/title";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: W,
  height: H,
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { gamepad: true },
  physics: {
    default: "arcade",
    arcade: { gravity: { x: 0, y: TUNING.gravity } },
  },
  scene: [Title, Level],
});

// So the browser tests (and the browser console) can look inside the game.
Object.assign(window, { game });
