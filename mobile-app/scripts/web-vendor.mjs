/** The browser build of the map loads its worker as a separate file. Phones do not use these. */
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) cpSync(`node_modules/maplibre-gl/dist/${f}`, `public/vendor/${f}`);
