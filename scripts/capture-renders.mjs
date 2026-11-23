// Generates independent demo renders from the live 3D scenes (no third-party imagery).
// Usage: BASE_URL=http://localhost:3100 node scripts/capture-renders.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = fileURLToPath(new URL("../public/renders/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const shots = [
  { file: "backyard.jpg", q: "preset=backyard-family-run" },
  { file: "patio.jpg", q: "preset=patio-alfresco" },
  { file: "balcony.jpg", q: "preset=balcony-lounge" },
  { file: "caboodle.jpg", q: "preset=caboodle-maxi-garden" },
  { file: "gallery-backyard-top.jpg", q: "preset=backyard-family-run&view=top" },
  { file: "gallery-caboodle-front.jpg", q: "preset=caboodle-maxi-garden&view=front" },
  { file: "gallery-patio-side.jpg", q: "preset=patio-alfresco&view=side" },
  { file: "gallery-balcony-front.jpg", q: "preset=balcony-lounge&view=front" },
];

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, colorScheme: "light" });
for (const s of shots) {
  await page.goto(`${BASE}/configurator?capture=1&fx=on&${s.q}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__CATMAX_RENDERED__ && document.querySelector("canvas"), null, { timeout: 60000 });
  await page.waitForLoadState("networkidle"); await page.waitForTimeout(14000); // real textures, HDRI and models stream in, then camera and shadows settle
  await page.screenshot({ path: `${OUT}${s.file}`, type: "jpeg", quality: 86 });
  console.log("captured", s.file);
}
await browser.close();
