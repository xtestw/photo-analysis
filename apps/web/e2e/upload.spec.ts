import { test, expect } from "@playwright/test";
import path from "path";

const FIXTURE = path.join(__dirname, "../../../fixtures/images/with_exif.jpg");

test.describe("照片分析流程", () => {
  test.describe.configure({ mode: "serial" });

  test("上传样张并查看分析结果", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /拍摄秘密/ })).toBeVisible();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(FIXTURE);

    await expect(page).toHaveURL(/\/analyses\/(\?|$)/, { timeout: 30_000 });

    await expect(page.getByText("效果摘要").or(page.getByText(/ISO/i)).first()).toBeVisible({
      timeout: 25_000,
    });
    await expect(page.getByText(/场景化建议/)).toBeVisible();
    await page.getByText(/场景化建议/).click();
    await expect(page.getByRole("tab", { name: "手机" })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("tab", { name: "全画幅" })).toBeVisible();
    await expect(page.getByText("参数解读")).toBeVisible();
  });

  test("切换场景后建议更新", async ({ page }) => {
    await page.goto("/");
    await page.locator('input[type="file"]').setInputFiles(FIXTURE);
    await expect(page).toHaveURL(/\/analyses\/(\?|$)/, { timeout: 30_000 });

    await expect(
      page.getByText("效果摘要").or(page.getByText("拍摄参数")).first()
    ).toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole("button", { name: "风光" })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "风光" }).click();
    await expect(page.getByRole("button", { name: "风光" })).toHaveClass(/amber-500/, {
      timeout: 10_000,
    });
    await expect(page.getByText(/风光|景深/).first()).toBeVisible();
  });
});
