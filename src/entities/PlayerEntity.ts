import { physics, playerSizes, tileSize, viewport, weapons } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  Facing,
  PlayerCommand,
  PlayerSize,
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

/** Own Sarah Connor's movement, strength state (big/small), weapons, and damage rules. */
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
  private size: PlayerSize = "big";
  private weapon: WeaponType = "pistol";
  private grounded = false;
  private coyoteLeft = 0;
  private jumpBufferLeft = 0;
  private jumpCutAvailable = false;
  private knockbackLeft = 0;
  private invulnTicks = 0;
  private fireCooldown = 0;
  private runFrame = 0;
  private dead = false;

  /** Subscribe Sarah's simulation phases, commands, power-ups, and hits to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage, preserveLoadout }) => {
        this.grid = stage.grid;
        this.stageWidth = stage.cols * tileSize;
        if (!preserveLoadout) {
          this.size = "big";
          this.weapon = "pistol";
        }
        this.resetPosition(stage.playerStart.x, stage.playerStart.feetY);
        loop.emit({ type: "player:sizeChanged", size: this.size });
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
    return { x: this.x, y: this.y, ...playerSizes[this.size] };
  }

  /** Reset kinematic state and place Sarah cleanly at the requested spawn coordinates. */
  private resetPosition(x: number, feetY: number): void {
    Object.assign(this, {
      x,
      y: feetY - playerSizes[this.size].height,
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
      dead: false,
      command: idleCommand,
    });
  }

  /** Restore Sarah at stage start with full strength and brief invulnerability. */
  private respawn(loop: EventLoop<Events>, x: number, feetY: number): void {
    this.size = "big";
    this.weapon = "pistol";
    this.resetPosition(x, feetY);
    this.invulnTicks = physics.invulnerableTicks;
    loop.emit({ type: "player:sizeChanged", size: this.size });
    loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
  }

  /** Advance timers, movement, jumping, crate bumping, pit checks, and firing. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing || this.dead) return;
    if (this.invulnTicks > 0) this.invulnTicks -= 1;
    if (this.fireCooldown > 0) this.fireCooldown -= 1;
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

  /** Resolve gravity, landing and ceiling impacts after jump input. */
  private updateVertical(loop: EventLoop<Events>): void {
    this.applyJumpInput(loop);
    this.vy = Math.min(physics.maxFallSpeed, this.vy + physics.gravity);
    const moved = moveVerticalWithTiles(this.grid, this.rect(), this.vy);
    this.y = moved.y;
    this.vy = moved.vy;
    this.grounded = moved.grounded;
    if (this.vy >= 0) this.jumpCutAvailable = false;
    if (moved.hitCeilingTile) {
      loop.emit({
        type: "player:crateBump",
        col: moved.hitCeilingTile.col,
        row: moved.hitCeilingTile.row,
        playerSize: this.size,
      });
    }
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
    const dims = playerSizes[this.size];
    const muzzleX = this.facing > 0 ? this.x + dims.width : this.x - spec.width;
    const muzzleY = this.y + Math.round(dims.height * 0.42);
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
    const cx = this.x + playerSizes[this.size].width / 2;
    loop.emit({
      type: "fx:spawn",
      kind: "text",
      x: cx,
      y: this.y - 8,
      radius: 0,
      color,
      text,
    });
  }

  /** Grow Sarah on mushroom pickups or equip shotgun, rocket launcher, or laser. */
  private applyPowerUp(loop: EventLoop<Events>, kind: PowerUpKind): void {
    if (kind === "mushroom") {
      this.applyMushroom(loop);
      return;
    }
    this.weapon = kind;
    this.fireCooldown = 0;
    const style = weaponPickupStyle[kind];
    loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
    this.emitStatusText(loop, style.label, style.color);
    loop.emit({ type: "sound:play", cue: "powerup" });
  }

  /** Restore big strength while preserving foot position, or celebrate bonus if already big. */
  private applyMushroom(loop: EventLoop<Events>): void {
    if (this.size === "small") {
      this.y -= playerSizes.big.height - playerSizes.small.height;
      this.size = "big";
      loop.emit({ type: "player:sizeChanged", size: "big" });
      this.emitStatusText(loop, "FULL STRENGTH!", 0x4ade80);
    } else {
      this.emitStatusText(loop, "+500", 0x4ade80);
    }
    loop.emit({ type: "sound:play", cue: "grow" });
  }

  /** Shrink big Sarah to small on Terminator hits, or trigger death when already small. */
  private takeDamage(loop: EventLoop<Events>, sourceX: number): void {
    if (this.invulnTicks > 0 || this.dead || !this.playing) return;
    if (this.size === "big") {
      this.y += playerSizes.big.height - playerSizes.small.height;
      this.size = "small";
      this.invulnTicks = physics.invulnerableTicks;
      const centerX = this.x + playerSizes.big.width / 2;
      const pushDir: Facing = centerX >= sourceX ? 1 : -1;
      this.knockbackLeft = physics.knockbackTicks;
      this.coyoteLeft = 0;
      this.jumpBufferLeft = 0;
      this.jumpCutAvailable = false;
      this.vy = physics.knockbackVy;
      this.vx = pushDir * physics.knockbackVx;
      this.grounded = false;
      loop.emit({ type: "player:sizeChanged", size: "small" });
      this.emitStatusText(loop, "SHRUNK!", 0xfb923c);
      loop.emit({ type: "sound:play", cue: "shrink" });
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
        size: this.size,
        invulnerable: this.invulnTicks > 0,
        dead: this.dead,
      },
    });
  }

  /** Emit Sarah's visual snapshot for rendering. */
  private emitSnapshot(loop: EventLoop<Events>): void {
    const dims = playerSizes[this.size];
    loop.emit({
      type: "snapshot:player",
      player: {
        x: this.x,
        y: this.y,
        width: dims.width,
        height: dims.height,
        facing: this.facing,
        size: this.size,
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
