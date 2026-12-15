import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Public Website', () => {
  test('renders landing page with Demo Preview badge and zero 100+ claims', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('hero-demo-preview')).toContainText('Interactive Demo Preview');
    await expect(page.locator('body')).not.toContainText('100+');
  });

  test('loads live MongoDB plans on /pricing and toggles Monthly/Yearly', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.getByTestId('price-free')).toHaveText('$0');
    await expect(page.getByTestId('price-pro')).toHaveText('$19');
    await page.getByRole('tab', { name: 'Yearly' }).click();
    await expect(page.getByTestId('price-pro')).toHaveText('$180');
  });

  test('supports Ctrl+K search in /docs without flowmate-cli', async ({ page }) => {
    await page.goto('/docs');
    await expect(page.locator('body')).not.toContainText('flowmate-cli');
    await page.keyboard.press('Control+k');
    await page.getByPlaceholder('Search documentation...').fill('Workflows');
    await page.getByRole('dialog').getByText('Workflows & DAG Validation').click();
    await expect(page).toHaveURL(/\/docs\/workflows/, { timeout: 15_000 });
  });

  test('passes Axe accessibility checks across public routes', async ({ page }) => {
    for (const route of ['/', '/features', '/pricing', '/docs']) {
      await page.goto(route);
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter((v) =>
        ['critical', 'serious'].includes(v.impact ?? ''),
      );
      expect(severe, `Violations on ${route}`).toEqual([]);
    }
  });
});
