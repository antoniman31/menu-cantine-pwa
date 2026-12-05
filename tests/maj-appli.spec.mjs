import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Mise à jour de l'appli : le service worker est bloqué dans les tests (il contournerait la fausse API) ;
// on simule donc, avant le chargement, une page déjà contrôlée par un service worker et un registre qui répond.
const simuler = (page, { controlee = true, update = async () => {} } = {}) => page.addInitScript(({ controlee, update }) => {
  const sw = navigator.serviceWorker;
  Object.defineProperty(sw, 'controller', { get: () => controlee ? {} : null });
  const reg = { installing: null, waiting: null, update: eval('(' + update + ')').bind(null, null) };
  window.__reg = reg;
  sw.getRegistration = async () => reg;
  sessionStorage.setItem('chargements', String(Number(sessionStorage.getItem('chargements') || 0) + 1));
}, { controlee, update: update.toString() });
// Pendant un rechargement le contexte disparaît : on relit au tour suivant plutôt que d'échouer.
const chargements = page => page.evaluate(() => Number(sessionStorage.getItem('chargements'))).catch(() => 0);

test('une nouvelle version qui prend la main recharge la page une fois', async ({ page }) => {
  await simuler(page);
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  expect(await chargements(page)).toBe(1);
  // En différé : le rechargement détruit le contexte, l'appel ne doit pas encore être en cours.
  await page.evaluate(() => { setTimeout(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')), 0); });
  await expect.poll(() => chargements(page)).toBe(2);
});

test('première installation : la prise de contrôle initiale ne recharge pas', async ({ page }) => {
  await simuler(page, { controlee: false });
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await page.waitForTimeout(500);
  expect(await chargements(page)).toBe(1);
});

test('recherche avec du texte saisi : le rechargement attend la fermeture du volet', async ({ page }) => {
  await simuler(page);
  await open(page);
  await page.locator('#open-search').click();
  await page.locator('#q').fill('tarte');
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await page.waitForTimeout(500);
  expect(await chargements(page)).toBe(1);
  await expect(page.locator('#q')).toHaveValue('tarte');
  await page.locator('#search [data-close]').click();
  await expect.poll(() => chargements(page)).toBe(2);
});

test('retour au premier plan : l’appli redemande sw.js', async ({ page }) => {
  await simuler(page, { update: async () => { window.__appels = (window.__appels || 0) + 1; } });
  await open(page);
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => page.evaluate(() => window.__appels || 0)).toBe(1);
});

test('Réglages : « Mettre à jour l’appli » dit « à jour » quand rien de nouveau', async ({ page }) => {
  await simuler(page);
  await open(page);
  await page.locator('#open-settings').click();
  await page.locator('#maj-app').click();
  await expect(page.locator('#maj-app-msg')).toHaveText(/^Appli à jour \(.+\)\.$/);
  expect((await page.locator('#maj-app').boundingBox()).height).toBeGreaterThanOrEqual(48);
});

test('Réglages : nouvelle version trouvée, le message le dit', async ({ page }) => {
  await simuler(page, { update: async () => { window.__reg.installing = {}; } });
  await open(page);
  await page.locator('#open-settings').click();
  await page.locator('#maj-app').click();
  await expect(page.locator('#maj-app-msg')).toHaveText('Nouvelle version trouvée, rechargement…');
});

test('Réglages : échec réseau, le message dit quoi faire', async ({ page }) => {
  await simuler(page, { update: async () => { throw new Error('réseau'); } });
  await open(page);
  await page.locator('#open-settings').click();
  await page.locator('#maj-app').click();
  await expect(page.locator('#maj-app-msg')).toHaveText('Impossible de vérifier : réseau indisponible. Réessaie.');
});
