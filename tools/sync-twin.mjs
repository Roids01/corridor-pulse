// Copies the Chelsea Twin into game/twin/, so City Hall can open it and Corridor Pulse can link to it.
// The twin is built in the ai_ops repository; change it there, then run this and commit what it writes.
//   node tools/sync-twin.mjs [folder of the twin project]     (default: ai_ops cloned next to this repository)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = resolve(process.argv[2] || join(root, "..", "ai_ops", "projects", "1224-1qr-chelsea-twin-phase-1-map-and-d"));
const to = join(root, "game", "twin");
if (!existsSync(join(from, "src", "app", "cityplan.js"))) { console.error(`No Chelsea Twin with a City Hall link in ${from}`); process.exit(1); }
const git = (...a) => execFileSync("git", ["-C", from, ...a], { encoding: "utf8" }).trim();
if (git("status", "--porcelain", "--", ".")) { console.error("The twin has uncommitted changes. Commit them first, so the copy can say which version it is."); process.exit(1); }

rmSync(to, { recursive: true, force: true });
mkdirSync(join(to, "data"), { recursive: true });
cpSync(join(from, "index.html"), join(to, "index.html"));
for (const d of ["src", "config"]) cpSync(join(from, d), join(to, d), { recursive: true });
for (const f of readdirSync(join(from, "data"))) if (f.endsWith(".json")) cpSync(join(from, "data", f), join(to, "data", f));
const version = git("log", "-1", "--format=%h %cs", "--", ".").split(" ");
writeFileSync(join(to, "version.json"), JSON.stringify({ note: "Copied from ai_ops by tools/sync-twin.mjs. Don't edit these files here.", commit: "ai_ops@" + version[0], date: version[1] }, null, 1) + "\n");
const size = (p) => statSync(p).isDirectory() ? readdirSync(p).reduce((n, f) => n + size(join(p, f)), 0) : statSync(p).size;
console.log(`game/twin: ${JSON.parse(readFileSync(join(to, "version.json"))).commit}, ${(size(to) / 1e6).toFixed(1)} MB`);
