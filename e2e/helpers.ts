import { expect, type Page } from "@playwright/test";

export interface Rendered {
  frameWidthMm: number;
  frameDepthMm: number;
  frameHeightMm: number;
  frameInstances: number;
  netPanels: number;
  accessoryMeshes: number;
  accessoryTypes: string[];
  modelWidthMm: number;
  accessoryCount: number;
}

export async function openConfigurator(page: Page, query = "") {
  await page.goto(`/configurator${query}`);
  await expect(page.getByTestId("configurator")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByTestId("viewport")).toHaveAttribute("data-phase", "ready");
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForFunction(() => !!window.__CATMAX_RENDERED__);
}

export async function rendered(page: Page): Promise<Rendered> {
  await page.waitForFunction(() => !!window.__CATMAX_RENDERED__);
  return page.evaluate(() => window.__CATMAX_RENDERED__ as unknown as Rendered);
}

/** Move a Radix slider with the keyboard: each press is one `step`. */
export async function nudgeSlider(page: Page, testId: string, key: "ArrowRight" | "ArrowLeft", times: number) {
  const thumb = page.getByTestId(testId).getByRole("slider");
  await thumb.focus();
  for (let i = 0; i < times; i++) await page.keyboard.press(key);
}

export const desktopControls = (page: Page) => page.getByTestId("controls-desktop");
export const summary = (page: Page) => page.getByTestId("summary-desktop");

export const validQuote = {
  firstName: "Sam", lastName: "Lee", email: "sam@example.com", phone: "0412 345 678",
  suburb: "Bowen Hills", state: "QLD", postcode: "4006",
};
