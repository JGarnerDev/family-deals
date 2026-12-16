// Expo's cloud build gets only this repo, but the app links jeff-ui-native
// from ../../jeff-ui-project/native. `save` copies the library into vendor/
// before a build (vendor/ is git-ignored, but .easignore uploads it);
// `restore` runs on the build server (npm's eas-build-pre-install) and puts
// it back where the link and Metro expect it.
import { cpSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const linked = path.resolve(root, "../../jeff-ui-project/native");
const snapshot = path.join(root, "vendor/jeff-ui-native");
const isLibraryFile = (src) => !src.includes("node_modules") && !/\.spec\.tsx?$/.test(src);

function save() {
  rmSync(snapshot, { recursive: true, force: true });
  for (const part of ["package.json", "src"]) {
    cpSync(path.join(linked, part), path.join(snapshot, part), {
      recursive: true,
      filter: isLibraryFile,
    });
  }
  console.log(`saved jeff-ui-native to ${path.relative(root, snapshot)}`);
}

function restore() {
  if (existsSync(path.join(linked, "package.json"))) {
    console.log("jeff-ui-native already in place");
    return;
  }
  if (!existsSync(snapshot))
    throw new Error("no vendor/jeff-ui-native: run `npm run apk`, not eas build");
  cpSync(snapshot, linked, { recursive: true });
  console.log(`restored jeff-ui-native to ${linked}`);
}

const mode = process.argv[2];
if (mode === "save") save();
else if (mode === "restore") restore();
else throw new Error("usage: node scripts/jeff-ui-snapshot.mjs save|restore");
