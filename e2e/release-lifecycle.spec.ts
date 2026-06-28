import { test, expect } from "@playwright/test";

test.describe("release lifecycle", () => {
  test("create a release, add a blocker, watch readiness change, then sign off", async ({
    page,
  }) => {
    const name = `E2E Readiness ${Date.now()}`;

    // 1. Create a new release candidate.
    await page.goto("/releases/new");
    await page.getByLabel("Release name").fill(name);
    await page.getByLabel("Version").fill("9.9.9");
    await page
      .getByLabel("Scope summary")
      .fill("An end to end test release used to verify readiness behaviour.");
    await page.getByRole("button", { name: "Create release" }).click();

    // Redirected to the new release workspace. The heading only renders on the
    // release overview, so once it is visible the URL holds the real id.
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page).toHaveURL(/\/releases\/c[a-z0-9]{6,}$/);
    const basePath = new URL(page.url()).pathname;
    // With no defects or tests, the release is ready to ship.
    await expect(page.getByText("Ready to ship").first()).toBeVisible();

    // 2. Log a blocker defect.
    await page.goto(`${basePath}/defects`);
    await page.getByRole("button", { name: "Log defect" }).click();
    await page.getByLabel("Title").fill("Critical data loss on submit");
    await page.locator("#defect-severity").selectOption("blocker");
    await page.getByRole("button", { name: "Log defect" }).click();

    // The defect appears in the table.
    await expect(page.getByText("Critical data loss on submit")).toBeVisible();

    // 3. Readiness recommendation changes to Not ready (shown in the header).
    await expect(page.getByText("Not ready").first()).toBeVisible();

    // 4. Open the readiness summary and record a decision.
    await page.goto(`${basePath}/summary`);
    await expect(
      page.getByRole("heading", { name: "Release readiness summary" }),
    ).toBeVisible();
    await expect(page.getByText("Open blockers and critical defects")).toBeVisible();

    await page.locator("#decision").selectOption("not_ready");
    await page.getByLabel("Decision notes").fill("Holding until the blocker is fixed.");
    await page.getByRole("button", { name: "Record decision" }).click();
    await expect(page.getByText("Decision recorded")).toBeVisible();
  });
});
