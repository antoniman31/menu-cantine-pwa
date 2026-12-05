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
  await expect(page.locator('#banner')).not.toContainText('reconnecte-toi');
  await ctx.close();
});

test('hors ligne : une semaine jamais vue donne le message d’erreur, pas une page vide', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await goOffline(ctx);
  // Les deux semaines suivantes sont préchargées à l'ouverture : « jamais vue » veut dire ici la troisième.
  for (let i = 0; i < 3; i++) await page.locator('#next').click();
  await expect(page.locator('.retry')).toBeVisible();
  await ctx.close();
});

test('cache des données : borné par un plafond de sécurité (la durée de garde se règle dans Réglages)', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  for (let i = 0; i < 6; i++) { await page.locator('#next').click(); await expect(page.locator('main .msg, .day').first()).toBeVisible(); await page.waitForTimeout(150); }
  await page.waitForTimeout(500);
  const n = await page.evaluate(async () => (await (await caches.open('cantine-donnees')).keys()).length);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(200);
  await ctx.close();
});

// Entrées de menus enregistrées il y a N jours (en-tête x-sauve-le), pour tester la durée de garde.
const URL_MENUS = d => `https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/menus/exports/json?where=datemenu%3E%3Ddate%27${d}%27`;
async function semer(page, entrees) {
  await page.evaluate(async ([liste, base]) => {
    const c = await caches.open('cantine-donnees');
    for (const [d, jours] of liste) await c.put(base + d + '%27', new Response('[]', { headers: { 'content-type': 'application/json', 'x-sauve-le': new Date(Date.now() - jours * 864e5).toISOString() } }));
  }, [entrees, URL_MENUS('').slice(0, -3)]);
}
const gardees = page => page.evaluate(async () => (await (await caches.open('cantine-donnees')).keys()).map(k => decodeURIComponent(k.url).match(/date'(\d{4}-\d\d-\d\d)/)?.[1]).filter(Boolean));

test('historique : les menus plus vieux que la durée choisie sont supprimés, les autres gardés', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await semer(page, [['2026-10-19', 40], ['2026-11-23', 10]]);
  await page.reload();                                                   // 1 mois par défaut : 40 jours part, 10 jours reste
  await expect.poll(() => gardees(page)).not.toContain('2026-10-19');
  expect(await gardees(page)).toContain('2026-11-23');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('combobox', { name: 'Garder les anciens menus' }).selectOption('7');   // 1 semaine : 10 jours part aussi
  await expect.poll(() => gardees(page)).not.toContain('2026-11-23');
  await ctx.close();
});

test('historique : « Gardé » dit combien de semaines et quelle taille, « Vider » demande confirmation', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await semer(page, [['2026-11-23', 10], ['2026-11-16', 17]]);
  await page.getByRole('button', { name: 'Réglages' }).click();
  await expect(page.locator('#stock')).toHaveText(/Gardé : \d+ sem\., \d+(,\d)? (Ko|o)/);
  const avant = await gardees(page);
  expect(avant).toContain('2026-11-16');
  const vider = page.locator('#vider');
  await vider.click();
  await expect(vider).toHaveText('Confirmer : tout effacer ?');           // un seul appui n'efface rien
  expect(await gardees(page)).toEqual(avant);
  await vider.click();
  await expect.poll(() => gardees(page)).not.toContain('2026-11-16');
  await expect(vider).toHaveText('Vider l’historique');
  await ctx.close();
});

test('historique : le plafond de sécurité ne coupe plus à 12 réponses (30 semaines gardées restent)', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  const dates = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 8, 1 + i * 7)).toISOString().slice(0, 10));
  await semer(page, dates.map(d => [d, 1]));
  await page.reload();                                                   // une réponse de plus est enregistrée : c'est là que le plafond s'applique
  await expect(page.locator('.alg-sum')).toBeVisible();
  await page.waitForTimeout(500);
  expect((await gardees(page)).length).toBeGreaterThanOrEqual(30);       // l'ancien plafond de 12 en gardait 12
  await ctx.close();
});

test('historique : « Illimité » ne supprime rien par date, une durée choisie ensuite supprime', async ({ browser }) => {
  const { ctx, page } = await withSW(browser);
  await page.getByRole('button', { name: 'Réglages' }).click();
  const liste = page.getByRole('combobox', { name: 'Garder les anciens menus' });
  await expect(liste.locator('option').last()).toHaveText('Illimité');
  await expect(page.locator('#settings').getByText('jusqu’à 2 000 réponses')).toBeVisible();
  await semer(page, [['2025-01-06', 400]]);                              // enregistré il y a 400 jours
  await liste.selectOption('0');
  await page.reload();
  await page.waitForTimeout(500);
  expect(await gardees(page)).toContain('2025-01-06');                   // illimité : gardé
  await page.getByRole('button', { name: 'Réglages' }).click();
  await expect(liste).toHaveValue('0');                                  // le choix est mémorisé
  await liste.selectOption('60');
  await expect.poll(() => gardees(page)).not.toContain('2025-01-06');    // 2 mois : 400 jours, supprimé
  await ctx.close();
});
