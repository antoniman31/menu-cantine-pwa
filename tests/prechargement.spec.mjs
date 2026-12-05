import { test, expect } from '@playwright/test';
import { fakeApi, NOW } from './helpers.mjs';

// Requêtes « menus » par date de début de semaine.
const debuts = reqs => reqs.map(u => decodeURIComponent(u).match(/datemenu>=date'([\d-]+)'/)?.[1]).filter(Boolean);

test('préchargement : les deux semaines à venir sont demandées après l’ouverture, une seule fois chacune', async ({ page }) => {
  const reqs = [];
  page.on('request', r => { if (r.url().includes('/menus/')) reqs.push(r.url()); });
  await page.clock.setFixedTime(NOW);
  await fakeApi(page);
  await page.goto('./');
  await expect(page.locator('.day.today')).toBeVisible();
  await expect.poll(() => debuts(reqs).sort()).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);   // semaine affichée + 2 à venir
  await page.locator('#next').click();                                                                 // déjà préchargée : pas de nouvelle requête
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await page.waitForTimeout(300);
  expect(debuts(reqs).filter(d => d === '2026-12-07')).toHaveLength(1);
});

test('préchargement : un échec du réseau sur les semaines à venir ne gâte pas l’affichage', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await fakeApi(page);
  let coupees = 0;
  await page.route(u => /menus\/exports.*/.test(u.href) && />=date'2026-12-(07|14)'/.test(decodeURIComponent(u.href)), r => { coupees++; return r.abort(); });   // semaines du 7 déc. et après : le réseau échoue
  await page.goto('./');
  await expect(page.locator('.day.today h2')).toContainText(/jeudi 3 décembre/i);
  await expect(page.locator('.retry')).toHaveCount(0);
  await expect(page.locator('main .msg')).toHaveCount(0);
  await expect.poll(() => coupees).toBeGreaterThan(0);                  // le préchargement a bien été tenté, et a bien échoué
});
