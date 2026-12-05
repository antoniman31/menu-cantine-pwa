import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Barre du haut au défilement (maquette B2 du 05/12/2026) : la bande rouge reste collée, la barre des semaines se cale dessous
// avec ses flèches et ses jours ; public, J/S et libellé de semaine partent avec le défilement. Aucune taille ne change : rien ne saute.
const rect = (page, sel) => page.locator(sel).first().evaluate(e => e.getBoundingClientRect().toJSON());
async function ouvrirDefilable(page, vue) {
  await open(page);
  await expect(page.locator('.day, .wk-day').first()).toBeVisible();
  if (vue === 'semaine') await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();
  await page.addStyleTag({ content: 'main { padding-bottom: 1500px !important; }' });   // de quoi défiler, même si la fiche tient à l'écran
}

test('au défilement : bande rouge collée en haut, flèches et jours juste dessous, public et libellé de semaine disparus', async ({ page }) => {
  await ouvrirDefilable(page);
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect.poll(async () => Math.round((await rect(page, '.weeknav')).top)).toBeLessThan(60);   // la barre est montée sous la bande
  const [h, prev, jours, pub, lab] = await Promise.all(['header', '#prev', '#days', '.ctrl .pub', '#week'].map(s => rect(page, s)));
  expect(h.top).toBe(0);
  expect(prev.top).toBeGreaterThanOrEqual(h.bottom - 1);        // flèches et jours visibles juste sous la bande
  expect(prev.top).toBeLessThanOrEqual(h.bottom + 12);
  expect(jours.top).toBeGreaterThanOrEqual(h.bottom - 1);
  expect(pub.bottom).toBeLessThanOrEqual(h.bottom + 1);         // public et J/S sont partis sous la bande
  expect(lab.bottom).toBeLessThanOrEqual(h.bottom + 1);         // libellé de semaine caché sous la bande
  await expect(page.getByRole('button', { name: 'Réglages' })).toBeInViewport();   // titre, recherche et Réglages restent à portée
  await expect(page.getByRole('button', { name: 'Chercher un plat' })).toBeInViewport();
});

test('retour en haut : public, J/S et libellé de semaine sont de nouveau visibles', async ({ page }) => {
  await ouvrirDefilable(page);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.ctrl .pub')).toBeInViewport({ ratio: 1 });
  const [h, lab, pub] = await Promise.all(['header', '#week', '.ctrl .pub'].map(s => rect(page, s)));
  expect(pub.top).toBeGreaterThanOrEqual(h.bottom - 1);
  expect(lab.top).toBeGreaterThanOrEqual(pub.bottom - 1);
});

test('défilement : aucune hauteur ne change (rien ne saute)', async ({ page }) => {
  await ouvrirDefilable(page);
  const mesure = () => page.evaluate(() => [document.querySelector('header').offsetHeight, document.querySelector('.weeknav').offsetHeight, document.documentElement.scrollHeight]);
  const avant = await mesure();
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(200);
  expect(await mesure()).toEqual(avant);
});

test('vue semaine : au défilement, flèches et libellé restent juste sous la bande', async ({ page }) => {
  await ouvrirDefilable(page, 'semaine');
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(async () => Math.round((await rect(page, '#prev')).top)).toBeLessThan(90);
  const [h, prev, lab] = await Promise.all(['header', '#prev', '#week'].map(s => rect(page, s)));
  expect(h.top).toBe(0);                                        // la bande est collée
  expect(prev.top).toBeGreaterThanOrEqual(h.bottom - 1);
  expect(lab.top).toBeGreaterThanOrEqual(h.bottom - 1);         // en vue semaine, le libellé est dans la rangée des flèches : il reste
});

test('texte à 200 % : la bande ne colle plus, seule la barre des semaines colle', async ({ page }) => {
  await ouvrirDefilable(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect.poll(() => page.locator('header').evaluate(h => getComputedStyle(h).position)).toBe('static');
  await page.evaluate(() => window.scrollTo(0, 800));
  await expect.poll(async () => (await rect(page, 'header')).bottom).toBeLessThan(0);   // la bande est partie
  const [prev, jours] = await Promise.all(['#prev', '#days'].map(s => rect(page, s)));
  expect(prev.top).toBeGreaterThanOrEqual(0);                   // flèches et jours restent visibles en haut
  expect(prev.top).toBeLessThan(30);
  expect(jours.bottom).toBeLessThan(400);
});

test('écran en paysage (bas) : la bande ne colle pas, elle prendrait trop de hauteur', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 360 });
  await ouvrirDefilable(page);
  await expect.poll(() => page.locator('header').evaluate(h => getComputedStyle(h).position)).toBe('static');
  await page.setViewportSize({ width: 384, height: 832 });       // retour en portrait : elle recolle
  await expect.poll(() => page.locator('header').evaluate(h => getComputedStyle(h).position)).toBe('sticky');
});
