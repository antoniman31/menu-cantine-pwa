import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Barre du haut (maquette 4 + 1 du 05/12/2026) : bande rouge d'une rangée, panneau blanc dessous (public, J/S),
// puis libellé de semaine et flèches de part et d'autre des jours.
const rect = (page, sel) => page.locator(sel).first().evaluate(e => e.getBoundingClientRect().toJSON());

test('barre : bande rouge d’une rangée, panneau blanc dessous (bordé de rouge), public et J/S dedans', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  const [h, p, pub, js, theme] = await Promise.all(['header', '.panneau', '.ctrl .pub', '#vue-btn', 'header #theme-btn'].map(s => rect(page, s)));
  expect(Math.abs(p.top - h.bottom)).toBeLessThan(2);           // le panneau commence sous la bande
  expect(await page.locator('.zone-ctrl').evaluate(e => getComputedStyle(e).backgroundImage)).toContain('rgb(193, 0, 10)');   // et le rouge déborde de chaque côté de son haut
  expect(pub.top).toBeGreaterThanOrEqual(p.top);                // public et J/S sont dans le panneau, plus dans la bande
  expect(js.top).toBeGreaterThanOrEqual(p.top);
  expect(Math.abs(pub.top - js.top)).toBeLessThan(2);           // sur une même ligne à 384 px
  expect(theme.bottom).toBeLessThanOrEqual(h.bottom);            // la bande ne garde que le titre et les boutons
  expect(await page.locator('header').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(193, 0, 10)');
  expect(await page.locator('.panneau').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)');
});

test('vue jour : libellé de semaine sur une ligne, flèches de part et d’autre des cinq jours', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await expect(page.locator('#semnum')).toHaveText('Semaine 49');
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  const [n, w] = await Promise.all(['#semnum', '#week'].map(s => rect(page, s)));
  expect(n.right).toBeLessThanOrEqual(w.left + 1);              // une seule ligne : « Semaine 49 · 30 nov. – 4 déc. » (le point est dessiné en CSS)
  expect(Math.abs(n.bottom - w.bottom)).toBeLessThan(8);
  const [lab, prev, next, days] = await Promise.all(['.wk-label', '#prev', '#next', '#days'].map(s => rect(page, s)));
  expect(lab.bottom).toBeLessThanOrEqual(days.top + 1);         // libellé au-dessus des jours
  expect(Math.abs(prev.top + prev.height / 2 - (days.top + days.height / 2))).toBeLessThan(6);   // même rangée
  expect(prev.right).toBeLessThanOrEqual(days.left + 1);
  expect(next.left).toBeGreaterThanOrEqual(days.right - 1);
  expect(prev.width).toBeGreaterThanOrEqual(48);
  expect(next.width).toBeGreaterThanOrEqual(48);
  const tabs = await page.locator('.days [role=tab]').evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
  for (const w of tabs) expect(w).toBeGreaterThanOrEqual(48);   // zone tactile des jours : 48 px de large
});

test('vue semaine : sans jours, le libellé prend leur place entre les flèches', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();
  const [lab, prev, next] = await Promise.all(['.wk-label', '#prev', '#next'].map(s => rect(page, s)));
  expect(lab.left).toBeGreaterThanOrEqual(prev.right - 1);
  expect(lab.right).toBeLessThanOrEqual(next.left + 1);
  expect(Math.abs(lab.top + lab.height / 2 - (prev.top + prev.height / 2))).toBeLessThan(6);
});

test('texte à 200 % : les flèches passent à côté du libellé, les jours prennent toute la largeur sans déborder', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const [lab, prev, next, days] = await Promise.all(['.wk-label', '#prev', '#next', '#days'].map(s => rect(page, s)));
  expect(prev.right).toBeLessThanOrEqual(lab.left + 1);         // flèches de part et d'autre du libellé
  expect(next.left).toBeGreaterThanOrEqual(lab.right - 1);
  expect(days.top).toBeGreaterThanOrEqual(prev.bottom - 1);     // jours en dessous, sur toute la largeur
  const t = await page.locator('.days [role=tab]').evaluateAll(els => els.map(e => ({ w: e.getBoundingClientRect().width, debord: e.scrollWidth > e.clientWidth + 0.5 })));
  for (const j of t) { expect(j.w).toBeGreaterThanOrEqual(48); expect(j.debord).toBe(false); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('écran étroit (360 px) : jours sous les flèches pour garder 48 px de zone tactile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  const tabs = await page.locator('.days [role=tab]').evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
  for (const w of tabs) expect(w).toBeGreaterThanOrEqual(48);
});

test('défilement : la barre des semaines reste collée, juste sous la bande rouge', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await page.addStyleTag({ content: 'main { padding-bottom: 1500px !important; }' });   // de quoi défiler, même si la fiche tient à l'écran
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(() => rect(page, '.weeknav').then(r => Math.round(r.top))).toBeLessThan(60);   // montée sous la bande (64 px)
  expect((await rect(page, '#prev')).top).toBeGreaterThanOrEqual((await rect(page, 'header')).bottom - 1);
});
