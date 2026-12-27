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
test("checkout, discovery, failure, replay and experiment", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Run checkout");
  await expect(page.getByText(/Checkout · HTTP 200/)).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator(".node")).toHaveCount(4, { timeout: 20000 });
  await click("Payment timeout");
  await expect(page.getByText(/Possible origin · payments/)).toBeVisible({
    timeout: 20000,
  });
  await page.getByText(/Investigation ·/).click();
  await expect(page.getByText("Ranked hypotheses")).toBeVisible();
  await page.getByText(/Investigation ·/).click();
  await click("Replay");
  await page.locator(".node").filter({ hasText: "payments" }).click();
  await expect(page.getByRole("heading", { name: "payments" })).toBeVisible();
  if (await page.getByRole("button", { name: "3D" }).isEnabled()) {
    await click("3D");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });
    await click("2D");
  }
  await click("Model capacity");
  await click("Compare & save");
  await expect(page.getByText("P95 · ms")).toBeVisible();
  await expect(page.getByText(/Saved run #.*payments/)).toBeVisible();
  await expect(page.locator("summary")).toContainText("4 services · 3 links");
  await click("Use candidate as baseline");
  await click("Compare & save");
  await expect(page.getByText(/Parent version #/)).toBeVisible();
});
