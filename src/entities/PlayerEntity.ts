import {
  physics,
  playerSize,
  runRules,
  tileSize,
  viewport,
  weapons,
} from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  Facing,
  PlayerCommand,
  PowerUpKind,
  Rect,
  SoundCue,
  TileKind,
  WeaponType,
} from "../events/types";
import {
  moveHorizontalWithTiles,
  moveVerticalWithTiles,
} from "../utils/tilePhysics";
import {
  buildMuzzleFx,
  buildWeaponProjectiles,
  weaponPickupStyle,
} from "../utils/weaponProjectiles";

const idleCommand: PlayerCommand = {
  moveX: 0,
  jumpPressed: false,
  jumpHeld: false,
  firePressed: false,
  fireHeld: false,
};

/** Own Sarah Connor's single-size movement, Energy Shield, weapons, and damage rules. */
export class PlayerEntity {
  private grid: readonly (readonly TileKind[])[] = [];
  private stageWidth: number = viewport.width;
  private playing = false;
  private command: PlayerCommand = idleCommand;
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private facing: Facing = 1;
  private shielded = true;
  private weapon: WeaponType = "pistol";
  private grounded = false;
  private coyoteLeft = 0;
  private jumpBufferLeft = 0;
  private jumpCutAvailable = false;
  private knockbackLeft = 0;
  private invulnTicks = 0;
  private fireCooldown = 0;
  private runFrame = 0;
  private prevBottom = 0;
  private dead = false;

  /** Subscribe Sarah's simulation phases, commands, power-ups, and hits to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage, preserveLoadout }) => {
        this.grid = stage.grid;
        this.stageWidth = stage.cols * tileSize;
        this.shielded = true;
        if (!preserveLoadout) this.weapon = "pistol";
        this.resetPosition(stage.playerStart.x, stage.playerStart.feetY);
        loop.emit({ type: "player:shieldChanged", shielded: this.shielded });
        loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
      }),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
        if (!this.playing) this.command = idleCommand;
      }),
      loop.on("player:command", ({ command }) => {
        this.command = command;
      }),
      loop.on("player:respawn", ({ x, feetY }) => this.respawn(loop, x, feetY)),
      loop.on("powerup:collected", ({ kind }) => this.applyPowerUp(loop, kind)),
      loop.on("player:stompedEnemy", () => this.applyStompBounce(loop)),
      loop.on("player:damaged", ({ sourceX }) =>
        this.takeDamage(loop, sourceX),
      ),
      loop.on("player:step", () => this.step(loop)),
      loop.on("collisions:collect", () => this.emitHitbox(loop)),
      loop.on("render", () => this.emitSnapshot(loop)),
    ]);
  }

  /** Return Sarah's current world-space bounding rectangle. */
  private rect(): Rect {
    return { x: this.x, y: this.y, ...playerSize };
  }

  /** Reset kinematic state and place Sarah cleanly at the requested spawn coordinates. */
  private resetPosition(x: number, feetY: number): void {
    Object.assign(this, {
      x,
      y: feetY - playerSize.height,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteLeft: 0,
      jumpBufferLeft: 0,
      jumpCutAvailable: false,
      knockbackLeft: 0,
      invulnTicks: 0,
      fireCooldown: 0,
      runFrame: 0,
      prevBottom: feetY,
      dead: false,
      command: idleCommand,
    });
  }

  /** Restore Sarah at stage start with an active Shield and brief invulnerability. */
  private respawn(loop: EventLoop<Events>, x: number, feetY: number): void {
    this.shielded = true;
    this.weapon = "pistol";
    this.resetPosition(x, feetY);
    this.invulnTicks = physics.invulnerableTicks;
    loop.emit({ type: "player:shieldChanged", shielded: this.shielded });
    loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
  }

