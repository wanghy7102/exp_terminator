import process from "node:process";
import { chromium } from "@playwright/test";
import { preview } from "vite";
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { join } from "node:path";
const data = JSON.parse(readFileSync("docs/itch-io/listing.json", "utf8"));
const { name, version } = JSON.parse(readFileSync("package.json", "utf8"));
const demo = process.argv.includes("--demo");
const folder = demo ? "distribution/preview" : "distribution/itch";
const { title, width, height, scenes } = data;
if (![width, height].every((v) => Number.isInteger(v) && v > 0 && v <= 4096))
  throw Error("Invalid capture size");
const cover = "docs/itch-io/cover.png";
if (!demo) {
  for (const key of [
    "title",
    "summary",
    "description",
    "controls",
    "devices",
    "credits",
    "disclosure",
  ]) {
    if (!data[key]?.trim()) throw Error("Complete listing field " + key);
  }
  if (
    !data.tags.length ||
    scenes.length !== 5 ||
    new Set(scenes.map((s) => s.name)).size !== 5
  )
    throw Error("Supply tags and five uniquely named scenes");
  if (!existsSync(cover)) throw Error("Add approved cover.png");
}
mkdirSync(folder, { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 4195 } });
try {
  const browser = await chromium.launch();
  try {
    const url = server.resolvedUrls.local[0];
    const errors = [];

    const images = new Set();
    for (const [index, scene] of (demo
      ? [{ name: "Calibration", actions: [] }]
      : scenes
    ).entries()) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(url);
      const canvas = page.locator("canvas");
      await canvas.waitFor();
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            globalThis.requestAnimationFrame(() =>
              globalThis.requestAnimationFrame(resolve),
            ),
          ),
      );
      for (const { key, ms } of scene.actions) {
        if (!Number.isInteger(ms) || ms < 0 || ms > 60000)
          throw Error("Invalid action duration");
        if (key) await page.keyboard.down(key);
        await page.waitForTimeout(ms);
        if (key) await page.keyboard.up(key);
      }
      const image = await page.screenshot({
        path: join(folder, "0" + (index + 1) + ".png"),
      });
      images.add(image.toString("base64"));
      await page.context().close();
    }
    if (!demo && images.size !== 5)
      throw Error("Duplicate captures. Review scene actions.");
    if (errors.length) throw errors[0];
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
if (!demo) copyFileSync(cover, join(folder, "cover.png"));
const lines = [
  demo ? "CALIBRATION PREVIEW ONLY" : title,
  "Build " + name + " v" + version,
  data.summary,
  data.description,
  "Controls",
  data.controls,
  "Devices",
  data.devices,
  "Tags",
  data.tags.join(", "),
  "Credits",
  data.credits,
  "AI disclosure",
  data.disclosure,
  "Suggested embed " + width + " x " + height,
  "Upload " +
    name +
    "-v" +
    version +
    ".zip for HTML browser play. Review each screenshot and test the draft before publishing.",
  ...scenes.map((s, i) => String(i + 1) + ". " + s.name),
];
writeFileSync(join(folder, "Listing.txt"), lines.join("\n\n"));
