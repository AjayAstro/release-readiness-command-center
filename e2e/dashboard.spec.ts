import { test, expect } from "@playwright/test";

test.describe("demo dashboard", () => {
  test("shows the readiness score, recommendation and attention items", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Are we ready to release?" }),
    ).toBeVisible();

    // Readiness gauge renders a numeric score.
    await expect(page.getByLabel(/Readiness score \d+ out of 100/)).toBeVisible();

    // The current release is the seeded "Ready with risks" candidate.
    await expect(page.getByText("Ready with risks").first()).toBeVisible();

    // The attention panel from the Risk Review Assistant is present.
    await expect(page.getByText("What needs attention now")).toBeVisible();
    await expect(page.getByText(/Risk Review Assistant/)).toBeVisible();

    // Release portfolio shows the seeded releases.
    await expect(page.getByText("Checkout Revamp").first()).toBeVisible();
    await expect(page.getByText("Payments Platform").first()).toBeVisible();
  });

  test("navigates from the dashboard into a release workspace", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open workspace" }).click();
    await expect(page).toHaveURL(/\/releases\/[a-z0-9]+$/);
    await expect(
      page.getByRole("heading", { name: "What needs attention" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Risk", exact: true })).toBeVisible();
  });
});
