import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("movescan:consent", "denied"));
});
import path from "node:path";

const fx = (f: string) => path.join(__dirname, "fixtures", f);

test.beforeEach(async ({ context }) => {
  await context.clearCookies();
});

async function toCapture(page: import("@playwright/test").Page) {
  await page.goto("/de/scan");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Weiter" }).click();
}

test("photo scan → result → edit qty changes totals", async ({ page }) => {
  await toCapture(page);
  await page.getByRole("button", { name: /Fotos verwenden/ }).click();
  await page.getByTestId("photo-input").setInputFiles([fx("room-1.jpg"), fx("room-2.jpg"), fx("room-3.jpg")]);

  await expect(page.getByTestId("volume")).toHaveText("11,6 m³", { timeout: 30_000 });
  await expect(page.getByTestId("price")).toContainText("430–700 €");
  await expect(page.getByText("Von KI erstellt — bitte prüfen")).toBeVisible();

  await page.getByRole("button", { name: "Liste bearbeiten" }).click();
  const live = page.getByTestId("live-totals");
  await expect(live).toContainText("11,6 m³");
  await page.getByRole("button", { name: "+1" }).first().click(); // sofa 1 → 2 (+1,6 m³)
  await expect(live).toContainText("13,2 m³");
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(page.getByTestId("volume")).toHaveText("13,2 m³");

  // resume after reload
  await page.reload();
  await expect(page.getByTestId("volume")).toHaveText("13,2 m³");
});

test("Review Focus 1: corrupt video → readable error and photo switch", async ({ page }) => {
  await toCapture(page);
  await page.getByTestId("video-input").setInputFiles(fx("corrupt.mov"));
  await expect(page.getByText("Video konnte nicht gelesen werden.")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Mit Fotos weitermachen" }).click();
  await expect(page.getByTestId("photo-input")).toBeAttached();
});

test("non-DE country swaps the CTA and hides the price guide", async ({ page }) => {
  await toCapture(page);
  await page.getByRole("button", { name: /Fotos verwenden/ }).click();
  await page.getByTestId("photo-input").setInputFiles([fx("room-1.jpg")]);
  await expect(page.getByTestId("volume")).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("Land").selectOption("AT");
  await expect(page.getByTestId("price")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Benachrichtige mich/ })).toBeVisible();
});
