import { test, expect } from '@playwright/test';
import { openWeek as open, fakeApi, contrastFailures } from './helpers.mjs';

test('Réglages › À propos : signature et version non vide', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Réglages' }).click();
  const dlg = page.getByRole('dialog', { name: 'Réglages' });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('#about')).toContainText('Fait par AntoniMan31/Claude Code');
  await expect(dlg.locator('#version')).not.toBeEmpty();
});

test('thème choisi dans l’appli, prioritaire sur le système et mémorisé', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page);
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('radio', { name: 'Sombre' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(246, 244, 241)');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('radio', { name: 'Système' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('boutons d’icône : Material Symbols en SVG embarqué, pas de caractère', async ({ page }) => {
  await open(page);
  for (const name of ['Semaine précédente', 'Semaine suivante', 'Réglages']) {
    const b = page.getByRole('button', { name });
    await expect(b.locator('svg')).toHaveCount(1);
    expect((await b.textContent()).trim()).toBe('');
  }
});

async function inZone(browser, timezoneId, now) {
  const ctx = await browser.newContext({ timezoneId, locale: 'fr-FR', serviceWorkers: 'block', viewport: { width: 384, height: 832 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(now));
  await fakeApi(page);
  await page.goto('http://localhost:4173/');
  await page.getByRole('tab', { name: 'Semaine' }).click();
  return { ctx, page };
}

test('« aujourd’hui » suit l’heure de Paris, même si l’appareil est ailleurs', async ({ browser }) => {
  // Jeudi 3/12 à 20 h à New York = vendredi 4/12 à 2 h à Paris.
  const { ctx, page } = await inZone(browser, 'America/New_York', '2026-12-04T01:00:00Z');
  await expect(page.locator('.day.today h2')).toContainText(/vendredi 4 décembre/i);
  await ctx.close();
});

test('changement d’heure : semaine qui contient le passage à l’heure d’été', async ({ browser }) => {
  // Samedi 28/03/2026 à 0 h 30 à Paris (vendredi 23 h 30 en UTC) : on affiche déjà la semaine suivante,
  // qui contient la nuit du 29/03 où Paris passe à l’heure d’été.
  const { ctx, page } = await inZone(browser, 'UTC', '2026-03-27T23:30:00Z');
  await expect(page.locator('#week')).toHaveText('30 mars – 3 avr.');
  await page.locator('#next').click();
  await expect(page.locator('#week')).toHaveText('6 avr. – 10 avr.');
  await ctx.close();
});

test('message d’erreur : ce qui s’est passé et comment corriger', async ({ page }) => {
  await open(page, { fail: true });
  await expect(page.locator('main .msg')).toContainText('connexion');
  await expect(page.locator('main .msg')).toContainText('Réessayer');
});

for (const theme of ['Clair', 'Sombre']) {
  test(`Réglages en thème ${theme.toLowerCase()} : contraste et zones tactiles`, async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Réglages' }).click();
    await page.getByRole('radio', { name: theme }).check();
    expect(await contrastFailures(page)).toEqual([]);
    const small = await page.locator('#settings button, #settings .opt').evaluateAll(els =>
      els.map(e => e.getBoundingClientRect()).filter(r => r.width < 48 || r.height < 48).length);
    expect(small).toBe(0);
  });
}

test('stockage en échec : le choix s’applique et un message le signale', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('plein', 'QuotaExceededError'); }; });
  await open(page);
  await page.locator('#pop').selectOption('.Primaire');
  await expect(page.locator('#banner')).toBeVisible();
  await expect(page.locator('#banner')).toContainText('Choix non mémorisé');
  await expect(page.locator('main li')).toHaveText(/Poisson pane/);
});
