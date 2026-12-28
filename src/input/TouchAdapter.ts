import type { EventLoop } from "../events/EventLoop";
import type { Events } from "../events/types";
import type { InputManager } from "./InputManager";

const controls = [
  "left",
  "right",
  "up",
  "down",
  "jump",
  "fire",
  "pause",
] as const;
export type ControlAction = (typeof controls)[number];

/** Capture fingers independently so sliding off a held button still releases it. */
export function bindTouch(
  loop: EventLoop<Events>,
  input: InputManager<ControlAction>,
  unlock: () => void,
) {
  const pad = document.getElementById("touch-pad");
  if (!pad) throw Error("Missing touch pad");
  const abort = new AbortController();
  const options = { signal: abort.signal };
  for (const action of controls) {
    const button = document.getElementById("pad-" + action);
    if (!button) throw Error("Missing control " + action);
    if (action === "pause") {
      button.addEventListener(
        "click",
        () => loop.emit({ type: "game:pause" }),
        options,
      );
      continue;
    }
    bindAction(button, action, input, unlock, options);
  }
  const stop = loop.on("game:screenChanged", ({ screen }) => {
    pad.inert = screen !== "playing";
  });
  return () => {
    stop();
    abort.abort();
    pad.inert = true;
  };
}

/** Buffer assistive button clicks and track the lifetime of each pointer hold. */
function bindAction(
  button: HTMLElement,
  action: ControlAction,
  input: InputManager<ControlAction>,
  unlock: () => void,
  options: AddEventListenerOptions,
) {
  // Native keyboard and assistive activation has no pointer ID.
  button.addEventListener(
    "click",
    (event) => {
      if (event.detail === 0) {
        unlock();
        input.update(action, true, -2);
        input.update(action, false, -2);
        document
          .getElementById("panel-playing")
          ?.focus({ preventScroll: true });
      }
    },
    options,
  );
  button.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || button.closest("[inert]")) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      unlock();
      input.update(action, true, event.pointerId);
    },
    options,
  );
  const release = (event: PointerEvent) =>
    input.update(action, false, event.pointerId);
  button.addEventListener("pointerup", release, options);
  button.addEventListener("pointercancel", release, options);
  button.addEventListener("lostpointercapture", release, options);
}
