/** Convert a pointer to logical units, excluding letterbox space. */
export function projectPointer(
  x: number,
  y: number,
  canvas: DOMRectReadOnly,
  size: { width: number; height: number },
) {
  if (
    canvas.width <= 0 ||
    canvas.height <= 0 ||
    x < canvas.left ||
    x >= canvas.right ||
    y < canvas.top ||
    y >= canvas.bottom
  )
    return null;
  return {
    x: ((x - canvas.left) * size.width) / canvas.width,
    y: ((y - canvas.top) * size.height) / canvas.height,
  };
}
/** Follow live system motion changes unless the player overrides the preference. */
export function watchMotion(
  override: boolean | null,
  apply: (reduced: boolean) => void,
) {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  const sync = () => apply(override ?? query.matches);
  sync();
  query.addEventListener("change", sync);
  return () => query.removeEventListener("change", sync);
}
