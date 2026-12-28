import { test, expect } from "@playwright/test";

const fixture = "http://127.0.0.1:4174/";
test("desktop input, blur and restart in the live renderer", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(fixture);
  console.log(browser.version());
  const canvas = page.locator("canvas");
  await page.locator("#btn-start").click();
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  const start = Number(await canvas.getAttribute("data-player-x"));
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("f");
  await expect(canvas).toHaveAttribute("data-shots", /^[1-9]/);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-player-x")))
    .toBeGreaterThan(start + 32);
  // Click the visible Sector 1 lift-up button (col 20, row 8 -> logical world center 656, 272).
  const firstLiftY = async () =>
    Number((await canvas.getAttribute("data-lift-y"))?.split(",")[0]);
  const startLiftY = await firstLiftY();
  const cameraX = Number(await canvas.getAttribute("data-camera-x"));
  const box = await canvas.boundingBox();
  if (!box) throw Error("Missing canvas bounds");
  await page.mouse.click(
    box.x + ((656 - cameraX) / 800) * box.width,
    box.y + (272 / 480) * box.height,
  );
  await expect.poll(firstLiftY).toBeLessThan(startLiftY);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.locator("#btn-resume")).toBeFocused();
  await page.keyboard.up("f");
  await page.keyboard.up("ArrowRight");
  await page.locator("#btn-restart").click();
  await expect(canvas).toHaveAttribute("data-player-x", String(start));
  await expect(canvas).toHaveAttribute("data-shots", "0");
  expect(errors).toEqual([]);
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test.describe("touch " + viewport.width, () => {
    test.use({ viewport, hasTouch: true });
    test("tap moves, pauses and resumes with all targets in view", async ({
      page,
    }) => {
      await page.goto(fixture);
      const canvas = page.locator("canvas");
      await expect(page.locator("#btn-start")).toBeInViewport({ ratio: 1 });
      await page.locator("#btn-start").tap();
      await expect(canvas).toHaveAttribute("data-screen", "playing");
      await expect(canvas).toBeInViewport({ ratio: 1 });
      for (const action of [
        "left",
        "right",
        "up",
        "down",
        "pause",
        "jump",
        "fire",
      ]) {
        const button = page.locator("#pad-" + action);
        await expect(button).toBeInViewport({ ratio: 1 });
        const box = await button.boundingBox();
        expect(box?.width).toBeGreaterThanOrEqual(44);
        expect(box?.height).toBeGreaterThanOrEqual(44);
      }
      const start = Number(await canvas.getAttribute("data-player-x"));
      await page.locator("#pad-right").tap();
      await expect
        .poll(async () => Number(await canvas.getAttribute("data-player-x")))
        .toBeGreaterThan(start);
      const beforeJumpY = Number(await canvas.getAttribute("data-player-y"));
      await page.locator("#pad-up").tap();
      await expect
        .poll(async () => Number(await canvas.getAttribute("data-player-y")))
        .toBeLessThan(beforeJumpY);
      await page.locator("#pad-fire").tap();
      await expect(canvas).toHaveAttribute("data-shots", /^[1-9]/);
      await page.locator("#pad-pause").tap();
      await expect(canvas).toHaveAttribute("data-screen", "paused");
      await page.locator("#btn-resume").tap();
      await expect(canvas).toHaveAttribute("data-screen", "playing");
    });
  });
}

test("production game over and retry after three missed jumps", async ({
  page,
}) => {
  // Three runs to the first gap take roughly eight seconds at 60 Hz.
  test.setTimeout(45000);
  await page.goto("/");
  await page.locator("#btn-start").click();
  await page.keyboard.down("ArrowRight");
  await expect(page.locator("#btn-retry")).toBeFocused({ timeout: 35000 });
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#panel-playing")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#btn-resume")).toBeFocused();
});
