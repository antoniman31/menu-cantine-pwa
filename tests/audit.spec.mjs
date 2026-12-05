import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Défauts trouvés à l'audit du 05/12/2026 (écrans testés en clair, sombre, 200 % et sur PC).
const zoom200 = page => page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });

test('PC : le public et « J/S » restent sur la même ligne', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await expect(page.locator('.day').first()).toBeVisible();
  const [pub, bt] = await page.evaluate(() => ['.ctrl .pub', '#vue-btn'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  expect(Math.abs(pub.top - bt.top)).toBeLessThan(2);
  expect(bt.left).toBeGreaterThanOrEqual(pub.right);
});

test('200 % : le texte de chaque jour de la bande reste dans son bouton', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day').first()).toBeVisible();
  await zoom200(page);
  const debord = await page.locator('.days [role=tab]').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 0.5).map(e => e.textContent.trim()));
  expect(debord).toEqual([]);
});

test('200 % en vue semaine : le rail de date ne dépasse pas le quart de la carte', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();
  await expect(page.locator('.wk-day.today')).toBeVisible();
  await zoom200(page);
  const [rail, carte] = await page.evaluate(() => [document.querySelector('.wk-day.today .wk-rail'), document.querySelector('.wk-day.today')].map(e => e.getBoundingClientRect().width));
  expect(rail).toBeLessThanOrEqual(carte * 0.25);
});

test('recherche : la croix d’effacement est au texte neutre (visible), pas le bleu de Chromium', async ({ page }) => {
  await open(page);
  await page.locator('#open-search').click();
  await page.locator('#q').fill('tarte');
  const b = await page.locator('#q').boundingBox();
  const png = (await page.screenshot({ clip: { x: b.x + b.width - 44, y: b.y, width: 40, height: b.height } })).toString('base64');
  // La croix n'apparaît que champ focalisé ; elle est dans les 40 px de droite : on compte les pixels qui tranchent sur le fond (croix neutre) et les bleus (croix native).
  const n = await page.evaluate(async src => {
    const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let rouge = 0, bleu = 0; const f = [d[0], d[1], d[2]];
    for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - f[0]) > 80 && Math.abs(d[i + 1] - f[1]) > 80 && Math.abs(d[i + 2] - f[2]) > 80) rouge++; if (d[i + 2] > d[i] + 60) bleu++; }
    return { rouge, bleu };
  }, png);
  expect(n.bleu).toBe(0);
  expect(n.rouge).toBeGreaterThan(20);
});
