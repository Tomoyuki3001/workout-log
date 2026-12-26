import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Fills the service worker with the list of built files, so that the whole app
// opens without a signal. The hash changes when any file changes.
function offline(): Plugin {
  return {
    name: "offline",
    apply: "build",
    closeBundle() {
      const files = readdirSync("dist", { recursive: true, withFileTypes: true })
        .filter((file) => file.isFile() && file.name !== "sw.js")
        .map((file) => `${file.parentPath}/${file.name}`.replaceAll("\\", "/"))
        .sort();
      const hash = createHash("sha256");
      for (const file of files) hash.update(file).update(readFileSync(file));
      const paths = files.map((file) => file.replace(/^dist/, ""));
      const worker = readFileSync("src/sw.js", "utf8")
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace("__FILES__", JSON.stringify(paths));
      writeFileSync("dist/sw.js", worker);
    },
  };
}

export default defineConfig({ plugins: [react(), tailwindcss(), offline()] });
