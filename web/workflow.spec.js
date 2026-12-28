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
  await page.getByRole("link", { name: "Explore TraceLens" }).click();
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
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
    await expect(page.locator(".plot .node")).toHaveCount(4);
    expect(errors).toEqual([]);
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
test("forecast, inspect and restore an immutable version", async ({ page }) => {
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  await page.getByRole("link", { name: "Explore TraceLens" }).click();
  await page.getByRole("button", { name: "Simulation Studio" }).click();
  await page.getByRole("button", { name: "Run network sweep" }).click();
  await expect(page.getByText(/Capacity envelope/)).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText(/highest tested passing rate/)).toHaveCount(2);
  await page.getByText("Play events").first().click();
  await expect(page.getByText("Pause")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Simulation Studio" }).click();
  await page.locator(".history button").first().click();
  await expect(page.getByText(/Capacity envelope/)).toBeVisible();
});
test("search worker plans and prepare an evidence-backed fork", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  await page.getByRole("link", { name: "Explore TraceLens" }).click();
  await page.getByRole("button", { name: "Simulation Studio" }).click();
  await page.getByRole("button", { name: "Run network sweep" }).click();
  await page.getByRole("button", { name: /Search .* alternatives/ }).click();
  await expect(page.locator("ol li")).toHaveCount(5, { timeout: 60000 });
  await page
    .getByText(/Low modeled cache coverage/)
    .first()
    .click();
  await page.getByText("Prepare experiment").first().click();
  await expect(
    page.getByRole("heading", { name: "Candidate model" }),
  ).toBeVisible();
});
test("load a declared topology and inspect the candidate preview", async ({
  page,
}) => {
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  await page.getByRole("link", { name: "Explore TraceLens" }).click();
  await page.getByRole("button", { name: "Simulation Studio" }).click();
  await page.getByText("Import or export architecture").click();
  await page
    .getByLabel("Open JSON")
    .setInputFiles("../integrations/checkout.json");
  await page.getByText("Load reviewed graph").click();
  await page.getByText("Candidate preview · 3 stations").click();
  await page.getByRole("button", { name: "catalog", exact: true }).click();
  await expect(page.getByText(/catalog · DATABASE/)).toBeVisible();
});
test("authenticate the release metadata and event connection", async ({
  page,
}) => {
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  await page.getByRole("link", { name: "Explore TraceLens" }).click();
  await expect(page.getByText(/· v[0-9]+\.[0-9]+/)).toBeVisible();
  await expect(page.getByText("● Live", { exact: true })).toBeVisible({
    timeout: 15000,
  });
});
test("mobile tour compares traces and opens the workspace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(process.env.BASE_URL || "http://localhost:8080");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Trace every call.",
  );
  await page.getByRole("link", { name: "See how it works" }).click();
  await page
    .locator("#walkthrough")
    .getByRole("button", { name: "Payment timeout" })
    .click();
  await expect(page.locator(".chart b")).toHaveText("409 ms");
  await expect(page.locator("figure button[aria-pressed=true]")).toHaveText(
    "Payment timeout",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("link", { name: "Open workspace" }).first().click();
  await expect(
    page.getByRole("button", { name: "Run checkout" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "TraceLens home" }).click();
  await expect(page.locator("h1")).toContainText("Find the delay.");
});
test("fork discovered topology, edit capacity, save and restore after reload", async ({
  page,
}) => {
  test.setTimeout(120000);
  const url = process.env.BASE_URL || "http://localhost:8080";
  await page.goto(url + "/?workspace");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Run checkout").click();
  await expect(button("Fork architecture")).toBeEnabled({ timeout: 20000 });
  await button("Fork architecture").click();
  await expect(button("Edit gateway")).toBeVisible();
  await button("Edit gateway").click();
  await page.getByLabel("Branch workers").fill("7");
  await page.getByLabel("Version name").fill("Capacity test");
  await button("Save snapshot").click();
  await expect(page.getByText(/Saved immutable version/)).toBeVisible();
  await page.getByLabel("Call behavior").selectOption("PARALLEL");
  await button("Run network sweep").click();
  await expect(page.getByText(/Capacity envelope/)).toBeVisible({
    timeout: 20000,
  });
  await page
    .getByLabel("Simulation event", { exact: true })
    .first()
    .press("End");
  await expect(
    page.getByText(/events · .* lost in window/).first(),
  ).toBeVisible();
  await page.reload();
  await button("Simulation Studio").click();
  const select = page.getByLabel("Architecture version");
  await expect(select.locator("option").nth(1)).toContainText("Capacity test");
  await select.selectOption({ index: 1 });
  await expect(page.getByText(/Restored #/)).toBeVisible();
  await button("Edit gateway").click();
  await expect(page.getByLabel("Branch workers")).toHaveValue("7");
  await button("Architecture").click();
  await button("2D").click();
  await expect(page.locator(".node:visible")).toHaveCount(4);
});
test("integrations and keyboard navigation without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : original.call(this, type, ...args);
    };
  });
  await page.goto(
    (process.env.BASE_URL || "http://localhost:8080") + "/?workspace",
  );
  await expect(
    page.getByRole("button", { name: "3D", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Integrations" }).press("Enter");
  await page.getByLabel("Integration method").selectOption("Python");
  await expect(page.getByText(/opentelemetry-instrument python/)).toBeVisible();
});