  /** Advance timers, movement, jumping, pit checks, and firing. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing || this.dead) return;
    if (this.invulnTicks > 0) this.invulnTicks -= 1;
    if (this.fireCooldown > 0) this.fireCooldown -= 1;
    this.prevBottom = this.y + playerSize.height;
    this.updateHorizontal();
    this.updateVertical(loop);
    if (this.y > viewport.height + tileSize) {
      this.dead = true;
      loop.emit({ type: "player:fell" });
      return;
    }
    this.tryFire(loop);
  }

  /** Apply run input and resolve horizontal tile collisions. */
  private updateHorizontal(): void {
    const moveX = this.command.moveX;
    // Keep the impact velocity until steering returns. Tile collisions can stop it sooner.
    const recoiling = this.knockbackLeft > 0;
    if (recoiling) this.knockbackLeft--;
    else this.vx = moveX * physics.playerRunSpeed;
    if (!recoiling && moveX !== 0) {
      this.facing = moveX;
      this.runFrame += 0.22;
    }
    const moved = moveHorizontalWithTiles(
      this.grid,
      this.rect(),
      this.vx,
      this.stageWidth,
    );
    this.x = moved.x;
    this.vx = moved.vx;
  }

  /** Consume jump input and apply a single release cut before gravity. */
  private applyJumpInput(loop: EventLoop<Events>): void {
    // The departure tick starts grounded. Count only later airborne input samples.
    if (this.grounded) this.coyoteLeft = physics.coyoteTicks;
    this.jumpBufferLeft = this.command.jumpPressed
      ? physics.jumpBufferTicks
      : Math.max(0, this.jumpBufferLeft - 1);
    if (this.jumpBufferLeft > 0 && (this.grounded || this.coyoteLeft > 0)) {
      this.vy = physics.playerJumpVelocity;
      this.jumpCutAvailable = true;
      this.grounded = false;
      this.coyoteLeft = 0;
      this.jumpBufferLeft = 0;
      loop.emit({ type: "sound:play", cue: "jump" });
    } else if (!this.grounded)
      this.coyoteLeft = Math.max(0, this.coyoteLeft - 1);
    // Trim ascent once on release. Repeated damping made taps barely leave the floor.
    if (this.jumpCutAvailable && !this.command.jumpHeld && this.vy < 0) {
      this.vy *= physics.jumpCutMultiplier;
      this.jumpCutAvailable = false;
    }
  }

  /** Resolve gravity, landing, and ceiling impacts after jump input. */
  private updateVertical(loop: EventLoop<Events>): void {
    this.applyJumpInput(loop);
    this.vy = Math.min(physics.maxFallSpeed, this.vy + physics.gravity);
    const moved = moveVerticalWithTiles(this.grid, this.rect(), this.vy);
    this.y = moved.y;
    this.vy = moved.vy;
    this.grounded = moved.grounded;
    if (this.vy >= 0) this.jumpCutAvailable = false;
  }

  /** Spawn projectiles according to Sarah's currently equipped weapon. */
  private tryFire(loop: EventLoop<Events>): void {
    if (
      (!this.command.firePressed && !this.command.fireHeld) ||
      this.fireCooldown > 0
    )
      return;
    const spec = weapons[this.weapon];
    this.fireCooldown = spec.cooldownTicks;
    const muzzleX =
      this.facing > 0 ? this.x + playerSize.width : this.x - spec.width;
    const muzzleY = this.y + Math.round(playerSize.height * 0.42);
    for (const shot of buildWeaponProjectiles(
      this.weapon,
      muzzleX,
      muzzleY,
      this.facing,
    )) {
      loop.emit(shot);
    }
    loop.emit(buildMuzzleFx(this.weapon, muzzleX, muzzleY, this.facing));
    const cue: SoundCue = this.weapon;
    loop.emit({ type: "sound:play", cue });
  }

  /** Emit floating status text centered above Sarah's current sprite. */
  private emitStatusText(
    loop: EventLoop<Events>,
    text: string,
    color: number,
  ): void {
    loop.emit({
      type: "fx:spawn",
      kind: "text",
      x: this.x + playerSize.width / 2,
      y: this.y - 8,
      radius: 0,
      color,
      text,
    });
  }

