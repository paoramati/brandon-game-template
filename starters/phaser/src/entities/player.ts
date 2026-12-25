import Phaser from "phaser";
import { sound } from "../audio/sound";
import type { Controls } from "../core/controls";
import { TUNING } from "../data/tuning";

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  lives = TUNING.lives;
  private gun: Phaser.GameObjects.Image;
  private nextShot = 0;
  private safeUntil = 0;
  private safeSpot: Phaser.Math.Vector2; // last solid place we stood

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private controls: Controls,
    private bullets: Phaser.Physics.Arcade.Group,
  ) {
    super(scene, x, y, "player-0");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(2);
    this.body.setSize(10, 28).setOffset(5, 2);
    this.gun = scene.add.image(x, y, "gun").setOrigin(0.2, 0.5).setDepth(3);
    this.safeSpot = new Phaser.Math.Vector2(x, y);
  }

  step(time: number) {
    const { controls } = this;
    controls.read();
    const grounded = this.body.blocked.down;

    this.setVelocityX(controls.move * TUNING.runSpeed);
    if (controls.move) this.setFlipX(controls.move < 0);
    if (controls.jumpPressed && grounded) {
      this.setVelocityY(-TUNING.jumpSpeed);
      sound.jump();
    }
    // Let go early for a smaller jump.
    if (!controls.jump && this.body.velocity.y < -120) this.setVelocityY(-120);

    if (controls.move && grounded) this.play("player-run", true);
    else this.stop().setTexture(grounded ? "player-0" : "player-1");

    const facing = this.flipX ? -1 : 1;
    const angle = controls.up ? -90 : facing < 0 ? 180 : 0;
    this.gun.setPosition(this.x + facing * 2, this.y + 3).setAngle(angle);
    if (controls.fire && time >= this.nextShot) this.shoot(time, angle);

    const flashing = time < this.safeUntil && Math.floor(time / 80) % 2 === 0;
    this.setAlpha(flashing ? 0.3 : 1);
    this.gun.setAlpha(this.alpha);
  }

  // The level tells us when we are on solid ground, away from any edge.
  rememberSafeSpot() {
    this.safeSpot.set(this.x, this.y);
  }

  private shoot(time: number, angle: number) {
    this.nextShot = time + TUNING.fireEvery;
    const aim = Phaser.Math.DegToRad(angle);
    const bullet = this.bullets.get(
      this.gun.x + Math.cos(aim) * 14,
      this.gun.y + Math.sin(aim) * 14,
      "bullet",
    ) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return; // all the bullets are in use
    bullet
      .enableBody(true, bullet.x, bullet.y, true, true)
      .setAngle(angle)
      .setVelocity(
        Math.cos(aim) * TUNING.bulletSpeed,
        Math.sin(aim) * TUNING.bulletSpeed,
      );
    sound.shoot();
  }

  // Returns true if it really hurt.
  hurt(time: number) {
    if (time < this.safeUntil) return false;
    this.lives--;
    this.safeUntil = time + TUNING.safeTime;
    sound.boom();
    this.body.reset(this.safeSpot.x, this.safeSpot.y);
    return true;
  }
}
