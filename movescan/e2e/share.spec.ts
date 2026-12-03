import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("movescan:consent", "denied"));
});
import path from "node:path";

test("share page shows totals, has an OG image and leaks nothing private", async ({ page, request }) => {
  await page.goto("/de/scan");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("button", { name: /Fotos verwenden/ }).click();
  await page.getByTestId("photo-input").setInputFiles([path.join(__dirname, "fixtures", "room-1.jpg")]);
  await expect(page.getByTestId("volume")).toBeVisible({ timeout: 30_000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("movescan:scan")!));
  const device = (await page.context().cookies()).find((c) => c.name === "msd")!.value;

  const res = await page.goto(`/s/${saved.shareSlug}`);
  expect(res!.status()).toBe(200);
  await expect(page.getByTestId("volume")).toHaveText("11,6 m³");
  await expect(page.getByTestId("item-count")).toContainText("40 Teile");
  const html = await page.content();
  expect(html).not.toContain(device);
  expect(html).not.toContain(saved.editToken);
  expect(html).not.toContain("/api/demo/frames");
  expect(html).toContain('name="robots" content="noindex');

  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const img = await request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("unknown slug → 404", async ({ request }) => {
  expect((await request.get("/s/AAAAAAAAAA")).status()).toBe(404);
});
