import { test, expect } from "@playwright/test";

test("出门拍摄一键生成", async ({ page }) => {
  await page.goto("/shoot/outing");
  await page.getByRole("button", { name: "一键生成拍摄方案" }).click();
  await expect(page.getByText("建议机内设置")).toBeVisible({ timeout: 15_000 });
});
