import { test, expect } from '@playwright/test';
import { fakeApi, NOW } from './helpers.mjs';

// Service worker réel (bloqué partout ailleurs) : la fausse API est posée sur le contexte,
// pour intercepter aussi les requêtes faites par le service worker.
async function withSW(browser) {
  const ctx = await browser.newContext({ locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'allow', viewport: { width: 384, height: 832 } });
  await fakeApi(ctx);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto('http://localhost:4173/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();                                   // cette fois, les requêtes passent par le service worker
  await expect(page.locator('.alg-sum')).toBeVisible();  // menu et composition chargés
  return { ctx, page };
}

// Coupure réseau : setOffline ne suffit pas, une route Playwright répond même hors ligne ; une route plus récente, prioritaire, la fait échouer.
async function goOffline(ctx) {
  await ctx.route('**/data.toulouse-metropole.fr/**', r => r.abort('internetdisconnected'));
  await ctx.setOffline(true);
}

test('hors ligne : le menu déjà vu s’affiche, allergènes compris, avec la date d’enregistrement', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await goOffline(ctx);
  await page.reload();
  await expect(page.locator('.day h2')).toContainText(/jeudi 3 décembre/i);
  await expect(page.locator('.alg-sum')).toHaveText('Allergènes du midi : Œuf, Lait, Gluten');
  await expect(page.locator('#banner')).toContainText(/Hors ligne : menu enregistré le .+ à \d{1,2} h \d{2}/);
  await ctx.close();
});

test('hors ligne : une semaine jamais vue donne le message d’erreur, pas une page vide', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await goOffline(ctx);
  await page.locator('#next').click();
  await page.locator('#next').click();
  await expect(page.locator('.retry')).toBeVisible();
  await ctx.close();
});

test('cache des données borné : au plus 12 réponses (4 semaines × menus, plats, denrées)', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  for (let i = 0; i < 6; i++) { await page.locator('#next').click(); await expect(page.locator('main .msg, .day').first()).toBeVisible(); await page.waitForTimeout(150); }
  await page.waitForTimeout(500);
  const n = await page.evaluate(async () => (await (await caches.open('cantine-donnees')).keys()).length);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(12);
  await ctx.close();
});
