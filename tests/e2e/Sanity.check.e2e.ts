import { expect, test } from '@playwright/test';

// Checkly 用于定时巡检已部署环境（生产或预览环境），会定期执行 `*.check.e2e.ts` 测试以确保服务可用。
// 普通的 `*.e2e.ts` 测试仅在部署前或本地/CI 阶段执行。

test.describe('Sanity', () => {
  test.describe('Static pages', () => {
    test('should display the homepage', async ({ page }) => {
      await page.goto('/');

      await expect(page.getByText('助你轻松构建与扩展业务的完美')).toBeVisible();
    });
  });
});
