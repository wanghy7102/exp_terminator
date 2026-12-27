import type { InputProvider } from "../platform/ports";
/** Bind focus loss once per scene. Regaining focus never resumes by itself. */
export function watchFocus(suspend: () => void) {
  const hidden = () => {
    if (document.hidden) suspend();
  };
  window.addEventListener("blur", suspend);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    window.removeEventListener("blur", suspend);
    document.removeEventListener("visibilitychange", hidden);
  };
}
/** Map physical codes to actions while preserving browser shortcuts and editable fields. */
export function keyboard<A extends string>(
  bindings: ReadonlyMap<string, A>,
): InputProvider<A> {
  return {
    connect(send, suspend) {
      const pressed = new Map<string, A>();
      const reset = () => {
        for (const action of new Set(pressed.values())) send(action, false);
        pressed.clear();
      };
      const unfocus = watchFocus(() => {
        reset();
        suspend();
      });
      const down = (e: KeyboardEvent) => {
        const action = bindings.get(e.code);
        if (!action || isReserved(e)) return;
        e.preventDefault();
        if (e.repeat || pressed.has(e.code)) return;
        const already = [...pressed.values()].includes(action);
        pressed.set(e.code, action);
        if (!already) send(action, true);
      };
      const up = (e: KeyboardEvent) => {
        const action = pressed.get(e.code);
        if (!action) return;
        pressed.delete(e.code);
        if (![...pressed.values()].includes(action)) send(action, false);
      };
      window.addEventListener("keydown", down);
      window.addEventListener("keyup", up);
      return () => {
        unfocus();
        window.removeEventListener("keydown", down);
        window.removeEventListener("keyup", up);
        reset();
      };
    },
  };
}

/** Keep shortcuts and form controls under browser ownership. */
function isReserved(e: KeyboardEvent) {
  return (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.isComposing ||
    (e.target instanceof HTMLElement &&
      !!e.target.closest("input,textarea,select,button,[contenteditable]"))
  );
}
