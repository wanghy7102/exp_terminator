/** Present one accessible screen and move focus only on a real transition. */
export function screenManager<S>(
  panels: ReadonlyMap<S, HTMLElement>,
  clearInput: () => void,
) {
  let active: HTMLElement | undefined;
  return (screen: S) => {
    const panel = panels.get(screen);
    if (!panel) throw new Error("Unknown screen");
    if (panel === active) return;
    clearInput();
    for (const element of panels.values()) element.hidden = element !== panel;
    panel.tabIndex = -1;
    (panel.querySelector("button") ?? panel).focus({ preventScroll: true });
    active = panel;
  };
}
