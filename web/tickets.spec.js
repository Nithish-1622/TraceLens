import { test, expect } from "@playwright/test";
test.use({
  httpCredentials: {
    username: "operator",
    password: process.env.LENS_PASSWORD,
  },
  launchOptions: {
    executablePath: process.env.CHROME_PATH,
    args: ["--enable-unsafe-swiftshader"],
  },
});
test("book, deliver, release, cache and throttle", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(process.env.BASE_URL + "/?workspace&tickets");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const status = page.locator(".ticketPanel [role=status]");
  await click("Book ticket");
  await expect(status).toContainText("201");
  await expect(
    page.locator(".node").filter({ hasText: "ticket-mailer" }),
  ).toBeVisible({ timeout: 25000 });
  if (process.env.SHOT)
    await page.screenshot({ path: process.env.SHOT, fullPage: true });
  await click("Decline card");
  await expect(status).toContainText("402");
  await click("Browse shows");
  await expect(status).toContainText("200");
  await click("Browse shows");
  await expect(status).toContainText("Cache hit");
  await click("Ticket rush");
  await expect(status).toContainText("429");
  await click("Back to checkout");
  await expect(
    page.getByRole("button", { name: "Run checkout" }),
  ).toBeVisible();
});
