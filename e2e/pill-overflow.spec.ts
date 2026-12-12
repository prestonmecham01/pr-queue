import { expect, test, type Locator, type Page } from "@playwright/test";

// What a sighted user gets in the cell, and whether all of it is inside.
function readCell(cell: Locator) {
  return cell.evaluate((element) => {
    const row = element.querySelector('[aria-hidden="true"]')!;
    const shown = [...row.children].filter((child) => !child.hasAttribute("data-measure"));
    const right = row.getBoundingClientRect().right + 0.5;

    return {
      pills: shown.filter((child) => !child.hasAttribute("data-count")).length,
      count: row.querySelector(":scope > [data-count]")?.textContent ?? "",
      inside: shown.every((child) => child.getBoundingClientRect().right <= right),
    };
  });
}

async function dragColumnEdge(page: Page, colId: string, dx: number) {
  const handle = page.locator(`.ag-header-cell[col-id="${colId}"] .ag-header-cell-resize`);
  const box = (await handle.boundingBox())!;
  const y = box.y + box.height / 2;

  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + dx, y, { steps: 10 });
  await page.mouse.up();
}

test('pills and "+N" follow the column width and stay inside the cell', async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with demo data" }).click();

  const cell = page
    .locator('.ag-cell[col-id="flags"]')
    .filter({ hasText: /Review Requested/ })
    .first();
  await expect(cell).toBeVisible();

  await dragColumnEdge(page, "flags", 300);
  await expect.poll(async () => (await readCell(cell)).count).toBe("");
  const wide = await readCell(cell);
  expect(wide.pills).toBeGreaterThan(1);
  expect(wide.inside).toBe(true);

  // Further than the column can go, so this ends at its minimum width.
  await dragColumnEdge(page, "flags", -600);
  await expect.poll(async () => (await readCell(cell)).pills).toBe(1);
  const narrow = await readCell(cell);
  expect(narrow.count).toBe(`+${wide.pills - 1}`);
  expect(narrow.inside).toBe(true);
});
