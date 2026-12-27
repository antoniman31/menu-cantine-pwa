import { test, expect } from '@playwright/test';
import { open, pickDay, fakeApi, contrastFailures, NOW } from './helpers.mjs';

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
  return { ctx, page };
}

test('« aujourd’hui » suit l’heure de Paris, même si l’appareil est ailleurs', async ({ browser }) => {
  // Jeudi 3/12 à 20 h à New York = vendredi 4/12 à 2 h à Paris.
  const { ctx, page } = await inZone(browser, 'America/New_York', '2026-12-04T01:00:00Z');
  await expect(page.locator('.day.today h2')).toContainText(/vendredi 4 décembre/i);
  await ctx.close();
});

test('changement d’heure : week-end du passage à l’heure d’été, bascule le dimanche à 14 h de Paris', async ({ browser }) => {
  // Samedi 28/03/2026 à 0 h 30 à Paris (vendredi 23 h 30 en UTC) : on est encore sur la semaine qui vient de finir.
  let { ctx, page } = await inZone(browser, 'UTC', '2026-03-27T23:30:00Z');
  await expect(page.locator('#week')).toHaveText('23 mars – 27 mars');
  await ctx.close();
  // Dimanche 29/03 à 13 h 59 à Paris (UTC+2 depuis la nuit, soit 11 h 59 UTC) : toujours la semaine finie ; à 14 h 00 : la suivante.
  ({ ctx, page } = await inZone(browser, 'UTC', '2026-03-29T11:59:00Z'));
  await expect(page.locator('#week')).toHaveText('23 mars – 27 mars');
  await ctx.close();
  ({ ctx, page } = await inZone(browser, 'UTC', '2026-03-29T12:00:00Z'));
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
  await page.getByRole('radio', { name: 'Primaire' }).check();
  await expect(page.locator('#banner')).toBeVisible();
  await expect(page.locator('#banner')).toContainText('Choix non mémorisé');
  await pickDay(page, /vendredi 4/);   // Primaire n'a de menu que le vendredi dans la fausse API
  await expect(page.locator('main li')).toHaveText(/Poisson pane/);
});

test('Réglages › À propos : logo AM.31 en bouton de 48 px, double appui alterne couleur de l’appli / bleu d’origine, sans réseau', async ({ page }) => {
  const requetes = [];
  page.on('request', r => requetes.push(r.url()));
  await open(page);
  await page.getByRole('button', { name: 'Réglages' }).click();
  const logo = page.locator('#about button#logo-am31');
  await expect(logo).toBeVisible();
  const box = await logo.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(48);
  expect(box.height).toBeGreaterThanOrEqual(48);
  await expect(logo).toHaveAttribute('data-couleur', 'app');
  await logo.click();
  await expect(logo).toHaveAttribute('data-couleur', 'app'); // un seul appui ne change rien
  await page.waitForTimeout(450);
  await logo.click(); await logo.click();
  await expect(logo).toHaveAttribute('data-couleur', 'origine');
  await page.waitForTimeout(450);
  await logo.click(); await logo.click();
  await expect(logo).toHaveAttribute('data-couleur', 'app');
  expect(requetes.filter(u => /am31|logo/.test(u) && !u.startsWith('http://localhost')).length).toBe(0);
  await expect(page.locator('#about a')).toHaveCount(0);
});

// La semaine sur deux colonnes a disparu avec la bande de jours (un seul jour affiché, choix d'Antoni) :
// on vérifie que la carte du jour reste bornée et l'en-tête aussi.
test('grand écran : en-tête et carte du jour bornés', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'fr-FR', serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  // Date figée : les menus d'exemple datent de début décembre, la carte du jour disparaît avec la vraie date.
  await page.clock.setFixedTime(NOW);
  await fakeApi(page);
  await page.goto('http://localhost:4173/');
  await expect(page.locator('.day').first()).toBeVisible();
  const carte = await page.evaluate(() => document.querySelector('.day').getBoundingClientRect().width);
  expect(carte).toBeLessThanOrEqual(960);
  const larg = await page.evaluate(() => document.querySelector('header .row').getBoundingClientRect().width);
  expect(larg).toBeLessThanOrEqual(960);
  await ctx.close();
});

test('service worker : coque mise en cache sans empiler les variantes d’URL, logo compris', async () => {
  const sw = (await import('node:fs')).readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  expect(sw).not.toMatch(/put\(e\.request/);
  expect(sw).toMatch(/am31-masque-contour\.png/);
});

test('manifeste : icônes any et maskable séparées, id et description', async () => {
  const m = JSON.parse((await import('node:fs')).readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));
  expect(m.id).toBeTruthy();
  expect(m.description).toBeTruthy();
  expect(m.icons.some(i => i.purpose === 'any')).toBe(true);
  expect(m.icons.some(i => i.purpose === 'maskable')).toBe(true);
  expect(m.icons.some(i => /any maskable/.test(i.purpose))).toBe(false);
});

test('styles : plus de 1px / 2px écrits en dur hors jetons', async () => {
  const html = (await import('node:fs')).readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1].split('\n').filter(l => !/^\s*--[\w-]+:|^\s*:root|^\s*\/\*/.test(l) && !/--[\w-]+:\s*[\d.]+px/.test(l)).join('\n');
  expect(css.match(/(^|[^\d.-])[12]px/g) || []).toEqual([]);
});
