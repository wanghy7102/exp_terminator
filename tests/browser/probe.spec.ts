import { expect, test } from "@playwright/test";

test("probe is restricted to the fixture server", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  expect(await page.locator("canvas").getAttribute("data-player-x")).toBeNull();

  await page.goto("http://127.0.0.1:4174/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-screen", "title");
  await expect(canvas).toHaveAttribute("data-player-x", /\d+/);
  await page.getByRole("button", { name: "Start Mission" }).click();
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  const startX = Number(await canvas.getAttribute("data-player-x"));
  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-player-x")))
    .toBeGreaterThan(startX + 40);
  await page.keyboard.up("ArrowRight");
});

test("keyboard aliases, blur, fresh presses and teardown", async ({ page }) => {
  await page.goto("http://127.0.0.1:4174/");
  const events = await page.evaluate(async () => {
    const url = "/src/input/KeyboardAdapter.ts";
    const { keyboard } = (await import(
      url
    )) as typeof import("../../src/input/KeyboardAdapter");
    const events: string[] = [];
    const stop = keyboard(
      new Map([
        ["Space", "fire"],
        ["KeyF", "fire"],
      ]),
    ).connect(
      (a, d) => events.push(a + String(d)),
      () => events.push("blur"),
    );
    const press = (code: string, repeat = false) =>
      window.dispatchEvent(new KeyboardEvent("keydown", { code, repeat }));
    press("Space");
    press("KeyF");
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space" }));
    window.dispatchEvent(new Event("blur"));
    press("Space", true);
    press("Space");
    stop();
    press("Space");
    return events;
  });
  expect(events).toEqual([
    "firetrue",
    "firefalse",
    "blur",
    "firetrue",
    "firefalse",
  ]);
});

test("screen transitions clear actions once and focus the active panel", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:4174/");
  const result = await page.evaluate(async () => {
    const url = "/src/ui/ScreenManager.ts";
    const { screenManager } = (await import(
      url
    )) as typeof import("../../src/ui/ScreenManager");
    const panels = [
      document.createElement("section"),
      document.createElement("section"),
    ] as const;
    document.body.append(...panels);
    let cleared = 0;
    const show = screenManager(
      new Map([
        [1, panels[0]],
        [2, panels[1]],
      ]),
      () => cleared++,
    );
    show(1);
    show(1);
    show(2);
    return [
      cleared,
      panels[0].hidden,
      panels[1].hidden,
      document.activeElement === panels[1],
    ];
  });
  expect(result).toEqual([2, true, false, true]);
});
