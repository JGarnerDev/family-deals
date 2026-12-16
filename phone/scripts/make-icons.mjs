// Renders the app's icon, Android adaptive icon and splash image from
// assets/src/glyph.svg.tpl with Inkscape. Run: node scripts/make-icons.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const template = readFileSync(path.join(root, "assets/src/glyph.svg.tpl"), "utf8");
const tmp = mkdtempSync(path.join(tmpdir(), "icons-"));
// The theme's background and accent; app.json repeats the background.
const bg = "#121519";
const accent = "#7faee9";

const outputs = [
  { file: "icon.png", fg: accent, bg },
  { file: "adaptive-icon.png", fg: accent, bg: null },
  { file: "monochrome-icon.png", fg: "#ffffff", bg: null },
  { file: "splash-icon.png", fg: accent, bg: null },
];

for (const { file, fg, bg: fill } of outputs) {
  const svg = template
    .replaceAll("{FG}", fg)
    .replace("{BG}", fill ? `<rect width="1024" height="1024" fill="${fill}"/>` : "");
  const svgPath = path.join(tmp, `${file}.svg`);
  writeFileSync(svgPath, svg);
  execFileSync("inkscape", [
    svgPath,
    "-o",
    path.join(root, "assets", file),
    "-w",
    "1024",
    "-h",
    "1024",
  ]);
  console.log(`assets/${file}`);
}
