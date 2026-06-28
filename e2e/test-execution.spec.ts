import { test, expect } from "@playwright/test";

test.describe("test execution", () => {
  test("update a test result and add a new test case", async ({ page }) => {
    // Open the seeded current release from the releases list.
    await page.goto("/releases");
    await page.getByRole("link", { name: /Checkout Revamp/ }).first().click();
    await expect(page).toHaveURL(/\/releases\/[a-z0-9]+$/);
    const basePath = new URL(page.url()).pathname;

    await page.goto(`${basePath}/tests`);
    await expect(page.getByText("Execution progress")).toBeVisible();

    // Add a new test case.
    await page.getByRole("button", { name: "Add test case" }).click();
    await page.getByLabel("Title").fill("Gift card applies at checkout");
    await page.locator("#test-area").selectOption("Checkout");
    await page.getByRole("button", { name: "Add test case" }).click();
    await expect(page.getByText("Gift card applies at checkout")).toBeVisible();

    // Update the new test's status via its inline control.
    const row = page.locator("tr", { hasText: "Gift card applies at checkout" });
    await row.getByRole("combobox").selectOption("passed");

    // The execution summary still renders after the update.
    await expect(page.getByText(/executed/).first()).toBeVisible();
  });
});
