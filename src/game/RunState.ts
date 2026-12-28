import { runRules } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  GameScreen,
  PlayerSize,
  StageData,
  WeaponType,
} from "../events/types";
import { buildStage, getStageCount } from "../utils/stages";

/** Own run progression, screen transitions, score, lives, and stage loading. */
export class RunState {
  private screen: GameScreen = "title";
  private stageIndex = 0;
  private stage: StageData = buildStage(0);
  private lives: number = runRules.initialLives;
  private score = 0;
  private kills = 0;
  private playerSize: PlayerSize = "big";
  private weapon: WeaponType = "pistol";
  private stageClearTimer = 0;

  /** Subscribe lifecycle transitions, score updates, deaths, and HUD snapshots to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:start", () => this.startNewRun(loop)),
      loop.on("game:restart", () => this.startNewRun(loop)),
      loop.on("game:pause", () => this.setPause(loop, true)),
      loop.on("game:resume", () => this.setPause(loop, false)),
      loop.on("enemy:killed", ({ score }) => {
        this.score += score;
        this.kills += 1;
      }),
      loop.on("powerup:collected", ({ kind }) => this.scorePickup(kind)),
      loop.on("player:sizeChanged", ({ size }) => {
        this.playerSize = size;
      }),
      loop.on("player:weaponChanged", ({ weapon }) => {
        this.weapon = weapon;
      }),
      loop.on("player:died", () => this.handleLifeLost(loop)),
      loop.on("player:fell", () => this.handleLifeLost(loop)),
      loop.on("player:reachedGoal", () => this.handleStageClear(loop)),
      loop.on("stage:step", () => this.stepStageClear(loop)),
      loop.on("render", () => this.emitHud(loop)),
    ]);
  }

  /** Load stage 0 for the initial title-screen backdrop without starting play. */
  initTitle(loop: EventLoop<Events>): void {
    this.stageIndex = 0;
    this.stage = buildStage(0);
    this.lives = runRules.initialLives;
    this.score = 0;
    this.kills = 0;
    this.screen = "title";
    loop.emit({
      type: "game:stageLoaded",
      stage: this.stage,
      preserveLoadout: false,
    });
    loop.emit({ type: "game:screenChanged", screen: "title" });
  }

  /** Start or restart a fresh campaign from Sector 1. */
  private startNewRun(loop: EventLoop<Events>): void {
    this.stageIndex = 0;
    this.lives = runRules.initialLives;
    this.score = 0;
    this.kills = 0;
    this.stageClearTimer = 0;
    this.loadStage(loop, 0, false);
    this.setScreen(loop, "playing");
  }

  /** Freeze play or the sector countdown until an explicit resume. */
  private setPause(loop: EventLoop<Events>, pause: boolean): void {
    if (pause && (this.screen === "playing" || this.screen === "stageClear")) {
      this.setScreen(loop, "paused");
    } else if (!pause && this.screen === "paused") {
      // Only an unfinished sector transition has a positive timer.
      this.setScreen(loop, this.stageClearTimer > 0 ? "stageClear" : "playing");
    }
  }

  /** Award bonus points for weapon pickups or mushrooms taken at full strength. */
  private scorePickup(kind: string): void {
    if (kind === "mushroom") {
      if (this.playerSize === "big") {
        this.score += runRules.mushroomBonusScore;
      }
      return;
    }
    this.score += runRules.weaponPickupScore;
  }

  /** Spend one life to respawn at stage start, or end the run at zero lives. */
  private handleLifeLost(loop: EventLoop<Events>): void {
    if (this.screen !== "playing") return;
    this.lives -= 1;
    if (this.lives <= 0) {
      this.setScreen(loop, "gameover");
      loop.emit({ type: "sound:play", cue: "gameover" });
      return;
    }
    loop.emit({
      type: "player:respawn",
      ...this.stage.playerStart,
    });
  }

  /** Advance to stage clear transition (or final victory after the last sector). */
  private handleStageClear(loop: EventLoop<Events>): void {
    if (this.screen !== "playing") return;
    this.score += runRules.stageClearBonusScore;
    const isFinalStage = this.stageIndex + 1 >= getStageCount();
    if (isFinalStage) {
      this.setScreen(loop, "victory");
      loop.emit({ type: "sound:play", cue: "victory" });
      return;
    }
    this.stageClearTimer = runRules.stageClearDelayTicks;
    this.setScreen(loop, "stageClear");
    loop.emit({ type: "sound:play", cue: "stageClear" });
  }

  /** Count down the stage-clear banner before loading the next sector. */
  private stepStageClear(loop: EventLoop<Events>): void {
    if (this.screen !== "stageClear") return;
    this.stageClearTimer -= 1;
    if (this.stageClearTimer > 0) return;
    const nextIndex = this.stageIndex + 1;
    this.stageIndex = nextIndex;
    this.loadStage(loop, nextIndex, true);
    this.setScreen(loop, "playing");
  }

  /** Build a fresh stage instance and notify all entities. */
  private loadStage(
    loop: EventLoop<Events>,
    index: number,
    preserveLoadout: boolean,
  ): void {
    this.stage = buildStage(index);
    loop.emit({
      type: "game:stageLoaded",
      stage: this.stage,
      preserveLoadout,
    });
  }

  /** Update screen state and broadcast the transition event. */
  private setScreen(loop: EventLoop<Events>, screen: GameScreen): void {
    this.screen = screen;
    loop.emit({ type: "game:screenChanged", screen });
  }

  /** Emit the current HUD snapshot for presentation. */
  private emitHud(loop: EventLoop<Events>): void {
    loop.emit({
      type: "snapshot:hud",
      hud: {
        screen: this.screen,
        stageIndex: this.stageIndex,
        totalStages: getStageCount(),
        stageName: this.stage.name,
        lives: this.lives,
        score: this.score,
        kills: this.kills,
        playerSize: this.playerSize,
        weapon: this.weapon,
      },
    });
  }
}
