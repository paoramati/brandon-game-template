// Turns the keyboard and gamepad into simple questions such as "is fire held?".
// Each player has its own Controls, so a second player only needs different keys
// and a different pad number.
import Phaser from "phaser";

const DEAD_ZONE = 0.35;

export const PLAYER_1_KEYS = {
  left: ["LEFT", "A"],
  right: ["RIGHT", "D"],
  up: ["UP", "W"],
  jump: ["K", "SPACE"],
  fire: ["J", "X"],
};

type Action = keyof typeof PLAYER_1_KEYS;

export class Controls {
  private keys: Record<Action, Phaser.Input.Keyboard.Key[]>;
  private jumpWasDown = true; // so a key held since the title screen doesn't jump

  move = 0; // -1 left, 0 still, 1 right
  up = false;
  fire = false;
  jump = false; // held
  jumpPressed = false; // true only on the frame it goes down

  constructor(
    private scene: Phaser.Scene,
    bindings: Record<Action, string[]> = PLAYER_1_KEYS,
    private padNumber = 0,
  ) {
    const add = (names: string[]) =>
      names.map((name) => scene.input.keyboard!.addKey(name));
    this.keys = {
      left: add(bindings.left),
      right: add(bindings.right),
      up: add(bindings.up),
      jump: add(bindings.jump),
      fire: add(bindings.fire),
    };
  }

  // Call once per frame, before reading anything.
  read() {
    const held = (action: Action) => this.keys[action].some((k) => k.isDown);
    const pad = this.scene.input.gamepad?.gamepads[this.padNumber];
    const stick = pad?.leftStick;
    const left = held("left") || !!pad?.left || (stick?.x ?? 0) < -DEAD_ZONE;
    const right = held("right") || !!pad?.right || (stick?.x ?? 0) > DEAD_ZONE;
    this.move = Number(right) - Number(left);
    this.up = held("up") || !!pad?.up || (stick?.y ?? 0) < -DEAD_ZONE;
    this.fire = held("fire") || !!pad?.X;
    this.jump = held("jump") || !!pad?.A;
    this.jumpPressed = this.jump && !this.jumpWasDown;
    this.jumpWasDown = this.jump;
  }
}
