import { expect, test } from "@playwright/test";

test("guest investigations stay in the current page without API access", async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  context.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/"))
      calls.push(request.url());
  });
  await page.goto("/");
  await page.getByText("Explore Live Demo").first().click();
  await expect(page.getByText(/Isolated demo/)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Burst of file encryption/ }).click();
  await expect(
    page.getByRole("button", { name: "Create incident" }),
  ).toBeInViewport();
  for (const name of ["Create incident", "Simulate response", "Close incident"])
    await page.getByRole("button", { name }).click();
  await expect(page.getByText("Incident closed")).toBeVisible();
  await page.getByRole("button", { name: "Closed incidents 1" }).click();
  await expect(page.locator(".investigate button.line")).toHaveCount(1);
  expect(
    await page.evaluate(() => sessionStorage.getItem("access")),
  ).toBeNull();

  const other = await context.newPage();
  await other.goto("/demo");
  await expect(
    other.getByRole("button", { name: "New alerts 6" }),
  ).toBeVisible();
  await other.close();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(
    page.getByRole("button", { name: "New alerts 6" }),
  ).toBeVisible();
  expect(calls).toEqual([]);
});

test("request, admin review, invitation activation and operational login", async ({
  page,
  context,
}) => {
  test.skip(process.env.TEST_DEMO === "1");
  const email = "review@example.org";
  await page.goto("/login");
  await page.getByRole("button", { name: "Request console access" }).click();
  await page.getByLabel("Work email").fill(email);
  await page.getByRole("button", { name: "Submit request" }).click();
  await expect(page.getByRole("status")).toContainText("administrator");
  await page.goto("/overview");
  await expect(page).toHaveURL(/login/);

  const admin = await context.newPage();
  await admin.goto("/login");
  await admin.getByLabel("Username or email").fill("examiner");
  await admin
    .getByLabel("Password", { exact: true })
    .fill(process.env.TEST_PASSWORD!);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await admin.getByRole("link", { name: "Settings", exact: true }).click();
  await admin.getByLabel("Role for " + email).selectOption("Tier 1 Analyst");
  admin.once("dialog", (dialog) => dialog.accept());
  await admin.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(admin.getByText("No pending requests.")).toBeVisible();
  const code = await admin.locator(".callout .copy").innerText();
  await admin.close();

  await page.getByText("Use an invitation or reset code").click();
  await page.getByLabel("Invitation or reset code").fill(code);
  await page.getByLabel("Username (optional for reset)").fill("review");
  await page.getByLabel("New password").fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.getByLabel("Username or email").fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Operations Overview")).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByText("Console access requests")).toHaveCount(0);
  const session = await page.evaluate(() => sessionStorage.getItem("access"));
  const calls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/"))
      calls.push(request.url());
  });
  await page.goto("/live-demo");
  await expect(page.getByText(/Isolated demo/)).toBeVisible();
  await page.getByRole("button", { name: "Create incident" }).click();
  expect(calls).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem("access"))).toBe(
    session,
  );
});
