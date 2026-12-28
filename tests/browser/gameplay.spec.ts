import { expect, test } from "@playwright/test";

test("player can start, move, jump, fire, pause, and resume cleanly", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("http://127.0.0.1:4174/");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeInViewport({ ratio: 1 });
  await expect(
    page.getByRole("button", { name: "Start Mission" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Start Mission" }).click();
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  await expect(canvas).toHaveAttribute("data-shielded", "true");
  await expect(canvas).toHaveAttribute("data-weapon", "pistol");

  const startX = Number(await canvas.getAttribute("data-player-x"));
  await page.keyboard.down("KeyD");
  await page.keyboard.down("KeyF");
  await page.keyboard.press("Space");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-player-x")))
    .toBeGreaterThan(startX + 60);
  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyF");

  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-screen", "paused");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(canvas).toHaveAttribute("data-screen", "playing");

  expect(errors).toEqual([]);
});

test("Enter activates the primary menu action without a mouse", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:4174/");
  const canvas = page.locator("canvas");
  await expect(page.locator("#btn-start")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  await page.keyboard.down("Enter");
  await page.keyboard.press("Escape");
  await expect(page.locator("#btn-resume")).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(canvas).toHaveAttribute("data-screen", "paused");
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-screen", "playing");
});
test("focus restoration leaves the mission paused", async ({ page }) => {
  await page.goto("http://127.0.0.1:4174/");
  await page.locator("#btn-start").click();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(canvas).toHaveAttribute("data-screen", "paused");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator("#btn-resume")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-screen", "playing");
});

test("full status renders a red life heart and cyan shield badge in the HUD", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#btn-start").click();
  const canvas = page.locator("canvas");
  await expect
    .poll(() =>
      canvas.evaluate((element) => {
        if (!(element instanceof HTMLCanvasElement))
          throw Error("Missing canvas");
        const ctx = element.getContext("2d");
        if (!ctx) throw Error("Missing game context");
        const countColor = (
          startX: number,
          target: readonly [number, number, number],
        ) => {
          const row = ctx.getImageData(startX, 20, 18, 1).data;
          let count = 0;
          for (let i = 0; i < row.length; i += 4) {
            if (
              row[i] === target[0] &&
              row[i + 1] === target[1] &&
              row[i + 2] === target[2] &&
              row[i + 3] === 255
            )
              count++;
          }
          return count;
        };
        // Sample a horizontal scanline through the life heart and active shield badge.
        return [countColor(12, [255, 50, 68]), countColor(34, [56, 189, 248])];
      }),
    )
    .toEqual([16, 14]);
});
test("the pause menu preserves mute across a fresh game load", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.locator("#btn-mute");
  for (const muted of [false, true]) {
    await page.locator("#btn-start").click();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveText(muted ? "Sound: Off" : "Sound: On");
    if (!muted) {
      await toggle.click();
      await expect(toggle).toHaveText("Sound: Off");
      await page.reload();
    }
  }
});

test("clickable lift widget responds to hover/click while playing and ignores paused clicks", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:4174/");
  await page.locator("#btn-start").click();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-screen", "playing");
  const firstLiftY = async () =>
    Number((await canvas.getAttribute("data-lift-y"))?.split(",")[0]);
  const startLiftY = await firstLiftY();
  const box = await canvas.boundingBox();
  if (!box) throw Error("Missing canvas bounds");
  // Sector 1 lift-up button sits at col 20, row 8 (logical center 656, 272).
  const btnX = box.x + (656 / 800) * box.width;
  const btnY = box.y + (272 / 480) * box.height;
  await page.mouse.move(btnX, btnY);
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await page.mouse.click(btnX, btnY);
  await expect.poll(firstLiftY).toBeLessThan(startLiftY);

  // Clicking the lift-down button while paused must not move the lift.
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-screen", "paused");
  const pausedLiftY = await firstLiftY();
  const downY = box.y + (304 / 480) * box.height;
  await page.mouse.click(btnX, downY);
  await page.waitForTimeout(150);
  expect(await firstLiftY()).toBe(pausedLiftY);
});

test("climbs a ladder with W/Up, fires horizontally while clinging, and jumps off with Space", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("http://127.0.0.1:4174/");
  await page.locator("#btn-start").click();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-screen", "playing");

  const runUntilX = async (targetX: number) => {
    for (let i = 0; i < 450; i++) {
      const x = Number(await canvas.getAttribute("data-player-x"));
      if (x >= targetX) return x;
      await page.clock.runFor(16);
    }
    throw Error(`Did not reach x=${targetX}`);
  };

  // Run right, firing to clear opening troopers, and jump cleanly across the cols 17..18 pit.
  await page.keyboard.down("KeyD");
  await page.keyboard.down("KeyF");
  await runUntilX(490);
  await page.keyboard.down("Space");
  await runUntilX(650);
  await page.keyboard.up("Space");

  // Approach Sector 1's first ladder at col 35 (logical x 1120..1152).
  await runUntilX(1124);
  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyF");

  // Wait for pre-climb bullets and pistol cooldown to expire so the climbing-fire check tests a fresh shot.
  for (let i = 0; i < 60; i++) {
    if ((await canvas.getAttribute("data-shots")) === "0" && i >= 14) break;
    await page.clock.runFor(16);
  }
  await expect(canvas).toHaveAttribute("data-shots", "0");

  // Climb onto the ladder with W, fire horizontally while clinging, then detach with Space.
  await page.keyboard.down("KeyW");
  await page.clock.runFor(80);
  await expect(canvas).toHaveAttribute("data-climbing", "true");
  await page.keyboard.down("KeyF");
  await page.clock.runFor(64);
  await expect(canvas).toHaveAttribute("data-shots", /^[1-9]/);
  await expect(canvas).toHaveAttribute("data-climbing", "true");
  await page.keyboard.up("KeyF");
  await page.keyboard.down("Space");
  await page.clock.runFor(64);
  await expect(canvas).toHaveAttribute("data-climbing", "false");
  await page.keyboard.up("Space");
  await page.keyboard.up("KeyW");
});

test("missing player art blocks play until a successful retry", async ({
  page,
}) => {
  const playerImage = "**/assets/shared/player.png";
  await page.route(playerImage, (route) => route.abort());
  await page.goto("http://127.0.0.1:4174/");
  const retry = page.getByRole("button", { name: "Retry loading" });
  await expect(retry).toBeFocused();
  await expect(page.locator("#panel-playing")).toBeHidden();
  await page.unroute(playerImage);
  await retry.click();
  await page.getByRole("button", { name: "Start Mission" }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-screen",
    "playing",
  );
});
