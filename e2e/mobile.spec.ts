import { expect, test } from "@playwright/test";
import { openConfigurator, rendered, validQuote } from "./helpers";

test("22. complete mobile journey: sheet, resize, accessory, quote", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("link", { name: "Design your enclosure" }).click();
  await expect(page.getByTestId("viewport")).toHaveAttribute("data-phase", "ready");
  await expect(page.getByTestId("mobile-dock")).toBeVisible();
  const vp = page.viewportSize()!;
  await expect.poll(async () => (await page.locator("canvas").boundingBox())!.width).toBeGreaterThanOrEqual(vp.width - 2);
  const canvas = (await page.locator("canvas").boundingBox())!;
  expect(canvas.width).toBeGreaterThanOrEqual(vp.width - 2);
  expect(canvas.height).toBeGreaterThan(vp.height * 0.45);

  // page itself must not scroll while the 3D view is on screen
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);

  await page.getByTestId("sheet-toggle").click();
  await expect(page.getByTestId("mobile-sheet")).toBeVisible();
  await page.getByTestId("kind-caboodle").click();
  await expect.poll(async () => (await rendered(page)).netPanels).toBe(8);
  await page.getByTestId("tab-extras").click();
  await page.getByTestId("inc-spiral-post").click();
  await expect(page.getByTestId("qty-spiral-post")).toHaveText("1");
  await expect.poll(async () => (await rendered(page)).accessoryTypes).toContain("spiral");

  // touch-style drag on the canvas orbits the camera and does not scroll the page
  await page.getByTestId("sheet-toggle").click();
  const before = await page.evaluate(() => window.__CATMAX_CAMERA__!().position.join());
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__CATMAX_CAMERA__!().position.join())).not.toBe(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.getByTestId("dock-quote").click();
  const form = page.getByTestId("quote-form");
  await expect(form).toBeVisible();
  await form.getByLabel("First name").fill(validQuote.firstName);
  await form.getByLabel("Last name").fill(validQuote.lastName);
  await form.getByLabel("Email").fill(validQuote.email);
  await form.getByLabel("Phone").fill(validQuote.phone);
  await form.getByLabel("Suburb").fill(validQuote.suburb);
  await form.getByLabel("State").selectOption(validQuote.state);
  await form.getByLabel("Postcode").fill(validQuote.postcode);
  await form.getByRole("checkbox").check();
  await form.getByTestId("generate-summary").click();
  await expect(page.getByTestId("quote-preview")).toContainText("nothing has been sent");
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(noOverflow).toBe(true);
});

test("mobile: design survives navigating away and back", async ({ page }) => {
  await openConfigurator(page, "?kind=balcony");
  await page.getByTestId("sheet-toggle").click();
  await page.getByTestId("tab-extras").click();
  await page.getByTestId("inc-steps").click();
  await page.goto("/faq");
  await page.goto("/configurator");
  await expect(page.getByTestId("header-name")).toHaveText("Balcony enclosure");
  await page.getByTestId("sheet-toggle").click();
  await page.getByTestId("tab-extras").click();
  await expect(page.getByTestId("qty-steps")).toHaveText("1");
});

test("mobile controls are comfortably tappable", async ({ page }) => {
  await openConfigurator(page, "?kind=backyard");
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("button, a.btn")]
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ n: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), r: el.getBoundingClientRect() }))
      .filter((x) => x.r.width > 0 && (x.r.height < 34 || x.r.width < 34))
      .map((x) => `${x.n} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
  );
  expect(small).toEqual([]);
});
