import { expect, test } from "@playwright/test";

test("editor shell has topbar", async ({ page }) => {
  await page.goto("/diagrams/test-diagram");
  await expect(page.getByRole("link", { name: "图表库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存版本" })).toBeVisible();

  const iframe = page.locator('iframe[title="draw.io editor"]');
  await expect(iframe).toHaveAttribute("src", /\/drawio\/index\.html/);

  const iframeSrc = await iframe.getAttribute("src");
  expect(iframeSrc).toBeTruthy();
  const drawioResponse = await page.request.get(iframeSrc!);
  expect(drawioResponse.ok()).toBe(true);
  const drawioHtml = await drawioResponse.text();
  expect(drawioHtml).toMatch(/id="geInfo"/);
  expect(drawioHtml).toMatch(/Flowchart Maker and Online Diagram Software/);
});
