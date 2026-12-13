import { test, expect } from "@playwright/test";
test("public navigation, feature details and architecture", async ({
  page,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Visibility beyondthe threat.");
  await page.locator("header").getByText("Platform").click();
  for (const button of await page.locator(".selector button").all()) {
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".preview img")).toHaveJSProperty(
      "complete",
      true,
    );
    await expect
      .poll(() =>
        page
          .locator(".preview img")
          .evaluate((el: HTMLImageElement) => el.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await page.locator(".preview").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("View documentation").click();
  await expect(page.locator(".prose h2").first()).toHaveText("SOAR Playbooks");
  await page.locator("header").getByText("Architecture").click();
  await expect(page.locator(".flow button")).toHaveCount(13);
  for (const button of await page.locator(".flow button").all()) {
    await button.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Toggle navigation").click();
  await page.locator("header").getByText("Team").click();
  await expect(page.locator('.person a[href^="mailto:"]')).toHaveCount(4);
  await page.getByLabel("HEIMDALL home").first().click();
  await page.getByText("Explore Walkthrough").first().click();
  await expect(page).toHaveURL(/walkthrough/);
  await page.locator("header").getByText("Access Console").click();
  await expect(page.getByText("Analyst sign in")).toBeVisible();
});
test("page dimensions, imagery and navigation at five viewports", async ({
  page,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  test.setTimeout(90000);
  for (const route of [
    "home",
    "platform",
    "team",
    "architecture",
    "research",
    "documentation",
    "walkthrough",
    "login",
    "support",
  ]) {
    await page.goto(route === "home" ? "/" : "/" + route);
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = "eager";
          return i.decode();
        }),
      );
    });
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1280, 800],
      [768, 1024],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      expect
        .soft(
          await page.evaluate(() => document.documentElement.scrollWidth),
          route + " " + width,
        )
        .toBeLessThanOrEqual(width);
      if (
        process.env.SCREENSHOTS &&
        (["home", "platform", "team", "architecture"].includes(route) ||
          width === 1440)
      )
        await page.screenshot({
          path: "../docs/design/screens/" + route + "-" + width + ".png",
          fullPage: route !== "home",
        });
    }
  }
});
