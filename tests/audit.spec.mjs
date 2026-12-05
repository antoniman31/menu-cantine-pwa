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

test('200 % : le pied n’est plus épinglé (il cacherait le plat) ; à taille normale il l’est', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();
  await expect(page.locator('.foot')).not.toHaveClass(/libre/);
  expect(await page.locator('.foot').evaluate(e => getComputedStyle(e).position)).toBe('sticky');
  await zoom200(page);
  await expect(page.locator('.foot')).toHaveClass(/libre/);
  expect(await page.locator('.foot').evaluate(e => getComputedStyle(e).position)).toBe('static');
});

test('200 % en vue semaine : le rail de date ne dépasse pas le quart de la carte', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();
  await expect(page.locator('.wk-day.today')).toBeVisible();
  await zoom200(page);
  const [rail, carte] = await page.evaluate(() => [document.querySelector('.wk-day.today .wk-rail'), document.querySelector('.wk-day.today')].map(e => e.getBoundingClientRect().width));
  expect(rail).toBeLessThanOrEqual(carte * 0.25);
});

test('recherche : la croix d’effacement est à la couleur d’accent, pas le bleu de Chromium', async ({ page }) => {
  await open(page);
  await page.locator('#open-search').click();
  await page.locator('#q').fill('tarte');
  const b = await page.locator('#q').boundingBox();
  const png = (await page.screenshot({ clip: { x: b.x + b.width - 44, y: b.y, width: 40, height: b.height } })).toString('base64');
  // La croix n'apparaît que champ focalisé ; elle est dans les 40 px de droite : on compte les pixels rouges (accent) et bleus (croix native).
  const n = await page.evaluate(async src => {
    const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let rouge = 0, bleu = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i] > 150 && d[i + 1] < 60 && d[i + 2] < 60) rouge++; if (d[i + 2] > d[i] + 60) bleu++; }
    return { rouge, bleu };
  }, png);
  expect(n.bleu).toBe(0);
  expect(n.rouge).toBeGreaterThan(20);
});
