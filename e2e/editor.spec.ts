import { expect, test } from "@playwright/test";

test("editor shell has topbar", async ({ page }) => {
  await page.goto("/diagrams/test-diagram");
  await expect(page.getByRole("link", { name: "图表库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存版本" })).toBeVisible();

  const editorFrame = page.frameLocator('iframe[title="draw.io editor"]');
  await expect(page.locator('iframe[title="draw.io editor"]')).toHaveAttribute("src", /\/drawio\//);
  await expect(editorFrame.getByRole("heading", { name: "draw.io development placeholder" })).toHaveCount(0);
});
