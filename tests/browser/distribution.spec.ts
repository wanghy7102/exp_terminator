import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { preview } from "vite";
const { name, version } = JSON.parse(readFileSync("package.json", "utf8"));
const file = name + "-v" + version + ".zip";
const zip = join("distribution", file);
for (const base of ["/", "/games/exp-terminator/"]) {
  test("extracted release loads at " + base, async ({ page }) => {
    const hash = createHash("sha256").update(readFileSync(zip)).digest("hex");
    expect(readFileSync(zip + ".sha256", "utf8").trim()).toBe(
      hash + "  " + file,
    );
    const dir = mkdtempSync(join(tmpdir(), "game-release-"));
    try {
      execFileSync("unzip", ["-q", zip, "-d", dir]);
      const html = readFileSync(join(dir, "index.html"), "utf8");
      expect(html).not.toMatch(/(?:src|href)=["']\//);
      const server = await preview({
        configFile: false,
        base,
        root: dir,
        build: { outDir: dir },
        appType: "mpa",
        preview: { host: "127.0.0.1", port: 4190 },
      });
      try {
        const failures: string[] = [];
        page.on("pageerror", (error) => failures.push(error.message));
        page.on("response", (response) => {
          if (response.status() >= 400) failures.push(response.url());
        });
        const url = server.resolvedUrls?.local[0];
        if (!url) throw Error("Missing preview URL");
        expect(new URL(url).pathname).toBe(base);
        await page.goto(url);
        await expect(page.locator("main canvas")).toBeInViewport({ ratio: 1 });
        // Exercise the packaged build without the development probe.
        await page.locator("#btn-start").click();
        await expect(page.locator("#panel-playing")).toBeVisible();
        await page.keyboard.press("Escape");
        await page.locator("#btn-restart").click();
        await expect(page.locator("#panel-playing")).toBeVisible();
        await expect(page.locator("canvas")).not.toHaveAttribute(
          "data-screen",
          /.+/,
        );
        await page.setViewportSize({ width: 390, height: 844 });
        await page.reload();
        await expect(page.locator("main canvas")).toBeInViewport({ ratio: 1 });
        expect(failures).toEqual([]);
      } finally {
        await server.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
