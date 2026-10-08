// Next 16 static export on Windows writes prefetch segment files as nested folders
// (out/work/x/__next.work/$d$slug/__PAGE__.txt) because it builds the name from a
// backslash path. The client asks for the dotted name (__next.work.$d$slug.__PAGE__.txt).
// Flatten them. On Linux/macOS there is nothing to do and this exits quietly.
import { copyFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const out = resolve(dirname(fileURLToPath(import.meta.url)), "..", "out");
let fixed = 0;

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
}

function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const full = join(dir, e.name);
    if (e.name.startsWith("__next.")) {
      for (const f of files(full)) {
        const flat = e.name + "." + relative(full, f).split(sep).join(".");
        copyFileSync(f, join(dir, flat));
        fixed++;
      }
      rmSync(full, { recursive: true, force: true });
    } else walk(full);
  }
}

if (statSync(out, { throwIfNoEntry: false })?.isDirectory()) walk(out);
if (fixed) console.log(`fix-export: flattened ${fixed} prefetch segment file(s)`);
