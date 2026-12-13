import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("WCAG automated checks for public and console routes", async ({
  page,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  test.setTimeout(90000);
  async function check(name: string) {
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.getByText("Loading records…")).toHaveCount(0);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        result.violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes.map((n) => n.target),
          v.nodes[0].failureSummary,
        ]),
        name,
      )
      .toEqual([]);
  }
  for (const url of [
    "/",
    "/platform",
    "/team",
    "/architecture",
    "/documentation",
    "/research",
    "/walkthrough",
    "/support",
    "/login",
  ]) {
    await page.goto(url);
    await check(url);
  }
  await page.getByLabel("Username or email").fill("examiner");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".metric")).toHaveCount(4);
  await check("Overview");
  for (const url of [
    "alerts",
    "incidents",
    "investigations",
    "events",
    "attack-matrix",
    "walkthrough",
    "settings",
  ]) {
    await page.locator('aside a[href="/' + url + '"]').click();
    await check(url);
  }
  await page.getByLabel("theme").selectOption("light");
  await page.locator('aside a[href="/overview"]').click();
  await check("Light overview");
});
