import { test, expect, type Page } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/alerts");
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Username or email").fill("examiner");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
}
test("private queue, preferences, filters and investigation", async ({
  page,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  await login(page);
  await expect(page.getByText("Operations overview")).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("theme").selectOption("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByLabel("theme").selectOption("dark");
  await page.getByRole("link", { name: "Event Explorer" }).click();
  await page
    .getByLabel("Import dataset")
    .setInputFiles({
      name: "sample.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify([
          { action: "deception.touch", host: "decoy", src: "192.0.2.1" },
        ]),
      ),
    });
  await expect(page.getByText(/1 accepted/)).toBeVisible();
  await page.getByRole("link", { name: "Alert Center" }).click();
  await expect(
    page.getByRole("heading", { name: "Alert Center" }),
  ).toBeVisible();
  await page.getByLabel("Severity", { exact: true }).selectOption("High");
  await page.getByText("AL-1", { exact: true }).click();
  await expect(page.getByText("Why this alert fired")).toBeVisible();
  await page.getByText("Create incident").click();
  await page.getByText("Move to Triaged").click();
  await expect(page.getByText("Move to Investigating")).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("Operations overview")).toBeVisible();
  for (const width of [1920, 1440, 1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
test("demo replay to response and closure", async ({ page }) => {
  test.skip(process.env.TEST_DEMO !== "1");
  await login(page);
  await page.setViewportSize({ width: 1440, height: 980 });
  await expect(page.getByRole("heading", { name: "Demo Lab" })).toBeVisible();
  const shot = async (name: string) => {
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: "../docs/assets/" + name + ".png",
        fullPage: true,
      });
  };
  await page.getByText("Start scenario A").click();
  await page.getByText("Pause", { exact: true }).click();
  await page.getByLabel("Replay speed").selectOption("4");
  const resume = page.getByText("Resume", { exact: true });
  if (await resume.count()) await resume.click();
  else await page.getByText("Start scenario A").click();
  await expect(
    page.getByText("Investigate AL-1", { exact: false }),
  ).toBeVisible({ timeout: 18000 });
  for (const key of ["B", "C", "D", "E", "F"]) {
    await page.getByText("Start scenario " + key).click();
  }
  await expect(page.getByText(/Investigate AL-/)).toHaveCount(6, {
    timeout: 15000,
  });
  await shot("lab");
  await page.getByText(/Investigate AL-1 /).click();
  await expect(page.getByText("Why this alert fired")).toBeVisible();
  await shot("alert");
  await page.getByText("Create incident").click();
  await page.getByLabel("Evidence reviewed").click();
  await expect(page.getByLabel("Evidence reviewed")).toBeChecked();
  await shot("incident");
  await page.getByRole("button", { name: "Response actions" }).click();
  await page.getByText(/Review simulated response/).click();
  page.on("dialog", async (d) => {
    await d.accept("Test review completed");
  });
  await page.getByText("Request simulation").click();
  await page.getByText("Approve simulation").click();
  await expect(page.getByText("Simulated", { exact: true })).toBeVisible();
  await page.getByText(/Return to INC/).click();
  for (const label of [
    "Triaged",
    "Investigating",
    "Containment",
    "Remediation",
    "Recovery",
    "Closed",
  ]) {
    await page.getByText("Move to " + label).click();
  }
  await expect(page.getByRole("button", { name: "Reopen" })).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByText("Download PDF").click();
  expect((await file).suggestedFilename()).toMatch(/pdf$/);
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("Operations overview")).toBeVisible();
  await expect(
    page.getByText("Local indicator match", { exact: true }),
  ).toBeVisible();
  await shot("overview");
});
test("API error and retry, read views, command navigation", async ({
  page,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  await login(page);
  await expect(page.getByText("Operations overview")).toBeVisible();
  await page.route(
    "**/api/v1/events*",
    (route) =>
      route.fulfill({ status: 503, json: { error: "Temporary outage" } }),
    { times: 1 },
  );
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog").getByText("Event Explorer").click();
  await expect(page.getByRole("alert")).toContainText("Temporary outage");
  await page.getByText("Retry").click();
  await expect(page.getByText(/records · Page/)).toBeVisible();
  for (const name of [
    "MITRE ATT&CK",
    "Intelligence Hub",
    "Vulnerabilities",
    "Data Sources",
    "Detection Rules",
    "System Health",
    "Audit Logs",
    "Reports",
  ]) {
    await page.getByRole("link", { name, exact: true }).first().click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Loading records…")).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
});
