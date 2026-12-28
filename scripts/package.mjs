import process from "node:process";
import console from "node:console";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  cpSync,
  readdirSync,
  utimesSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
  mkdtempSync,
  statSync,
  lstatSync,
} from "node:fs";
import { resolve, join } from "node:path";
const { name, version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^[a-z][a-z0-9-]*$/.test(name) || !/^\d+\.\d+\.\d+$/.test(version))
  throw Error("Expected game slug and numeric release version");
if (!statSync("dist/index.html").isFile()) throw Error("Build the game first");
mkdirSync("distribution", { recursive: true });
const file = name + "-v" + version + ".zip";
const dir = mkdtempSync(resolve("distribution/.pack-"));
try {
  const archive = join(dir, file);
  // Normalize only the staged copy so rebuilding identical files keeps the digest.
  const site = join(dir, "site");
  cpSync("dist", site, {
    recursive: true,
    filter: (source) => {
      if (lstatSync(source).isSymbolicLink())
        throw Error("Linked asset: " + source);
      return true;
    },
  });
  const files = readdirSync(site, { recursive: true, encoding: "utf8" })
    .filter(
      (path) =>
        !path.endsWith(".DS_Store") && statSync(join(site, path)).isFile(),
    )
    .sort();
  const epoch = new Date("2000-01-01T00:00:00Z");
  for (const path of files) {
    chmodSync(join(site, path), 0o644);
    utimesSync(join(site, path), epoch, epoch);
  }
  execFileSync("zip", ["-Xq", archive, ...files], {
    cwd: site,
    env: { ...process.env, TZ: "UTC" },
  });
  const hash = createHash("sha256").update(readFileSync(archive)).digest("hex");
  renameSync(archive, resolve("distribution", file));
  writeFileSync(
    resolve("distribution", file + ".sha256"),
    hash + "  " + file + "\n",
  );
  console.log(file, hash);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
