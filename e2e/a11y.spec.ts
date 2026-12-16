import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(violations).toEqual([]);
}

async function loadDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with demo data" }).click();
  await expect(page.getByRole("button", { name: /^Details for PR/ }).first()).toBeVisible();
}

test("landing page has no axe violations", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "PR Queue", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try with demo data" })).toBeVisible();
  await expectNoAxeViolations(page);
});

test("demo grid in the Needs attention view has no axe violations", async ({ page }) => {
  await loadDemo(page);

  await expect(page.getByRole("radio", { name: /^Needs attention/ })).toBeChecked();
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  await expectNoAxeViolations(page);
});

test("details dialog opens from the keyboard, has no axe violations, and returns focus", async ({
  page,
}) => {
  await loadDemo(page);

  const detailsButton = page.getByRole("button", { name: /^Details for PR/ }).first();
  const dialog = page.getByRole("dialog");

  await detailsButton.focus();
  await page.keyboard.press("Enter");

  await expect(dialog).toBeVisible();
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await expectNoAxeViolations(page);

  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
  await expect(detailsButton).toBeFocused();
});

test("the arrow keys move between the two views", async ({ page }) => {
  await loadDemo(page);

  const all = page.getByRole("radio", { name: /^All/ });
  await page.getByRole("radio", { name: /^Needs attention/ }).focus();
  await page.keyboard.press("ArrowRight");

  await expect(all).toBeFocused();
  await expect(all).toBeChecked();
  await expectNoAxeViolations(page);
});
