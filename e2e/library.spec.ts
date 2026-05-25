import { expect, test } from "@playwright/test";

test("library page renders Quiet Workshop shell", async ({ page }) => {
  await page.goto("/diagrams");
  await expect(page.getByText("diagram-service")).toBeVisible();
  await expect(page.getByRole("heading", { name: "图表库" })).toBeVisible();
  await expect(page.getByPlaceholder("搜索图表标题")).toBeVisible();
});
