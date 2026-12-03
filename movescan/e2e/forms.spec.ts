import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("movescan:consent", "denied"));
});
import path from "node:path";

test("DE result → waitlist with scan id", async ({ page }) => {
  await page.goto("/de/scan");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("button", { name: /Fotos verwenden/ }).click();
  await page.getByTestId("photo-input").setInputFiles([path.join(__dirname, "fixtures", "room-1.jpg")]);
  await page.getByRole("link", { name: /Umzugshelfer in deiner Nähe finden/ }).click({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/de\/waitlist\?scan=[0-9a-f-]{36}/);

  await page.getByRole("button", { name: "Auf die Warteliste" }).click();
  await expect(page.getByText("Bitte eine gültige E-Mail-Adresse eingeben.")).toBeVisible();
  await page.getByLabel("E-Mail", { exact: true }).fill("test@example.de");
  await page.getByLabel("Postleitzahl", { exact: true }).fill("10115");
  await page.getByLabel(/per E-Mail informiert/).check();
  await page.getByRole("button", { name: "Auf die Warteliste" }).click();
  await expect(page.getByRole("status")).toContainText("Du bist auf der Liste");
});

test("provider interest: driver needs a vehicle", async ({ page }) => {
  await page.goto("/de/providers");
  await page.getByLabel("Name", { exact: true }).fill("Max");
  await page.getByLabel("E-Mail", { exact: true }).fill("max@example.de");
  await page.getByLabel("Telefon").fill("+49 170 1234567");
  await page.getByLabel("Postleitzahl", { exact: true }).fill("50667");
  await page.getByLabel(/einverstanden/).check();
  await page.getByRole("button", { name: "Interesse anmelden" }).click();
  await expect(page.getByText("Bitte ein Fahrzeug wählen.")).toBeVisible();
  await page.getByLabel("Fahrzeug", { exact: true }).selectOption("van_3_5t");
  await page.getByRole("button", { name: "Interesse anmelden" }).click();
  await expect(page.getByRole("status")).toContainText("Danke!");
});
