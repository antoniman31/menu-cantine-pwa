import { test, expect } from '@playwright/test';
import { open, fakeApi, NOW, contrastFailures } from './helpers.mjs';

// Jeudi 3/12 (Maternelle) dans la fausse API : tarte (entrée), rôti et gratin veggie (deux plats),
// haricots verts (légumes), baguette (pain), fruit frais (goûter).

test('plat en vedette : encadré « Plat · midi », deux plats empilés, légumes en « + … »', async ({ page }) => {
  await open(page);
  const f = page.locator('.feature');
  await expect(f.locator('.feature-title')).toHaveText('Plat · midi');
  const mains = f.locator('.dish.main');
  await expect(mains).toHaveCount(2);
  await expect(mains.nth(0)).toContainText('Roti de veau');
  await expect(mains.nth(1)).toContainText('Gratin de pates veggie');
  const [a, b] = await mains.evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(b.top).toBeGreaterThanOrEqual(a.bottom - 1);   // empilés, pas côte à côte
  await expect(f.locator('.dish.side')).toHaveText(/^\+ Haricots verts/);
});

test('entrée, laitage, dessert et pain en tuiles sur deux colonnes', async ({ page }) => {
  await open(page);
  const tiles = page.locator('.tiles .dish');
  await expect(tiles).toHaveCount(2);
  await expect(tiles.nth(0)).toContainText('Entrée');
  await expect(tiles.nth(0)).toContainText('Tarte au fromage');
  await expect(tiles.nth(1)).toContainText('Pain');
  const [a, b] = await tiles.evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(Math.abs(a.top - b.top)).toBeLessThan(1);
  expect(b.left).toBeGreaterThan(a.left);
});

test('allergènes du midi : une ligne qui n’apparaît qu’une fois la composition chargée', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toHaveText('Allergènes du midi : Œuf, Lait, Gluten');
});

test('sans composition, pas de ligne d’allergènes du midi (rien ne laisse croire « aucun allergène »)', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await fakeApi(page);
  await page.route('**/denrees-extrait-de-datameal/**', r => r.abort());
  await page.goto('./');
  await expect(page.locator('.feature')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator('.alg-sum')).toBeHidden();
});

test('goûter en bas de la carte, après le midi', async ({ page }) => {
  await open(page);
  const order = await page.locator('.day').evaluate(d => [...d.querySelectorAll('.feature, .tiles, .meal')].map(e => e.className.split(' ')[0] + ':' + e.textContent.slice(0, 6)));
  expect(order.at(-1)).toMatch(/^meal:Goûter/);
  const iFeature = order.findIndex(x => x.startsWith('feature'));
  expect(iFeature).toBeGreaterThanOrEqual(0);
  expect(iFeature).toBeLessThan(order.length - 1);
});

test('pastille « Végétarien » déduite du libellé, indicative dans le volet', async ({ page }) => {
  await open(page);
  const veg = page.locator('.dish', { hasText: 'Gratin' }).locator('.t.v');
  await expect(veg).toHaveText('Végétarien');
  await expect(veg.locator('svg')).toHaveCount(1);
  await expect(page.locator('.dish', { hasText: 'Roti' }).locator('.t.v')).toHaveCount(0);
  await expect(page.locator('.dish', { hasText: 'Gratin' }).locator('.t.l')).toHaveText('Bio');   // la composition ne l’efface pas
  await expect(veg).toHaveCount(1);
  await page.locator('.dish', { hasText: 'Gratin' }).click();
  await expect(page.locator('#sheet').getByText('Végétarien : déduit du libellé, indicatif')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.dish', { hasText: 'Roti' }).click();
  await expect(page.locator('#sheet').getByText('Végétarien : déduit du libellé, indicatif')).toBeHidden();
});

for (const scheme of ['light', 'dark']) {
  test(`vedette et tuiles : 48 px et contraste en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.alg-sum')).toBeVisible();
    const small = await page.locator('.dish').evaluateAll(els => els.map(e => e.getBoundingClientRect()).filter(r => r.height < 48 || r.width < 48).length);
    expect(small).toBe(0);
    expect(await contrastFailures(page)).toEqual([]);
  });
}
