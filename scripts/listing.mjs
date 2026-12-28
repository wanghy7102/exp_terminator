import process from "node:process";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import { preview } from "vite";
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const { width, height, route } = JSON.parse(
  readFileSync("docs/itch-io/listing.json", "utf8"),
);
const { name, version } = JSON.parse(readFileSync("package.json", "utf8"));
const demo = process.argv.includes("--demo");
const folder = demo ? "distribution/preview" : "distribution/itch";
const data = demo
  ? { tags: [] }
  : JSON.parse(readFileSync("distribution/listing.json", "utf8"));
const { title } = data;
const scenes = route.flatMap((stage) => stage.scenes);
if (![width, height].every((v) => Number.isInteger(v) && v > 0 && v <= 4096))
  throw Error("Invalid capture size");
if (
  route.length !== 3 ||
  route.some((stage) => !stage.scenes.length) ||
  scenes.length !== 5 ||
  new Set(scenes.map((s) => s.name.trim())).size !== 5 ||
  scenes.some((s) => !s.name.trim())
)
  throw Error("Supply five uniquely named scenes across all three sectors");
if (!demo) {
  for (const key of [
    "title",
    "summary",
    "description",
    "controls",
    "devices",
    "credits",
    "disclosure",
  ])
    if (!data[key]?.trim()) throw Error("Complete listing field " + key);
  if (!Array.isArray(data.tags) || !data.tags.length)
    throw Error("Supply tags");
}
const file = name + "-v" + version + ".zip";
const archive = join("distribution", file);
const digest = createHash("sha256").update(readFileSync(archive)).digest("hex");
if (readFileSync(archive + ".sha256", "utf8").trim() !== digest + "  " + file)
  throw Error("Candidate checksum mismatch");
mkdirSync(folder, { recursive: true });

/** Capture the title as a separate cover, then drive an untouched gameplay page. */
async function capture(url) {
  const browser = await chromium.launch();
  try {
    const cover = await browser.newPage({
      viewport: { width: 630, height: 500 },
    });
    await cover.goto(url);
    await cover.locator("#btn-start:enabled").waitFor();
    await cover.addStyleTag({
      content: `footer,.intro>:not(h1){display:none}body{background:#080e1b}main{overflow:hidden}canvas{transform:scale(1.1)}.intro{padding-top:2em}h1{transform:skew(-9deg) scale(1.1)}`,
    });
    await cover.screenshot({ path: join(folder, "cover.png") });
    await cover.close();
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.clock.install();
    await page.goto(url);
    await page.locator("#btn-start:enabled").waitFor();
    await page.clock.pauseAt(
      new Date(await page.evaluate(() => Date.now() + 150)),
    );
    await page.keyboard.press("Enter");
    await page.clock.runFor(100);
    const images = new Set();
    for (const [sector, stage] of route.entries()) {
      await playSector(page, stage, images);
      if (sector === route.length - 1) break;
      await advanceTo(page, "stageClear", 14000);
      await page.keyboard.up("d");
      await page.keyboard.up("f");
      await advanceTo(page, "playing", 3000);
    }
    if (images.size !== 5) throw Error("Duplicate or missing captures");
    if (errors.length) throw errors[0];
  } finally {
    await browser.close();
  }
}

/** Wait for the actual gate or next sector, bounded in game milliseconds. */
async function advanceTo(page, panel, limit) {
  for (let elapsed = 0; elapsed < limit; elapsed += 100) {
    if (await page.locator("#panel-" + panel).isVisible()) return;
    await page.clock.runFor(100);
  }
  throw Error("Route missed " + panel);
}

/** Replay simultaneous keys and capture frames relative to sector start. */
async function playSector(page, stage, images) {
  await page.keyboard.down("d");
  await page.keyboard.down("f");
  const events = [
    ...stage.scenes,
    ...stage.jumps.flatMap((ms) => [
      { ms, key: "down" },
      { ms: ms + 470, key: "up" },
    ]),
  ].sort((a, b) => a.ms - b.ms);
  let elapsed = 0;
  for (const event of events) {
    if (!Number.isInteger(event.ms) || event.ms < 0 || event.ms > 15000)
      throw Error("Invalid scene time");
    await page.clock.runFor(event.ms - elapsed);
    elapsed = event.ms;
    if (event.key) await page.keyboard[event.key]("Space");
    else {
      if (!(await page.locator("#panel-playing").isVisible()))
        throw Error("Inactive scene " + event.name);
      const image = await page.screenshot({
        path: join(folder, "0" + (images.size + 1) + ".png"),
      });
      images.add(image.toString("base64"));
    }
  }
}
const dir = mkdtempSync(join(tmpdir(), "listing-"));
try {
  execFileSync("unzip", ["-q", archive, "-d", dir]);
  const server = await preview({
    configFile: false,
    root: dir,
    build: { outDir: dir },
    preview: { host: "127.0.0.1", port: 4195 },
  });
  try {
    await capture(server.resolvedUrls.local[0]);
  } finally {
    await server.close();
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
const lines = [
  demo ? "CALIBRATION PREVIEW ONLY" : title,
  "Build " + name + " v" + version,
  "SHA-256 " + digest,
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
