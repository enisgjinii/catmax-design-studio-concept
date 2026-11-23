// Measures page weight and time-to-3D. Headless Chromium uses SOFTWARE WebGL (SwiftShader), so frame
// timings are pessimistic and not representative of real GPUs; byte counts are real.
import { chromium } from "@playwright/test";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [label, path, ready] of [["home", "/", null], ["configurator", "/configurator?preset=backyard-family-run", "canvas"]]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  let js = 0, total = 0;
  p.on("response", async (r) => { try { const len = (await r.body()).length; total += len; if ((r.headers()["content-type"] || "").includes("javascript")) js += len; } catch {} });
  const t0 = Date.now();
  await p.goto("http://localhost:3101" + path, { waitUntil: "load" });
  if (ready) await p.waitForFunction(() => !!window.__CATMAX_RENDERED__);
  const t = Date.now() - t0;
  await p.waitForTimeout(500);
  let frames = null;
  if (ready) {
    frames = await p.evaluate(async () => {
      const thumb = document.querySelector('[data-testid=slider-width] [role=slider]'); thumb.focus();
      
      const times = [];
      for (let i = 0; i < 20; i++) { const s = performance.now(); thumb.dispatchEvent(new KeyboardEvent("keydown", { key: i % 2 ? "ArrowLeft" : "ArrowRight", bubbles: true })); times.push(performance.now() - s); await new Promise((r) => requestAnimationFrame(r)); }
      times.sort((a, b) => a - b);
      return { handlerMsMedian: +times[10].toFixed(1), handlerMsMax: +times[19].toFixed(1) };
    });
  }
  console.log(label, { loadToReadyMs: t, jsKB: Math.round(js / 1024), totalKB: Math.round(total / 1024), frames });
  await p.close();
}
await b.close();
