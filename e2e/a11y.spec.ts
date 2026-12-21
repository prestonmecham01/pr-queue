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

test("the Viewing as select changes the flags from the keyboard and has no axe violations", async ({
  page,
}) => {
  await loadDemo(page);

  const select = page.getByRole("combobox", { name: "Viewing as" });
  const attention = page.getByRole("radio", { name: /^Needs attention/ });
  const changesRequestedPills = page.getByRole("gridcell").getByText("Changes Requested, ", { exact: false });
  await expect(select).toHaveValue("user-002");
  await expect(changesRequestedPills).toHaveCount(0);
  const countBefore = await attention.evaluate((el) => el.parentElement?.textContent);

  await select.focus();
  // Typing picks an option on any platform. On macOS an arrow key opens the
  // browser's own list, which Playwright cannot drive.
  await page.keyboard.type("user-030");

  await expect(select).toHaveValue("user-030");
  await expect(select).toBeFocused();
  await expect(changesRequestedPills.first()).toBeVisible();
  expect(await attention.evaluate((el) => el.parentElement?.textContent)).not.toBe(countBefore);
  await expectNoAxeViolations(page);
});

test("the ready to merge criteria work from the keyboard and have no axe violations", async ({
  page,
}) => {
  await loadDemo(page);

  const button = page.getByRole("button", { name: "Merge Criteria" });
  const criteria = page.getByRole("group", { name: "Ready to merge requires" });
  const approved = criteria.getByRole("checkbox", { name: "Approved" });
  const grid = page.locator(".grid-scroll-area");
  const readyPills = page.getByRole("gridcell").getByText("Ready to Merge, ", { exact: false });
  await expect(readyPills).toHaveCount(0);
  const gridBefore = await grid.boundingBox();

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(approved).toBeFocused();
  await page.keyboard.press("Space");

  await expect(approved).not.toBeChecked();
  await expect(readyPills.first()).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("3 ready to merge. Showing 1,219 PRs");
  expect(await grid.boundingBox()).toEqual(gridBefore);
  await expectNoAxeViolations(page);

  for (const name of ["CI not failing", "Not a draft", "No open change requests"]) {
    await page.keyboard.press("Tab");
    await expect(criteria.getByRole("checkbox", { name })).toBeFocused();
    await page.keyboard.press("Space");
  }
  await expect(page.getByText("No criteria are selected", { exact: false })).toBeVisible();
  await expect(readyPills).toHaveCount(0);
  await expectNoAxeViolations(page);

  await page.keyboard.press("Escape");
  await expect(criteria).toBeHidden();
  await expect(button).toBeFocused();
});
