import { test, expect } from "@playwright/test";

const UNIQUE_MODEL = "E2E云端同步机身";

test("器材会话云端恢复", async ({ page }) => {
  await page.goto("/gear");
  await page.getByRole("button", { name: "编辑" }).first().click();
  await page.getByPlaceholder("机身型号").fill(UNIQUE_MODEL);
  await page.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText(UNIQUE_MODEL)).toBeVisible();

  await page.waitForTimeout(1200);

  await page.evaluate(() => {
    localStorage.removeItem("photo_gear_profiles");
    localStorage.removeItem("photo_active_gear");
  });

  await page.reload();
  await expect(page.getByText(UNIQUE_MODEL)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/已从云端恢复/)).toBeVisible();
});
