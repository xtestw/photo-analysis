import { test, expect } from "@playwright/test";
import path from "path";

const FIXTURE = path.join(__dirname, "../../../fixtures/images/with_exif.jpg");

test.describe("拍摄方案", () => {
  test("上传后一键生成今日拍摄方案", async ({ page }) => {
    await page.goto("/");
    await page.locator('input[type="file"]').setInputFiles(FIXTURE);
    await expect(page).toHaveURL(/\/analyses\/(\?|$)/, { timeout: 30_000 });

    await expect(page.getByText("效果摘要")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /今日拍摄方案/ }).click();

    await page.getByRole("button", { name: "一键生成今日方案" }).click();
    await expect(page.getByText("建议机内设置")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "方向" })).toBeVisible();
  });
});
