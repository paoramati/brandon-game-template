import Phaser from "phaser";
import { sound } from "../audio/sound";
import { TUNING } from "../data/tuning";

// Walks back and forth, turning round at walls and edges.
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  private health = TUNING.enemyHealth;
  private direction = -1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "enemy-0");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(1);
    this.body.setSize(12, 28).setOffset(4, 2);
  }

  step(groundAt: (x: number, y: number) => boolean) {
    const { blocked } = this.body;
    if (!blocked.down) return;
    const ahead = this.x + this.direction * 10;
    const wall = this.direction < 0 ? blocked.left : blocked.right;
    if (wall || !groundAt(ahead, this.body.bottom + 4)) this.direction *= -1;
    this.setVelocityX(this.direction * TUNING.enemySpeed);
    this.setFlipX(this.direction < 0);
    this.play("enemy-run", true);
  }

  // Returns true if that was the last hit it could take.
  hurt() {
    this.health--;
    if (this.health <= 0) {
      sound.boom();
      this.destroy();
      return true;
    }
    sound.hit();
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(60, () => {
      if (this.active) this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    });
    return false;
  }
}