  /** Activate Shield or equip shotgun, rocket launcher, or laser. */
  private applyPowerUp(loop: EventLoop<Events>, kind: PowerUpKind): void {
    if (kind === "shield") {
      this.applyShield(loop);
      return;
    }
    this.weapon = kind;
    this.fireCooldown = 0;
    const style = weaponPickupStyle[kind];
    loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
    this.emitStatusText(loop, style.label, style.color);
    loop.emit({ type: "sound:play", cue: "powerup" });
  }

  /** Restore the 1-hit Energy Shield, or award the bonus if already shielded. */
  private applyShield(loop: EventLoop<Events>): void {
    if (!this.shielded) {
      this.shielded = true;
      loop.emit({ type: "player:shieldChanged", shielded: true });
      this.emitStatusText(loop, "SHIELD UP!", 0x38bdf8);
    } else {
      loop.emit({
        type: "player:shieldBonus",
        score: runRules.shieldBonusScore,
      });
      this.emitStatusText(loop, `+${runRules.shieldBonusScore}`, 0x38bdf8);
    }
    loop.emit({ type: "sound:play", cue: "shieldPickup" });
  }

  /** Bounce upward and grant brief grace after stomping a Terminator or Drone. */
  private applyStompBounce(loop: EventLoop<Events>): void {
    this.vy = this.command.jumpHeld
      ? physics.playerJumpVelocity
      : physics.stompBounceVy;
    this.grounded = false;
    this.jumpCutAvailable = this.command.jumpHeld;
    this.coyoteLeft = 0;
    this.invulnTicks = Math.max(this.invulnTicks, physics.stompGraceTicks);
    loop.emit({ type: "sound:play", cue: "stomp" });
  }

  /** Break Sarah's active Shield with recoil and invulnerability, or lose a life when unshielded. */
  private takeDamage(loop: EventLoop<Events>, sourceX: number): void {
    if (this.invulnTicks > 0 || this.dead || !this.playing) return;
    if (this.shielded) {
      this.shielded = false;
      this.invulnTicks = physics.invulnerableTicks;
      const centerX = this.x + playerSize.width / 2;
      const pushDir: Facing = centerX >= sourceX ? 1 : -1;
      this.knockbackLeft = physics.knockbackTicks;
      this.coyoteLeft = 0;
      this.jumpBufferLeft = 0;
      this.jumpCutAvailable = false;
      this.vy = physics.knockbackVy;
      this.vx = pushDir * physics.knockbackVx;
      this.grounded = false;
      loop.emit({ type: "player:shieldChanged", shielded: false });
      this.emitStatusText(loop, "SHIELD DOWN!", 0x38bdf8);
      loop.emit({ type: "sound:play", cue: "shieldBreak" });
      return;
    }
    this.dead = true;
    loop.emit({ type: "player:died" });
    loop.emit({ type: "sound:play", cue: "die" });
  }

  /** Publish Sarah's hitbox for centralized collision checks. */
  private emitHitbox(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    loop.emit({
      type: "hitbox:player",
      hitbox: {
        rect: this.rect(),
        shielded: this.shielded,
        invulnerable: this.invulnTicks > 0,
        dead: this.dead,
        vy: this.vy,
        prevBottom: this.prevBottom,
      },
    });
  }

  /** Emit Sarah's visual snapshot for rendering. */
  private emitSnapshot(loop: EventLoop<Events>): void {
    loop.emit({
      type: "snapshot:player",
      player: {
        x: this.x,
        y: this.y,
        width: playerSize.width,
        height: playerSize.height,
        facing: this.facing,
        shielded: this.shielded,
        weapon: this.weapon,
        grounded: this.grounded,
        invulnTicks: this.invulnTicks,
        runFrame: this.runFrame,
        dead: this.dead,
        moving: Math.abs(this.vx) > 0.1,
      },
    });
  }
}
