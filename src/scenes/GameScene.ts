import { artworkReady, preloadArtwork } from "../rendering/artwork";
import Phaser from "phaser";
import { SoundSynth } from "../audio/SoundSynth";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type { Events, GameScreen, HudSnapshot } from "../events/types";
import { createGameWorld } from "../game/createGameWorld";
import type { GameSession } from "../game/GameSession";
import { bindCanvasWidgets } from "../input/PointerAdapter";
import { bindTouch, type ControlAction } from "../input/TouchAdapter";
import { InputManager } from "../input/InputManager";
import { keyboard } from "../input/KeyboardAdapter";
import { GameRenderer } from "../rendering/GameRenderer";
import { watchMotion } from "../rendering/Viewport";
import { preferences } from "../storage/Preferences";
import { screenManager } from "../ui/ScreenManager";

const keyBindings = new Map<string, ControlAction>([
  ["ArrowLeft", "left"],
  ["KeyA", "left"],
  ["ArrowRight", "right"],
  ["KeyD", "right"],
  ["ArrowUp", "up"],
  ["KeyW", "up"],
  ["ArrowDown", "down"],
  ["KeyS", "down"],
  ["Space", "jump"],
  ["KeyF", "fire"],
  ["KeyJ", "fire"],
  ["KeyZ", "fire"],
  ["KeyX", "fire"],
  ["Enter", "fire"],
  ["ShiftLeft", "fire"],
  ["ShiftRight", "fire"],
  ["Escape", "pause"],
  ["KeyP", "pause"],
]);

/** Primary Phaser scene wiring simulation, keyboard input, audio, HUD, and overlays. */
export class GameScene extends Phaser.Scene {
  private session?: GameSession;

  /** Load the shared sheets and every sector before enabling gameplay. */
  preload(): void {
    preloadArtwork(this);
  }

  /** Construct a fresh game world per scene start and clean up every listener on shutdown. */
  create(): void {
    if (!artworkReady(this)) {
      showLoadError();
      return;
    }
    const world = createGameWorld();
    const { loop, session } = world;
    this.session = session;
    const input = new InputManager<ControlAction>();
    const renderer = new GameRenderer();
    const sound = new SoundSynth();
    const prefsStore = preferences();
    const prefs = prefsStore.read();

    const disconnect = combineUnsubscribes([
      bindInputSample(loop, input),
      bindCanvasWidgets(loop, this.game.canvas, () => sound.unlock()),
      bindKeyboard(loop, input, sound),
      bindTouch(loop, input, () => sound.unlock()),
      bindOverlayButtons(loop, sound, prefsStore, prefs),
      watchMotion(prefs.reducedMotion, (reduced) =>
        renderer.setReducedMotion(reduced),
      ),
      renderer.connect(loop, this),
      sound.connect(loop, prefs.muted),
      bindScreens(loop, () => input.clear()),
      import.meta.env.DEV && import.meta.env.MODE === "browser-test"
        ? attachProbe(loop, this.game.canvas)
        : () => undefined,
      world.dispose,
    ]);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, disconnect);
  }

  /** Pass elapsed milliseconds from Phaser into the fixed-tick simulation session. */
  update(_time: number, delta: number): void {
    this.session?.frame(delta);
  }
}

/** Offer a fresh page load instead of starting with missing textures. */
function showLoadError(): void {
  const message = document.querySelector("#panel-title p");
  if (message)
    message.textContent = "Game images failed to load. Please try again.";
  const button = document.querySelector<HTMLButtonElement>("#btn-start");
  if (!button) return;
  button.disabled = false;
  button.textContent = "Retry loading";
  button.addEventListener("click", () => location.reload(), { once: true });
  button.focus();
}

/** Connect physical keyboard bindings and blur-to-pause behavior to the loop. */
function bindKeyboard(
  loop: EventLoop<Events>,
  input: InputManager<ControlAction>,
  sound: SoundSynth,
): () => void {
  return keyboard(keyBindings).connect(
    (action, down) => {
      if (down) sound.unlock();
      if (action === "pause" && down) {
        loop.emit({ type: "game:pause" });
        return;
      }
      input.update(action, down);
    },
    () => {
      input.clear();
      sound.suspend();
      loop.emit({ type: "game:pause" });
    },
  );
}

/** Sample buffered and held input once per simulation tick. */
function bindInputSample(
  loop: EventLoop<Events>,
  input: InputManager<ControlAction>,
): () => void {
  return loop.on("input:sample", () => {
    // Consume fresh edges even while held so a release cannot add a stale step.
    const left = input.consume("left") || input.active("left");
    const right = input.consume("right") || input.active("right");
    const moveX = left === right ? 0 : right ? 1 : -1;
    const upPressed = input.consume("up");
    const upHeld = input.active("up");
    const up = upPressed || upHeld;
    const down = input.consume("down") || input.active("down");
    const moveY = up === down ? 0 : down ? 1 : -1;
    loop.emit({
      type: "player:command",
      command: {
        moveX,
        moveY,
        upPressed,
        upHeld,
        jumpPressed: input.consume("jump"),
        jumpHeld: input.active("jump"),
        firePressed: input.consume("fire"),
        fireHeld: input.active("fire"),
      },
    });
  });
}

