// Runs after `next build`: the standalone output leaves out static files, migrations and one
// package's data files. Afterwards .next/standalone is complete and can be started as it is.
import { cpSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, process.env.NEXT_DIST_DIR || ".next");
const standalone = resolve(dist, "standalone");
const copy = (from, to) => cpSync(from, resolve(standalone, to), { recursive: true, dereference: true });

copy(resolve(root, "public"), "public");
copy(resolve(dist, "static"), `${process.env.NEXT_DIST_DIR || ".next"}/static`);
copy(resolve(root, "drizzle"), "drizzle");
// Next.js misses files that playwright-core loads at runtime (browsers.json); server PDF fails without them.
copy(realpathSync(resolve(root, "node_modules/playwright-core")), "node_modules/playwright-core");
await build({
  entryPoints: [resolve(root, "scripts/migrate.mjs")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: resolve(standalone, "migrate.mjs"),
  logLevel: "warning",
});
console.log("Standalone output is ready.");
