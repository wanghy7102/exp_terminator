import console from "node:console";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
  mkdtempSync,
  statSync,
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
  execFileSync("zip", ["-qr", archive, ".", "-x", "*.DS_Store"], {
    cwd: "dist",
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
