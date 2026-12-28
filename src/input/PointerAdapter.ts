import { viewport } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type { Events, WidgetButtonSnapshot } from "../events/types";
import { projectPointer } from "../rendering/Viewport";
import { findClickedWidgetButton } from "../utils/tilePhysics";

/** Bind direct mouse clicks and touch taps on visible canvas widget buttons. */
export function bindCanvasWidgets(
  loop: EventLoop<Events>,
  canvas: HTMLCanvasElement,
  unlock: () => void,
): () => void {
  let playing = false;
  let cameraX = 0;
  let buttons: readonly WidgetButtonSnapshot[] = [];
  let queuedButtonIds: string[] = [];

  /** Map a pointer event's client position to a visible widget button ID, if any. */
  const hitButton = (event: PointerEvent): string | null => {
    if (!playing) return null;
    const pt = projectPointer(
      event.clientX,
      event.clientY,
      canvas.getBoundingClientRect(),
      viewport,
    );
    if (!pt) return null;
    return findClickedWidgetButton(
      buttons,
      cameraX,
      pt.x,
      pt.y,
      event.pointerType !== "mouse",
    );
  };

  /** Queue widget activation when clicking or tapping an active visible button. */
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const buttonId = hitButton(event);
    if (!buttonId) return;
    event.preventDefault();
    unlock();
    queuedButtonIds.push(buttonId);
  };

  /** Show a pointer cursor on desktop when hovering over a visible widget button. */
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    canvas.style.cursor = hitButton(event) ? "pointer" : "";
  };

  /** Reset cursor when the pointer leaves the canvas. */
  const onPointerLeave = () => {
    canvas.style.cursor = "";
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);

  const stopEvents = combineUnsubscribes([
    loop.on("game:screenChanged", ({ screen }) => {
      playing = screen === "playing";
      if (!playing) {
        queuedButtonIds = [];
        canvas.style.cursor = "";
      }
    }),
    loop.on("snapshot:stage", ({ stage }) => {
      cameraX = stage.cameraX;
      buttons = stage.buttons;
    }),
    loop.on("input:sample", () => {
      if (!playing || queuedButtonIds.length === 0) {
        queuedButtonIds = [];
        return;
      }
      const pending = queuedButtonIds;
      queuedButtonIds = [];
      for (const buttonId of pending) {
        loop.emit({ type: "widget:activate", buttonId });
      }
    }),
  ]);

  return () => {
    stopEvents();
    queuedButtonIds = [];
    canvas.style.cursor = "";
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerleave", onPointerLeave);
  };
}