/** Connect overlay panel visibility and summary stats to screen transitions. */
function bindScreens(
  loop: EventLoop<Events>,
  clearInput: () => void,
): () => void {
  const panels = new Map<GameScreen, HTMLElement>();
  const screenIds: readonly GameScreen[] = [
    "title",
    "playing",
    "paused",
    "stageClear",
    "victory",
    "gameover",
  ];
  for (const id of screenIds) {
    const el = document.getElementById(`panel-${id}`);
    if (el) panels.set(id, el);
  }
  const show = screenManager(panels, clearInput);
  let lastHud: HudSnapshot | undefined;
  const stopHud = loop.on("snapshot:hud", ({ hud }) => {
    lastHud = hud;
    syncStats(hud);
  });
  const stopScreen = loop.on("game:screenChanged", ({ screen }) => {
    if (panels.has(screen)) show(screen);
    if (lastHud) syncStats(lastHud);
  });
  document
    .querySelector<HTMLButtonElement>("#btn-start")
    ?.removeAttribute("disabled");
  show("title");
  return combineUnsubscribes([stopHud, stopScreen]);
}

/** Mirror score, kills, and sector title into accessible overlay summary elements. */
function syncStats(hud: HudSnapshot): void {
  setText("stat-stage-name", hud.stageName);
  setText("stat-victory-score", String(hud.score));
  setText("stat-victory-kills", String(hud.kills));
  setText("stat-gameover-score", String(hud.score));
  setText("stat-gameover-kills", String(hud.kills));
}

/** Safely update text content when a matching DOM element exists. */
function setText(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el && el.textContent !== value) el.textContent = value;
}

/** Wire Start, Resume, Restart, Retry, and Mute buttons across overlay panels. */
function bindOverlayButtons(
  loop: EventLoop<Events>,
  sound: SoundSynth,
  prefsStore: ReturnType<typeof preferences>,
  prefs: { muted: boolean; reducedMotion: boolean | null },
): () => void {
  const cleanups: (() => void)[] = [];
  const wire = (id: string, handler: () => void) => {
    const el = document.getElementById(id);
    if (!el) return;
    const wrapped = () => {
      sound.unlock();
      handler();
    };
    // Enter may still be held for firing when a new menu takes focus.
    const ignoreHeldEnter = (event: KeyboardEvent) => {
      if (event.key === "Enter" && event.repeat) event.preventDefault();
    };
    el.addEventListener("keydown", ignoreHeldEnter);
    cleanups.push(() => el.removeEventListener("keydown", ignoreHeldEnter));
    el.addEventListener("click", wrapped);
    cleanups.push(() => el.removeEventListener("click", wrapped));
  };
  wire("btn-start", () => loop.emit({ type: "game:start" }));
  wire("btn-resume", () => loop.emit({ type: "game:resume" }));
  wire("btn-restart", () => loop.emit({ type: "game:restart" }));
  wire("btn-play-again", () => loop.emit({ type: "game:restart" }));
  wire("btn-retry", () => loop.emit({ type: "game:restart" }));
  cleanups.push(wireMuteButton(sound, prefsStore, prefs));
  return combineUnsubscribes(cleanups);
}

/** Bind the mute button label and persistent preference toggle. */
function wireMuteButton(
  sound: SoundSynth,
  prefsStore: ReturnType<typeof preferences>,
  prefs: { muted: boolean; reducedMotion: boolean | null },
): () => void {
  const muteBtn = document.getElementById("btn-mute");
  if (!muteBtn) return () => undefined;
  const syncLabel = () => {
    muteBtn.textContent = prefs.muted ? "Sound: Off" : "Sound: On";
  };
  const onClick = () => {
    sound.unlock();
    prefs.muted = !prefs.muted;
    sound.setMuted(prefs.muted);
    prefsStore.write(prefs);
    syncLabel();
  };
  syncLabel();
  muteBtn.addEventListener("click", onClick);
  return () => muteBtn.removeEventListener("click", onClick);
}

/** Expose read-only canvas attributes exclusively in the browser-test dev server. */
function attachProbe(
  loop: EventLoop<Events>,
  canvas: HTMLCanvasElement,
): () => void {
  return combineUnsubscribes([
    loop.on("snapshot:player", ({ player }) => {
      canvas.setAttribute("data-player-x", String(Math.round(player.x)));
      canvas.setAttribute("data-player-y", String(Math.round(player.y)));
      canvas.setAttribute("data-shielded", String(player.shielded));
      canvas.setAttribute("data-climbing", String(player.climbing));
      canvas.setAttribute("data-weapon", player.weapon);
    }),
    loop.on("snapshot:projectiles", ({ projectiles }) => {
      canvas.dataset.shots = String(
        projectiles.filter((p) => p.owner === "player").length,
      );
    }),
    loop.on("snapshot:stage", ({ stage }) => {
      canvas.setAttribute("data-camera-x", String(Math.round(stage.cameraX)));
      canvas.setAttribute(
        "data-lift-y",
        stage.lifts.map((l) => Math.round(l.y)).join(","),
      );
    }),
    loop.on("snapshot:hud", ({ hud }) => {
      canvas.setAttribute("data-screen", hud.screen);
      canvas.setAttribute("data-score", String(hud.score));
    }),
  ]);
}
