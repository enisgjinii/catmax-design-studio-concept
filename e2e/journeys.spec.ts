import { expect, test } from "@playwright/test";
import { desktopControls, nudgeSlider, openConfigurator, rendered, summary, validQuote } from "./helpers";

test.describe("site journeys", () => {
  test("1-3. home → catalog → backyard → configurator loads", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("outdoor space");
    // The hero is a pinned, scroll-driven 3D story; its call-to-action appears in the final beat.
    await page.evaluate(() => {
      const h = document.querySelector<HTMLElement>("[data-testid=hero]")!;
      window.scrollTo(0, h.offsetTop + h.offsetHeight - window.innerHeight - 20);
    });
    await expect(page.getByTestId("hero-explore")).toBeVisible();
    await page.getByTestId("hero-explore").click();
    await expect(page).toHaveURL(/\/enclosures$/);
    await expect(page.locator("[data-testid^=enclosure-card-]")).toHaveCount(4);
    await page.getByTestId("configure-backyard").click();
    await expect(page).toHaveURL(/\/configurator\?kind=backyard/);
    await expect(page.getByTestId("viewport")).toHaveAttribute("data-phase", "ready");
    expect((await rendered(page)).netPanels).toBe(4);
  });

  test("26. every major navigation link resolves to a real page", async ({ page }) => {
    for (const [label, h1] of [["Enclosures", /Choose the kind/], ["Accessories", /Everything your cat/], ["Gallery", /Concept renders/], ["About", /CATMAX makes the enclosures/], ["FAQ", /Straight answers/], ["Contact", /Talk to CATMAX/]] as const) {
      await page.goto("/");
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(h1);
    }
    for (const slug of ["backyard", "patio", "balcony", "caboodle"]) {
      const res = await page.goto(`/enclosures/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByTestId("product-configure")).toBeVisible();
    }
    const nf = await page.goto("/enclosures/nope");
    expect(nf?.status()).toBe(404);
  });

  test("demo route is complete and opens the configurator", async ({ page }) => {
    await page.goto("/demo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("interactive 3D");
    await expect(page.getByText("Needs CATMAX input or approval")).toBeVisible();
    await expect(page.getByText("Independent concept prepared by ANEN Builds")).toBeVisible();
    await page.getByTestId("demo-balcony-lounge").click();
    await expect(page.getByTestId("header-name")).toHaveText("Balcony lounge");
  });

  test("contact form validates and never claims to have sent anything", async ({ page }) => {
    await page.goto("/contact");
    await page.getByTestId("contact-submit").click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByText("Enter your name")).toBeVisible();
    await page.getByRole("textbox", { name: "Name" }).fill("Sam Lee");
    await page.getByLabel("Email").fill("sam@example.com");
    await page.getByLabel("State").selectOption("QLD");
    await page.getByLabel("Postcode").fill("3000");
    await page.getByLabel("Topic").selectOption("quote");
    await page.getByRole("textbox", { name: "Message" }).fill("I would like a quote for my backyard.");
    await page.getByRole("checkbox").check();
    await page.getByTestId("contact-submit").click();
    await expect(page.getByText("doesn’t look like it’s in QLD")).toBeVisible();
    await page.getByLabel("Postcode").fill("4006");
    await page.getByTestId("contact-submit").click();
    await expect(page.getByTestId("contact-preview")).toContainText("has not been sent");
    await expect(page.getByTestId("contact-preview")).not.toContainText(/message sent|thank you/i);
  });
});

test.describe("configurator: geometry, accessories, camera", () => {
  test("4-5. width and height drive real geometry, labels and measurements", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    const before = await rendered(page);
    const w0 = Number((await page.getByTestId("spec-width").innerText()).replace(/[^\d.]/g, ""));
    await nudgeSlider(page, "slider-width", "ArrowRight", 10);
    await expect(page.getByTestId("spec-width")).toHaveText(`${(w0 + 1).toFixed(2)} m`);
    await expect.poll(async () => (await rendered(page)).frameWidthMm).toBe(before.frameWidthMm + 1000);
    const after = await rendered(page);
    expect(after.frameInstances).toBeGreaterThanOrEqual(before.frameInstances);
    await expect(page.getByTestId("dim-dim-width")).toHaveText(`${(w0 + 1).toFixed(2)} m`);
    // height
    await nudgeSlider(page, "slider-height", "ArrowRight", 3);
    await expect(page.getByTestId("spec-height")).toHaveText("2.70 m");
    await expect(page.getByTestId("dim-dim-height")).toHaveText("2.70 m outer");
    // the tallest point of a backyard frame is the gutter line, so raise that and watch the real geometry grow
    await nudgeSlider(page, "slider-gutter", "ArrowRight", 5);
    await expect(page.getByTestId("dim-dim-gutter")).toHaveText("3.50 m gutter");
    await expect.poll(async () => (await rendered(page)).frameHeightMm).toBe(before.frameHeightMm + 500);
    // depth
    await nudgeSlider(page, "slider-depth", "ArrowRight", 5);
    await expect.poll(async () => (await rendered(page)).frameDepthMm).toBe(before.frameDepthMm + 500);
  });

  test("6-7. add a catwalk (appears in 3D and summary), then remove it", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    expect((await rendered(page)).accessoryMeshes).toBe(0);
    await page.getByTestId("inc-enclosure-catwalk").click();
    await expect(page.getByTestId("qty-enclosure-catwalk")).toHaveText("1");
    await expect.poll(async () => (await rendered(page)).accessoryTypes).toEqual(["catwalk"]);
    await expect(summary(page).getByTestId("summary-accessories")).toContainText("Catmax Enclosure Catwalk");
    await page.getByTestId("inc-enclosure-catwalk").click();
    await expect.poll(async () => (await rendered(page)).accessoryTypes).toEqual(["catwalk", "catwalk"]);
    await page.getByTestId("dec-enclosure-catwalk").click();
    await page.getByTestId("dec-enclosure-catwalk").click();
    await expect.poll(async () => (await rendered(page)).accessoryMeshes).toBe(0);
    await expect(summary(page).getByText("None yet")).toBeVisible();
  });

  test("accessories stay anchored when the enclosure is resized", async ({ page }) => {
    await openConfigurator(page, "?preset=backyard-family-run");
    const n = (await rendered(page)).accessoryMeshes;
    expect(n).toBe(4);
    await nudgeSlider(page, "slider-width", "ArrowLeft", 25);
    await expect(page.getByTestId("validation")).toBeVisible();
    // Either everything is still placed, or the problem is reported: never silent.
    const rows = await page.getByTestId("summary-accessories").locator("li").allInnerTexts();
    const unplaced = rows.filter((r) => /No valid position/.test(r)).length;
    const errors = await page.getByTestId("issue-error").count();
    if (unplaced > 0) expect(errors).toBeGreaterThanOrEqual(unplaced);
    expect((await rendered(page)).accessoryMeshes).toBe(4 - unplaced);
  });

  test("moving an accessory via the position picker updates 3D and summary", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    await page.getByTestId("inc-spiral-post").click();
    const instance = page.locator("[data-testid^=instance-spiral-post]");
    await expect(instance).toContainText("Floor");
    const select = instance.getByLabel("Move to");
    await expect(select).toBeVisible();
    const options = await select.locator("option:not([disabled])").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    const current = await select.inputValue();
    const target = options.find((v) => v !== current)!;
    await select.selectOption(target);
    await expect(instance).not.toContainText("No valid position");
    await expect(page.getByTestId("announcer")).toContainText("moved to");
  });

  test("8-9. camera views move the camera; reset restores the default", async ({ page }) => {
    await openConfigurator(page, "?preset=backyard-family-run");
    await page.waitForTimeout(1200);
    const cam = () => page.evaluate(() => window.__CATMAX_CAMERA__!());
    const persp = await cam();
    for (const view of ["top", "side", "front"] as const) {
      await page.getByTestId(`view-${view}`).click();
      await expect(page.getByTestId(`view-${view}`)).toHaveAttribute("aria-pressed", "true");
      await page.waitForTimeout(1100);
      const c = await cam();
      if (view === "top") expect(c.position[1]).toBeGreaterThan(Math.abs(c.position[0]) * 5);
      if (view === "side") expect(Math.abs(c.position[0])).toBeGreaterThan(Math.abs(c.position[2]) * 5);
      if (view === "front") expect(c.position[2]).toBeGreaterThan(Math.abs(c.position[0]) * 5);
    }
    await page.getByTestId("view-reset").click();
    await page.waitForTimeout(1100);
    const back = await cam();
    expect(Math.abs(back.position[1] - persp.position[1])).toBeLessThan(0.6);
    // Camera never goes below the ground.
    expect(back.position[1]).toBeGreaterThan(0);
  });

  test("dragging with the mouse orbits but cannot drop under the ground", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    await page.waitForTimeout(1200);
    const box = (await page.locator("canvas").boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 400, { steps: 12 }); // drag far upward = try to look from below
    await page.mouse.up();
    await page.waitForTimeout(400);
    const c = await page.evaluate(() => window.__CATMAX_CAMERA__!());
    expect(c.position[1]).toBeGreaterThan(0);
    await page.mouse.wheel(0, -4000);
    await page.waitForTimeout(400);
    const z = await page.evaluate(() => window.__CATMAX_CAMERA__!());
    expect(z.distance).toBeGreaterThanOrEqual(1.7);
  });

  test("auto-rotate toggles and dimensions can be hidden", async ({ page }) => {
    await openConfigurator(page, "?kind=patio");
    await page.getByTestId("toggle-rotate").click();
    await expect(page.getByTestId("toggle-rotate")).toHaveAttribute("aria-pressed", "true");
    const a = await page.evaluate(() => window.__CATMAX_CAMERA__!().position.join());
    await page.waitForTimeout(900);
    const b = await page.evaluate(() => window.__CATMAX_CAMERA__!().position.join());
    expect(a).not.toBe(b);
    await page.getByTestId("toggle-rotate").click();
    await page.getByTestId("toggle-dims").click();
    await expect(page.getByTestId("dim-dim-width")).toHaveCount(0);
  });

  test("10. reset restores defaults and undo/redo work", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    const w = await page.getByTestId("spec-width").innerText();
    await nudgeSlider(page, "slider-width", "ArrowRight", 1); // one step = one undo entry, independent of render speed
    await expect(page.getByTestId("spec-width")).not.toHaveText(w);
    await page.getByTestId("undo").click();
    await expect(page.getByTestId("spec-width")).toHaveText(w);
    await page.getByTestId("redo").click();
    await expect(page.getByTestId("spec-width")).not.toHaveText(w);
    await page.getByTestId("reset").click();
    await expect(page.getByTestId("spec-width")).toHaveText(w);
  });

  test("13-17. balcony constraints, Caboodle variants and accessory compatibility", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    await page.getByTestId("kind-balcony").click();
    await expect(page.getByTestId("slider-width-value")).toHaveText("3.60 m");
    await expect.poll(async () => (await rendered(page)).netPanels).toBe(3); // no net roof on a balcony
    // Balcony slider cannot exceed its demo maximum.
    await nudgeSlider(page, "slider-width", "ArrowRight", 60);
    await expect(page.getByTestId("slider-width-value")).toHaveText("6.00 m");
    await expect(page.getByTestId("acc-tunnel")).toHaveCount(0);
    await expect(page.getByTestId("acc-shade-cover")).toHaveCount(0);
    await expect(page.getByText("owners-corporation")).toBeVisible();

    await page.getByTestId("kind-caboodle").click();
    await expect(page.getByTestId("caboodle-dims")).toContainText("4.00 m");
    await expect(page.getByTestId("acc-tunnel")).toBeVisible();
    await expect(page.getByTestId("acc-enclosure-catwalk")).toHaveCount(0);
    await expect(page.getByTestId("quote-headline")).toContainText("$1,540");
    for (const [v, len, price] of [["mini", "2.00", "$1,040"], ["micro", "1.30", "$540"], ["super", "4.00", "$2,170"], ["maxi", "4.00", "$1,540"]] as const) {
      await page.getByTestId(`variant-${v}`).click();
      await expect(page.getByTestId("caboodle-dims")).toContainText(len);
      await expect(page.getByTestId("quote-headline")).toContainText(price);
    }
    // micro has no catwalk kit
    await page.getByTestId("variant-micro").click();
    await expect(page.getByTestId("inc-caboodle-catwalk")).toBeDisabled();
    await page.getByTestId("variant-mini").click();
    await page.getByTestId("inc-caboodle-catwalk").click();
    await expect(page.getByTestId("inc-caboodle-catwalk")).toBeDisabled(); // kit of 1 reached
  });

  test("each environment renders visibly different structure", async ({ page }) => {
    const sigs: string[] = [];
    for (const kind of ["backyard", "patio", "balcony", "caboodle"]) {
      await openConfigurator(page, `?kind=${kind}`);
      const r = await rendered(page);
      sigs.push(`${r.netPanels}|${r.frameInstances}`);
    }
    expect(new Set(sigs).size).toBeGreaterThanOrEqual(3);
  });

  test("23. a deliberately invalid design is flagged and blocks the quote", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    // shallow depth + tall gutter + low outer edge => impossible roof
    await nudgeSlider(page, "slider-depth", "ArrowLeft", 25);
    await nudgeSlider(page, "slider-gutter", "ArrowRight", 20);
    await nudgeSlider(page, "slider-height", "ArrowLeft", 10);
    await expect(summary(page).getByTestId("issue-error").first()).toContainText(/roof would drop/i);
    await expect(summary(page).getByTestId("request-quote")).toBeDisabled();
    await expect(page.getByTestId("status-pill")).toContainText(/problem/);
  });
});

test.describe("save, share, restore", () => {
  test("10-12. save and reopen; copy link and restore from it", async ({ page, context }) => {
    await openConfigurator(page, "?kind=patio");
    await nudgeSlider(page, "slider-width", "ArrowRight", 8);
    const saved = await page.getByTestId("spec-width").innerText();
    await desktopControls(page).getByRole("button", { name: /Save & share/ }).click();
    await page.getByTestId("design-name").fill("Test patio");
    await page.getByTestId("save-design").click();
    await expect(page.getByTestId("saved-item")).toContainText("Test patio");
    await nudgeSlider(page, "slider-width", "ArrowLeft", 10);
    await expect(page.getByTestId("spec-width")).not.toHaveText(saved);
    await page.getByTestId("open-saved").first().click();
    await expect(page.getByTestId("spec-width")).toHaveText(saved);

    await page.getByTestId("copy-link").click();
    const url = await page.getByTestId("share-url").inputValue();
    expect(url).toContain("/configurator?d=");
    expect(url).not.toMatch(/email|phone|postcode/i);
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => url);
    expect(clip).toBe(url);

    const fresh = await context.newPage();
    await fresh.goto(url);
    await expect(fresh.getByTestId("viewport")).toHaveAttribute("data-phase", "ready");
    await expect(fresh.getByTestId("spec-width")).toHaveText(saved);
    await expect(fresh.getByTestId("header-name")).toHaveText("Test patio");
  });

  test("25 + 12. corrupted share links and corrupted storage fail gracefully", async ({ page }) => {
    await openConfigurator(page, "?d=this-is-not-a-design");
    await expect(page.getByTestId("notices")).toContainText(/damaged|couldn.t be read/i);
    await expect(page.getByTestId("spec-width")).toBeVisible();

    await page.addInitScript(() => {
      localStorage.setItem("catmax-concept:draft:v1", "{not json");
      localStorage.setItem("catmax-concept:saved:v1", JSON.stringify([{ id: "x", config: { nonsense: true } }, 42]));
    });
    await openConfigurator(page);
    await expect(page.getByTestId("notices")).toContainText(/damaged|could not be read/i);
    await expect(page.getByTestId("saved-list")).toHaveCount(0);
  });

  test("a share link with out-of-range values is repaired and explained", async ({ page }) => {
    const cfg = { v: 1, name: "Huge", kind: "backyard", widthMm: 60000, depthMm: 3600, heightMm: 2400, wallHeightMm: 3000, variant: "maxi", site: { positionMm: 0, distanceMm: 0, rotationDeg: 0 }, finish: { frame: "galvanised", net: "black" }, access: { kind: "zip", surface: "front", positionMm: 2700, catFlap: false }, accessories: [] };
    const token = Buffer.from(JSON.stringify({ app: "catmax-concept", version: 1, config: cfg })).toString("base64url");
    await openConfigurator(page, `?d=${token}`);
    await expect(page.getByTestId("spec-width")).toHaveText("10.00 m");
    await expect(summary(page).getByTestId("adjust-notes")).toContainText("Width adjusted");
  });
});

test.describe("quote request", () => {
  test("18-21. summary, validation, preview, JSON and PDF with correct dimensions", async ({ page }) => {
    await openConfigurator(page, "?preset=caboodle-maxi-garden");
    // $1,540 Maxi-Caboodle + $176 Mini spiral post (published); catwalk kit and tunnel need quotes
    await expect(summary(page).getByTestId("quote-headline")).toContainText("$1,716 + quote items");
    await expect(summary(page).getByTestId("pricing-box")).toContainText("Quote required");
    await summary(page).getByTestId("request-quote").click();
    const form = page.getByTestId("quote-form");
    await expect(form).toBeVisible();
    await form.getByTestId("generate-summary").click();
    await expect(form.getByRole("alert").filter({ hasText: /Please fix \d+ field/ })).toBeVisible();
    await expect(form.getByText("Enter your first name")).toBeVisible();
    await expect(form.getByText("Please tick this box to continue")).toBeVisible();
    // fill
    await form.getByLabel("First name").fill(validQuote.firstName);
    await form.getByLabel("Last name").fill(validQuote.lastName);
    await form.getByLabel("Email").fill("sam@invalid");
    await form.getByLabel("Phone").fill(validQuote.phone);
    await form.getByLabel("Suburb").fill(validQuote.suburb);
    await form.getByLabel("State").selectOption("NSW");
    await form.getByLabel("Postcode").fill(validQuote.postcode);
    await form.getByRole("checkbox").check();
    await form.getByTestId("generate-summary").click();
    await expect(form.getByText(/valid email/)).toBeVisible();
    await expect(form.getByText(/doesn.t look like it.s in NSW/)).toBeVisible();
    await form.getByLabel("Email").fill(validQuote.email);
    await form.getByLabel("State").selectOption(validQuote.state);
    await form.getByTestId("generate-summary").click();
    const preview = page.getByTestId("quote-preview");
    await expect(preview).toBeVisible();
    await expect(preview).toContainText("nothing has been sent");
    await expect(preview).not.toContainText(/request sent|thank you|we.ll be in touch/i);
    await expect(preview).toContainText("4.00 m wide × 1.80 m deep × 1.50 m high");
    // PDF
    const [dl] = await Promise.all([page.waitForEvent("download"), preview.getByTestId("download-pdf").click()]);
    expect(dl.suggestedFilename()).toMatch(/^catmax-concept-CMX-[0-9A-F]{8}\.pdf$/);
    const path = await dl.path();
    const fs = await import("node:fs");
    const buf = fs.readFileSync(path);
    expect(buf.subarray(0, 4).toString()).toBe("%PDF");
    const raw = buf.toString("latin1");
    expect(raw).toContain("4.00 m");
    expect(raw).toContain("1.80 m");
    expect(raw).toContain("NOT AN OFFICIAL CATMAX QUOTATION");
    expect(raw).toContain("Sam Lee");
    expect(raw).toMatch(/\/Subtype \/Image/); // 3D screenshot embedded
    expect(buf.length).toBeGreaterThan(20_000);
  });

  test("reference photos are validated and stay local", async ({ page }) => {
    await openConfigurator(page, "?kind=patio");
    await summary(page).getByTestId("request-quote").click();
    const input = page.getByTestId("photo-input");
    await input.setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
    await expect(page.getByText(/isn.t a JPEG/)).toBeVisible();
    await input.setInputFiles({ name: "big.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(6 * 1024 * 1024) });
    await expect(page.getByText(/larger than 5 MB/)).toBeVisible();
    const requests: string[] = [];
    page.on("request", (r) => r.method() !== "GET" && requests.push(r.url()));
    await input.setInputFiles({ name: "yard.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgo=", "base64") });
    await expect(page.getByAltText(/Reference photo 1/)).toBeVisible();
    expect(requests).toEqual([]);
  });

  test("standalone /quote page uses the current design", async ({ page }) => {
    await openConfigurator(page, "?preset=balcony-lounge");
    await page.goto("/quote");
    await expect(page.getByText("Balcony lounge").first()).toBeVisible();
    await expect(page.getByTestId("quote-form")).toBeVisible();
  });
});

test.describe("resilience", () => {
  test("24. with WebGL unavailable the summary, plan view and quote still work", async ({ page }) => {
    await page.goto("/configurator?kind=balcony&webgl=off");
    await expect(page.getByTestId("configurator")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByTestId("webgl-fallback")).toBeVisible();
    await expect(page.getByRole("img", { name: /Plan view/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Retry 3D/ })).toBeVisible();
    await nudgeSlider(page, "slider-width", "ArrowRight", 3);
    await expect(page.getByRole("img", { name: /Plan view: 3.90 m/ })).toBeVisible();
    await summary(page).getByTestId("request-quote").click();
    await expect(page.getByTestId("quote-form")).toBeVisible();
  });

  test("24b. WebGL context loss shows the fallback with a retry path", async ({ page }) => {
    await openConfigurator(page, "?kind=patio");
    await page.evaluate(() => {
      const c = document.querySelector("canvas")!;
      const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext;
      gl.getExtension("WEBGL_lose_context")!.loseContext();
    });
    await expect(page.getByTestId("webgl-fallback")).toBeVisible();
    await expect(page.getByText(/graphics context was lost/)).toBeVisible();
    await page.getByRole("button", { name: /Retry 3D/ }).click();
    await expect(page.getByTestId("viewport")).toHaveAttribute("data-phase", "ready");
    await expect(page.getByTestId("webgl-fallback")).toHaveCount(0);
  });
});

test.describe("accessibility basics", () => {
  test("29. keyboard: sliders, accessory buttons, dialog focus and Escape", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    const before = await page.getByTestId("spec-width").innerText();
    await page.getByTestId("slider-width").getByRole("slider").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("spec-width")).not.toHaveText(before);
    const inc = page.getByTestId("inc-enclosure-catwalk");
    await inc.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("qty-enclosure-catwalk")).toHaveText("1");
    await expect(page.getByTestId("announcer")).toContainText("added");
    // focus ring is visible
    const outline = await inc.evaluate((e) => getComputedStyle(e).outlineStyle);
    expect(["auto", "solid"]).toContain(outline);
    // dialog
    await page.getByTestId("header-quote").click();
    const dialog = page.getByRole("dialog", { name: "Request a quote" });
    await expect(dialog).toBeVisible();
    const focusInside = await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
    expect(focusInside).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("controls have accessible names and the page has one h1 per site page", async ({ page }) => {
    await openConfigurator(page, "?kind=backyard");
    const unnamed = await page.evaluate(() =>
      [...document.querySelectorAll("button, [role=slider], input, select")].filter((el) => {
        const e = el as HTMLElement;
        if (e.offsetParent === null && getComputedStyle(e).position !== "fixed") return false;
        const name = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || (e as HTMLInputElement).labels?.[0]?.textContent || e.textContent?.trim() || e.getAttribute("title");
        return !name;
      }).map((e) => e.outerHTML.slice(0, 120)),
    );
    expect(unnamed).toEqual([]);
    for (const p of ["/", "/enclosures", "/accessories", "/gallery", "/about", "/faq", "/contact", "/demo", "/enclosures/caboodle"]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    }
  });
});

test.describe("responsive layout", () => {
  const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
  for (const w of widths) {
    test(`28. no horizontal overflow at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: w < 768 ? 800 : 900 });
      for (const p of ["/", "/enclosures", "/enclosures/caboodle", "/accessories", "/gallery", "/faq", "/contact", "/demo", "/about"]) {
        await page.goto(p);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${p} @${w}`).toBeLessThanOrEqual(0);
      }
      await openConfigurator(page, "?preset=backyard-family-run");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `configurator @${w}`).toBeLessThanOrEqual(0);
      // the quote action is reachable at every width
      const quote = w >= 1024 ? page.getByTestId("header-quote") : page.getByTestId("dock-quote");
      await expect(quote).toBeVisible();
      const b = (await quote.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(w + 1);
      expect(b.height).toBeGreaterThanOrEqual(34);
      await page.screenshot({ path: `test-results/shots/configurator-${w}.png` });
    });
  }
});
