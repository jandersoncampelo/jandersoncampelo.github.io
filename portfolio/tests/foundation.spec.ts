import { test, expect } from '@playwright/test';

test('navigation, theme persistence and fixture isolation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Janderson Campelo.');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const toggle = page.getByRole('button', { name: 'Light theme' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('navigation').getByRole('link', { name: 'Writing' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Writing.');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const name of ['Projects', 'About']) {
    await page.getByRole('navigation').getByRole('link', { name }).click();
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
  }
  await page.getByRole('link', { name: 'Janderson Campelo — home' }).click();
  await expect(page.getByRole('navigation').getByRole('link', {name:'Vault'})).toHaveAttribute('href','https://jandersoncampelo.github.io/vault/');
  if (process.env.PUBLIC_PORTFOLIO_FIXTURES === 'true') {
    await expect(page.getByText('Example: legacy modernization')).toBeVisible();
    await expect(page.getByText('Design preview — synthetic content, not published work.')).toBeVisible();
  } else {
    await expect(page.getByText('Example: legacy modernization')).toHaveCount(0);
    await expect(page.getByText('Technical articles will appear here after editorial review.')).toBeVisible();
  }
  expect(errors).toEqual([]);
});
for (const width of [320, 768, 1440]) {
  test('responsive layout at '+width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    for (const route of ['/','/writing/','/projects/','/about/']) {
      await page.goto(route);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
test('keyboard skip link', async ({page}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});
