import { expect, test } from "@playwright/test";

test("editor shell has topbar", async ({ page }) => {
  await page.goto("/diagrams/test-diagram");
  await expect(page.getByRole("link", { name: "图表库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存版本" })).toBeVisible();
});
