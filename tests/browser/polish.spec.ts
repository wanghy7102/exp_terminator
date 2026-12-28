import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });
test("opening art remains stable with reduced motion", async ({ page }) => {
  await page.goto("http://127.0.0.1:4174/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-screen", "title");
  // Raw logical pixels avoid CSS resampling and OS-specific font rendering.
  for (const [name, x, y, width, height] of [
    ["player", 50, 368, 60, 48],
    ["pickup", 324, 324, 24, 24],
    ["widget", 640, 256, 32, 32],
  ] as const) {
    const png = await canvas.evaluate(
      (source, region) => {
        if (!(source instanceof HTMLCanvasElement))
          throw Error("Missing game canvas");
        const crop = document.createElement("canvas");
        crop.width = region.width;
        crop.height = region.height;
        crop.getContext("2d")?.drawImage(source, -region.x, -region.y);
        return crop.toDataURL().split(",")[1];
      },
      { x, y, width, height },
    );
    if (!png) throw Error("Missing PNG");
    expect(Buffer.from(png, "base64")).toMatchSnapshot(name + ".png", {
      threshold: 0,
      maxDiffPixels: 0,
    });
  }
});

test.describe("touch pad", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("moves, jumps and fires together then releases on cancellation and pause", async ({
    page,
  }) => {
    await page.goto("http://127.0.0.1:4174/");
    await page.locator("#btn-start").tap();
    const canvas = page.locator("canvas");
    const client = await page.context().newCDPSession(page);
    const points = await Promise.all(
      ["right", "jump", "fire"].map(async (name, id) => {
        const box = await page.locator("#pad-" + name).boundingBox();
        if (!box) throw Error("Missing " + name);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
      }),
    );
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points,
    });
    await expect
      .poll(() =>
        canvas.evaluate((c) => Number(c.getAttribute("data-player-x"))),
      )
      .toBeGreaterThan(75);
    await expect
      .poll(() =>
        canvas.evaluate((c) => Number(c.getAttribute("data-player-y"))),
      )
      .toBeLessThan(352);
    await expect(canvas).toHaveAttribute("data-shots", /^[1-9]/);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await expect(canvas).toHaveAttribute("data-shots", "0");
    const x = await canvas.getAttribute("data-player-x");
    await page.locator("#pad-pause").tap();
    await page.locator("#btn-resume").tap();
    await expect(canvas).toHaveAttribute("data-screen", "playing");
    expect(await canvas.getAttribute("data-player-x")).toBe(x);
  });

  test("holds movement on touch pad while tapping a canvas widget button simultaneously", async ({
    page,
  }) => {
    await page.goto("http://127.0.0.1:4174/");
    await page.locator("#btn-start").tap();
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-screen", "playing");
    const startX = Number(await canvas.getAttribute("data-player-x"));
    const startLiftY = Number(
      (await canvas.getAttribute("data-lift-y"))?.split(",")[0],
    );
    const padBox = await page.locator("#pad-right").boundingBox();
    const canvasBox = await canvas.boundingBox();
    if (!padBox || !canvasBox) throw Error("Missing bounds");
    const client = await page.context().newCDPSession(page);
    const movePt = {
      x: padBox.x + padBox.width / 2,
      y: padBox.y + padBox.height / 2,
      id: 1,
    };
    const cameraX = Number(await canvas.getAttribute("data-camera-x"));
    const widgetPt = {
      x: canvasBox.x + ((656 - cameraX) / 800) * canvasBox.width,
      y: canvasBox.y + (272 / 480) * canvasBox.height,
      id: 2,
    };
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [movePt],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [movePt, widgetPt],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [widgetPt],
    });
    await expect
      .poll(() =>
        canvas.evaluate((c) =>
          Number(c.getAttribute("data-lift-y")?.split(",")[0]),
        ),
      )
      .toBeLessThan(startLiftY);
    await expect
      .poll(() =>
        canvas.evaluate((c) => Number(c.getAttribute("data-player-x"))),
      )
      .toBeGreaterThan(startX + 20);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
  });
});
test.describe("hybrid input", () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });
  test("Enter on a touch direction moves one step and restores keyboard shortcuts", async ({
    page,
  }) => {
    await page.goto("http://127.0.0.1:4174/");
    await page.locator("#btn-start").tap();
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-screen", "playing");
    const before = Number(await canvas.getAttribute("data-player-x"));
    await page.locator("#pad-right").press("Enter");
    await expect
      .poll(() =>
        canvas.evaluate((c) => Number(c.getAttribute("data-player-x"))),
      )
      .toBeGreaterThan(before);
    await expect(page.locator("#panel-playing")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(canvas).toHaveAttribute("data-screen", "paused");
  });
});
