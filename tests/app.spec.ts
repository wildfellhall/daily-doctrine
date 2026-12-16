import { test, expect } from '@playwright/test';

test('drafts persist, sealing updates progress, and settings preserve separate manuscripts', async ({ page }) => {
  await page.goto('/');
  const heading = await page.locator('#daily-prompt').textContent();
  await expect(page.getByRole('button', { name: 'Seal entry', exact: true })).toBeDisabled();
  await page.getByRole('textbox').fill('What remains in memory is shaped by the act of remembering.\n\nI return to an experience, and find it changed.');
  await page.reload();
  await expect(page.locator('#daily-prompt')).toHaveText(heading!);
  await expect(page.getByRole('textbox')).toContainText('What remains in memory');
  await page.getByRole('button', { name: 'Seal entry', exact: true }).click();
  await expect(page.getByLabel('Sealed entry')).toContainText('What remains in memory');
  await expect(page.getByText('A new subject tomorrow')).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Constitution 24 sections' }).click();
  await page.getByRole('button', { name: 'Parchment', exact: true }).click();
  await page.getByRole('button', { name: 'Indigo', exact: true }).click();
  await page.getByRole('button', { name: 'Wax seal', exact: true }).click();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(page.locator('html')).toHaveAttribute('data-paper', 'parchment');
  await expect(page.locator('html')).toHaveAttribute('data-ink', 'indigo');
  await page.getByRole('button', { name: 'My doctrines', exact: true }).click();
  await expect(page.getByRole('progressbar').nth(0)).toHaveAttribute('aria-valuenow', '3');
  await expect(page.getByRole('progressbar').nth(1)).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('button', { name: 'Open manuscript' }).first().click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.locator('.contents-row')).toHaveCount(1);
  await page.locator('.contents-row').click();
  await expect(page.locator('.reading-body')).toContainText('What remains in memory');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export manuscript', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^philosophy-.*\.md$/);
  const stream = await download.createReadStream();
  let content = '';
  for await (const chunk of stream!) content += chunk;
  expect(content).toContain('What remains in memory');
  expect(content).toContain('1 of 36 sections complete.');
});

test('a new local day advances the subject while keeping yesterday’s draft', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 15, 23, 59, 50) });
  await page.goto('/');
  const heading = await page.locator('#daily-prompt').textContent();
  await page.getByRole('textbox').fill('Yesterday’s unfinished entry.');
  await page.clock.fastForward(20000);
  await expect(page.locator('#daily-prompt')).not.toHaveText(heading!);
  await expect(page.getByRole('textbox')).toHaveValue('');
  await page.getByRole('button', { name: 'My doctrines', exact: true }).click();
  await page.getByRole('button', { name: 'Open manuscript' }).first().click();
  await page.getByRole('button').filter({ hasText: heading! }).click();
  await expect(page.locator('.reading-body')).toHaveText('Yesterday’s unfinished entry.');
});

test('mobile views fit the viewport and core controls work', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const view of ['Today', 'My doctrines', 'Settings']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: 'Personal Code 24 sections' }).click();
  await page.getByRole('checkbox', { name: 'Paper grain' }).uncheck();
  await expect(page.locator('html')).toHaveAttribute('data-texture', 'false');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-texture', 'false');
  await expect(page.getByRole('button', {name: 'Change doctrine: Personal Code'})).toBeVisible();
  await page.getByRole('textbox').fill('My own words.');
  await page.getByRole('button', { name: 'Seal entry', exact: true }).click();
  await page.getByRole('button', { name: 'My doctrines', exact: true }).click();
  await expect(page.getByRole('progressbar').nth(2)).toHaveAttribute('aria-valuenow', '4');
  expect(errors).toEqual([]);
});
