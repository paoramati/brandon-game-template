import Phaser from "phaser";
import { sound } from "../audio/sound";
import { Controls } from "../core/controls";
import { H, TILE, W } from "../core/screen";
import { LEVEL } from "../data/level";
import { COLOURS, TUNING } from "../data/tuning";
import { Enemy } from "../entities/enemy";
import { Player } from "../entities/player";

const SOLID = "#=";

export class Level extends Phaser.Scene {
  players: Player[] = [];
  enemies!: Phaser.GameObjects.Group;
  score = 0;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  private bullets!: Phaser.Physics.Arcade.Group;
  private hills!: Phaser.GameObjects.TileSprite;
  private hud!: Phaser.GameObjects.Text;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super("level");
  }

  create() {
    this.score = 0;
    this.players = [];
    const width = Math.max(...LEVEL.map((row) => row.length)) * TILE;
    const height = LEVEL.length * TILE;

    this.cameras.main.setBackgroundColor(COLOURS.sky);
    this.hills = this.add
      .tileSprite(0, H, W, 90, "hills")
      .setOrigin(0, 1)
      .setScrollFactor(0);

    this.ground = this.physics.add.staticGroup();
    this.enemies = this.add.group();
    this.bullets = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 40,
      allowGravity: false,
    });
    this.sparks = this.add
      .particles(0, 0, "spark", {
        speed: { min: 40, max: 160 },
        lifespan: 350,
        gravityY: 300,
        tint: [COLOURS.bullet, COLOURS.enemy, 0xffffff],
        emitting: false,
      })
      .setDepth(4);

    this.build();
    this.collide();

    this.physics.world.setBounds(0, -200, width, height + 400);
    this.cameras.main
      .setBounds(0, height - H, width, H)
      .startFollow(this.players[0], true, 0.15, 0.15);
    this.hud = this.add
      .text(8, 6, "", {
        fontFamily: "monospace",
        fontSize: 12,
        color: "#ffffff",
        stroke: "#14161f",
        strokeThickness: 3,
      })
      .setScrollFactor(0)
      .setDepth(10);
  }

  // Turns the letters in data/level.ts into things.
  private build() {
    LEVEL.forEach((row, r) => {
      const y = r * TILE;
      // Side-by-side squares become one long block. Separate ones would have
      // seams that running feet catch on.
      for (const run of row.matchAll(/#+|=+/g)) {
        this.addGround(run[0], run.index * TILE, y, r);
      }
      [...row].forEach((letter, c) => {
        const x = c * TILE + TILE / 2;
        const feet = y + TILE - 15;
        if (letter === "P") {
          this.players.push(
            new Player(this, x, feet, new Controls(this), this.bullets),
          );
        } else if (letter === "e") {
          this.enemies.add(new Enemy(this, x, feet));
        } else if (letter === "F") {
          const flag = this.physics.add.staticImage(x, y + TILE - 20, "flag");
          this.physics.add.overlap(this.players, flag, () => this.finish(true));
        }
      });
    });
  }

  private addGround(run: string, x: number, y: number, row: number) {
    const plank = run[0] === "=";
    const top = LEVEL[row - 1]?.[x / TILE] !== "#";
    const block = this.add
      .tileSprite(
        x,
        y,
        run.length * TILE,
        plank ? 6 : TILE,
        plank ? "plank" : top ? "grass" : "ground",
      )
      .setOrigin(0);
    this.ground.add(block);
    if (plank) {
      const body = block.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
    }
  }

  private collide() {
    this.physics.add.collider(this.players, this.ground);
    this.physics.add.collider(this.enemies, this.ground);
    this.physics.add.overlap(this.bullets, this.ground, (bullet) => {
      this.stopBullet(bullet as Phaser.Physics.Arcade.Image);
    });
    this.physics.add.overlap(this.bullets, this.enemies, (a, b) => {
      // With two groups, Phaser may hand over the pair either way round.
      const enemy = (a instanceof Enemy ? a : b) as Enemy;
      const bullet = (a === enemy ? b : a) as Phaser.Physics.Arcade.Image;
      if (!bullet.active || !enemy.active) return;
      this.stopBullet(bullet);
      const { x, y } = enemy;
      if (enemy.hurt()) {
        this.score += TUNING.enemyPoints;
        this.sparks.explode(20, x, y);
      }
    });
    this.physics.add.overlap(this.players, this.enemies, (player) => {
      this.hurt(player as Player);
    });
  }

  private stopBullet(bullet: Phaser.Physics.Arcade.Image) {
    if (!bullet.active) return;
    this.sparks.explode(3, bullet.x, bullet.y);
    bullet.disableBody(true, true);
  }

  private solidAt = (x: number, y: number) => {
    const square = LEVEL[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
    return square !== undefined && SOLID.includes(square);
  };

  private hurt(player: Player) {
    this.sparks.explode(12, player.x, player.y);
    if (player.hurt(this.time.now)) this.cameras.main.shake(150, 0.01);
    if (player.lives <= 0) this.finish(false);
  }

  private finish(won: boolean) {
    if (won) sound.win();
    this.scene.start("title", {
      message: won ? "You made it!" : "Game over",
      score: this.score,
    });
  }

  update(time: number) {
    const view = this.cameras.main.worldView;
    for (const player of this.players) {
      player.step(time);
      const feet = player.body.bottom + 4;
      if (
        player.body.blocked.down &&
        this.solidAt(player.x - 20, feet) &&
        this.solidAt(player.x + 20, feet)
      ) {
        player.rememberSafeSpot();
      }
      player.x = Phaser.Math.Clamp(
        player.x,
        8,
        this.physics.world.bounds.right - 8,
      );
      if (player.y > LEVEL.length * TILE + 40) this.hurt(player);
    }
    for (const enemy of this.enemies.getChildren() as Enemy[]) {
      // Enemies wait until they are nearly on screen.
      if (Math.abs(enemy.x - view.centerX) < W * 0.7) enemy.step(this.solidAt);
    }
    for (const bullet of this.bullets.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (bullet.active && !view.contains(bullet.x, bullet.y)) {
        bullet.disableBody(true, true);
      }
    }
    // Far away things move slowly, which makes the world look deep.
    this.hills.tilePositionX = this.cameras.main.scrollX * 0.3;
    const lives = this.players.map((p) => p.lives).join(" / ");
    this.hud.setText(`Score ${this.score}   Lives ${lives}`);
  }
}
