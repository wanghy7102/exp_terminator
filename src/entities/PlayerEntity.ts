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
  LiftPlatformSnapshot,
  PlayerCommand,
  PowerUpKind,
  Rect,
  SoundCue,
  TileKind,
  WeaponType,
} from "../events/types";
import {
  findLadderBelowFeet,
  findLadderTopRow,
  findOverlappingLadderCol,
  findOverlappingSolidTile,
  moveHorizontalWithTiles,
  moveVerticalWithTiles,
  rectsOverlap,
} from "../utils/tilePhysics";
import {
  buildMuzzleFx,
  buildWeaponProjectiles,
  weaponPickupStyle,
} from "../utils/weaponProjectiles";

const idleCommand: PlayerCommand = {
  moveX: 0,
  moveY: 0,
  upPressed: false,
  upHeld: false,
  jumpPressed: false,
  jumpHeld: false,
  firePressed: false,
  fireHeld: false,
};

/** Own Sarah Connor's single-size movement, climbing, Energy Shield, weapons, and damage rules. */
export class PlayerEntity {
  private grid: readonly (readonly TileKind[])[] = [];
  private lifts: readonly LiftPlatformSnapshot[] = [];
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
  private climbing = false;
  private climbFrame = 0;
  private ladderRegrabCooldown = 0;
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
        this.lifts = [];
        this.stageWidth = stage.cols * tileSize;
        this.shielded = true;
        if (!preserveLoadout) this.weapon = "pistol";
        this.resetPosition(stage.playerStart.x, stage.playerStart.feetY);
        loop.emit({ type: "player:shieldChanged", shielded: this.shielded });
        loop.emit({ type: "player:weaponChanged", weapon: this.weapon });
      }),
      loop.on("stage:liftsUpdated", ({ lifts }) => {
        this.lifts = lifts;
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
      climbing: false,
      climbFrame: 0,
      ladderRegrabCooldown: 0,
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

  /** Advance timers, ladder climbing, movement, jumping, pit checks, and firing. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing || this.dead) return;
    if (this.invulnTicks > 0) this.invulnTicks -= 1;
    if (this.fireCooldown > 0) this.fireCooldown -= 1;
    if (this.ladderRegrabCooldown > 0) this.ladderRegrabCooldown -= 1;
    this.carryWithLift();
    this.prevBottom = this.y + playerSize.height;
    const steppedIntoTop = this.tryAttachLadder();
    if (steppedIntoTop) {
      // Single descent step already applied inside attachToLadder; avoid double-stepping on tick 1.
    } else if (this.climbing) {
      this.stepClimbing(loop);
    } else {
      this.updateHorizontal();
      this.updateVertical(loop);
    }
    if (this.y > viewport.height + tileSize) {
      this.dead = true;
      loop.emit({ type: "player:fell" });
      return;
    }
    this.tryFire(loop);
  }

  /** Grab an overlapping ladder on Up, or descend into a ladder shaft/top lip on Down. */
  private tryAttachLadder(): boolean {
    if (
      this.climbing ||
      this.knockbackLeft > 0 ||
      this.ladderRegrabCooldown > 0
    ) {
      return false;
    }
    const overlapCol = findOverlappingLadderCol(this.grid, this.rect());
    if (this.command.moveY < 0 && overlapCol !== null) {
      this.attachToLadder(overlapCol, false);
      return false;
    }
    if (this.command.moveY > 0) {
      const targetCol =
        overlapCol ?? findLadderBelowFeet(this.grid, this.rect());
      if (targetCol !== null) {
        const steppedThroughTop = overlapCol === null;
        this.attachToLadder(targetCol, steppedThroughTop);
        return steppedThroughTop;
      }
    }
    return false;
  }

  /** Snap Sarah horizontally onto the chosen ladder column and zero free-fall velocity. */
  private attachToLadder(col: number, stepThroughTop: boolean): void {
    this.climbing = true;
    this.x = col * tileSize + (tileSize - playerSize.width) / 2;
    if (stepThroughTop) this.y += physics.ladderClimbDownSpeed;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.coyoteLeft = 0;
    this.jumpBufferLeft = 0;
    this.jumpCutAvailable = false;
  }

  /** Move Sarah on a ladder, jump off on Space, or detach cleanly at deck/edge boundaries. */
  private stepClimbing(loop: EventLoop<Events>): void {
    if (this.command.jumpPressed) {
      this.climbing = false;
      this.ladderRegrabCooldown = physics.ladderRegrabTicks;
      this.vy = physics.playerJumpVelocity;
      this.jumpCutAvailable = true;
      this.jumpBufferLeft = 0;
      this.coyoteLeft = 0;
      this.grounded = false;
      loop.emit({ type: "sound:play", cue: "jump" });
      this.updateHorizontal();
      this.applyGravityAndMoveVertical();
      return;
    }
    if (this.command.moveX !== 0) {
      this.facing = this.command.moveX;
      this.vx = this.command.moveX * physics.playerRunSpeed;
      const movedX = moveHorizontalWithTiles(
        this.grid,
        this.rect(),
        this.vx,
        this.stageWidth,
      );
      this.x = movedX.x;
      this.vx = movedX.vx;
      if (findOverlappingLadderCol(this.grid, this.rect()) === null) {
        this.climbing = false;
        this.updateVertical(loop);
        return;
      }
    } else {
      this.vx = 0;
    }
    if (this.command.moveY < 0) this.climbUp();
    else if (this.command.moveY > 0) this.climbDown();
    else this.vy = 0;
  }

  /** Climb upward along the current ladder column and land cleanly on the top lip. */
  private climbUp(): void {
    const col = Math.floor((this.x + playerSize.width / 2) / tileSize);
    const refRow = Math.floor((this.y + playerSize.height / 2) / tileSize);
    const topRow = findLadderTopRow(this.grid, col, refRow);
    const moved = moveVerticalWithTiles(
      this.grid,
      this.rect(),
      -physics.ladderClimbUpSpeed,
      true,
    );
    this.y = moved.y;
    this.vy = moved.vy;
    this.climbFrame += 0.2;
    if (
      topRow !== null &&
      this.y + playerSize.height <= topRow * tileSize + 2
    ) {
      this.y = topRow * tileSize - playerSize.height;
      this.climbing = false;
      this.grounded = true;
      this.vy = 0;
    }
  }

  /** Climb downward through the ladder shaft until grounding or leaving the ladder. */
  private climbDown(): void {
    const moved = moveVerticalWithTiles(
      this.grid,
      this.rect(),
      physics.ladderClimbDownSpeed,
      true,
    );
    this.y = moved.y;
    this.vy = moved.vy;
    this.climbFrame += 0.2;
    if (
      moved.grounded ||
      findOverlappingLadderCol(this.grid, this.rect()) === null
    ) {
      this.climbing = false;
      this.grounded = moved.grounded;
      this.vy = 0;
    }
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

  /** Consume jump input (including context-sensitive Up off ladders) and release cut. */
  private applyJumpInput(loop: EventLoop<Events>): void {
    const offLadder = findOverlappingLadderCol(this.grid, this.rect()) === null;
    const upOnly = this.command.moveY < 0;
    const jumpPressed =
      this.command.jumpPressed ||
      (offLadder && upOnly && this.command.upPressed);
    const jumpHeld =
      this.command.jumpHeld || (offLadder && upOnly && this.command.upHeld);
    // The departure tick starts grounded. Count only later airborne input samples.
    if (this.grounded) this.coyoteLeft = physics.coyoteTicks;
    this.jumpBufferLeft = jumpPressed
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
    if (this.jumpCutAvailable && !jumpHeld && this.vy < 0) {
      this.vy *= physics.jumpCutMultiplier;
      this.jumpCutAvailable = false;
    }
  }

  /** Resolve gravity, landing, and ceiling impacts after jump input. */
  private updateVertical(loop: EventLoop<Events>): void {
    this.applyJumpInput(loop);
    this.applyGravityAndMoveVertical();
  }

  /** Advance vertical velocity under gravity and resolve solid, lift, and ladder-top collisions. */
  private applyGravityAndMoveVertical(): void {
    const prevY = this.y;
    const preMoveVy = this.vy;
    this.vy = Math.min(physics.maxFallSpeed, this.vy + physics.gravity);
    const moved = moveVerticalWithTiles(this.grid, this.rect(), this.vy);
    const nextRect = { ...this.rect(), y: moved.y };
    const liftHit = this.resolveLiftVertical(prevY, nextRect, preMoveVy);
    if (liftHit) {
      this.y = liftHit.y;
      this.vy = 0;
      this.grounded = liftHit.grounded;
      if (liftHit.grounded) this.jumpCutAvailable = false;
      return;
    }
    this.y = moved.y;
    this.vy = moved.vy;
    this.grounded = moved.grounded;
    if (this.vy >= 0) this.jumpCutAvailable = false;
  }

  /** Carry grounded Sarah smoothly with a moving lift platform underneath her feet. */
  private carryWithLift(): void {
    if (this.climbing || !this.grounded) return;
    const feetY = this.y + playerSize.height;
    for (const lift of this.lifts) {
      if (lift.dy === 0) continue;
      const horizOverlap =
        this.x < lift.x + lift.width && this.x + playerSize.width > lift.x;
      const prevLiftY = lift.y - lift.dy;
      if (horizOverlap && Math.abs(feetY - prevLiftY) <= 3) {
        this.y += lift.dy;
        return;
      }
    }
  }

  /** Resolve landing on top of or bumping the underside of moving lift platforms. */
  private resolveLiftVertical(
    prevY: number,
    nextRect: Rect,
    vy: number,
  ): { y: number; grounded: boolean } | null {
    const prevBottom = prevY + playerSize.height;
    for (const lift of this.lifts) {
      if (vy >= 0) {
        const horizOverlap =
          nextRect.x < lift.x + lift.width &&
          nextRect.x + nextRect.width > lift.x;
        const slop = Math.max(4, Math.abs(lift.dy) + 2);
        if (
          horizOverlap &&
          prevBottom <= lift.y + slop &&
          nextRect.y + nextRect.height >= lift.y
        ) {
          return { y: lift.y - playerSize.height, grounded: true };
        }
      } else if (rectsOverlap(nextRect, lift)) {
        const pushedY = lift.y + lift.height;
        if (findOverlappingSolidTile(this.grid, { ...nextRect, y: pushedY })) {
          continue;
        }
        return { y: pushedY, grounded: false };
      }
    }
    return null;
  }

  /** Spawn horizontal projectiles according to Sarah's currently equipped weapon. */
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
    this.climbing = false;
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
      this.climbing = false;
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
    this.climbing = false;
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
        climbing: this.climbing,
        climbFrame: this.climbFrame,
        invulnTicks: this.invulnTicks,
        runFrame: this.runFrame,
        dead: this.dead,
        moving: Math.abs(this.vx) > 0.1,
      },
    });
  }
}
