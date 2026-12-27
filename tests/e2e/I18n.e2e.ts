import { expect, test } from '@playwright/test';

test.describe('I18n', () => {
  test.describe('Language Switching', () => {
    test('should switch language from Chinese to English using dropdown and verify text on the homepage', async ({ page }) => {
      await page.goto('/');

      await expect(page.getByText('助你轻松构建与扩展业务的完美')).toBeVisible();

      await page.getByRole('button', { name: '切换语言' }).click();
      await page.getByText('English').click();

      await expect(page.getByText('The perfect SaaS template to build')).toBeVisible();
    });

    test('should switch language from Chinese to French using URL and verify text on the sign-in page', async ({ page }) => {
      await page.goto('/sign-in');

      await expect(page.getByText('电子邮件地址')).toBeVisible();

      await page.goto('/fr/sign-in');

      await expect(page.getByText('Adresse e-mail')).toBeVisible();
    });
  });
});
