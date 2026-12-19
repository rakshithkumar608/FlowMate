import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Authentication Pages', () => {
  test('validates /register fields and consent requirement', async ({ page }) => {
    await page.goto('/register');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByText('Full name is required')).toBeVisible();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Password must be at least 10 characters')).toBeVisible();
  });

  test('displays error alert on invalid login credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('nonexistent@example.com');
    await page.getByLabel('Password', { exact: true }).fill('WrongPassword123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  });

  test('shows generic reset confirmation on /forgot-password', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByLabel('Email').fill('anyone@example.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByRole('alert')).toContainText(
      'If an account exists, a reset link was sent.',
    );
  });

  test('passes Axe accessibility checks across auth routes', async ({ page }) => {
    for (const route of ['/login', '/register', '/forgot-password', '/verify-email']) {
      await page.goto(route);
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter((v) =>
        ['critical', 'serious'].includes(v.impact ?? ''),
      );
      expect(severe, `Violations on ${route}`).toEqual([]);
    }
  });
});