import { test, expect } from '@playwright/test';
import { open, pickDay } from './helpers.mjs';

test('numéro de semaine ISO au-dessus des dates : 49, puis 48, 50, 53 et 1 au changement d’année', async ({ page }) => {
  await open(page);                                              // jeudi 3/12/2026
  await expect(page.locator('#semnum')).toHaveText('Semaine 49');
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  const [n, w] = await page.evaluate(() => ['#semnum', '#week'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  expect(n.bottom).toBeLessThanOrEqual(w.top + 1);               // au-dessus, pas à côté
  await page.locator('#prev').click();
  await expect(page.locator('#semnum')).toHaveText('Semaine 48');
  for (let i = 0; i < 6; i++) await page.locator('#next').click();   // 30 nov. + 5 semaines = 28 déc. (53), puis 4 janv. 2027
  await expect(page.locator('#week')).toHaveText('4 janv. – 8 janv.');
  await expect(page.locator('#semnum')).toHaveText('Semaine 1');
  await page.locator('#prev').click();
  await expect(page.locator('#week')).toHaveText('28 déc. – 1 janv.');
  await expect(page.locator('#semnum')).toHaveText('Semaine 53');   // 2026 compte 53 semaines ISO
});

test('numéro de semaine : la ligne des flèches garde ses 48 px', async ({ page }) => {
  await open(page);
  const h = await page.locator('#weeknav .row').evaluate(r => r.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(48);
  expect(h).toBeLessThanOrEqual(56);
});

test('« Aujourd’hui » : caché sur le jour courant, visible quand on s’éloigne, ramène au jour courant', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  await open(page);
  const btn = page.locator('#retour');
  await expect(btn).toBeHidden();
  await page.locator('#next').click();                            // autre semaine
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText('Aujourd’hui');
  await expect(btn).toHaveAccessibleName('Revenir à aujourd’hui');   // contient le texte visible
  expect(await btn.locator('path').getAttribute('d')).toBe(ref.today);
  const [b, pied] = [await btn.boundingBox(), await page.locator('.foot').boundingBox().catch(() => null)];
  expect(b.height).toBeGreaterThanOrEqual(48);
  expect(b.y + b.height).toBeLessThanOrEqual(832);
  if (pied) expect(b.y + b.height).toBeLessThanOrEqual(pied.y + 1);   // ne recouvre pas les allergènes du pied
  await btn.click();
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/jeudi 3/);
  await expect(btn).toBeHidden();
  await expect(page.getByRole('tab', { selected: true })).toBeFocused();   // le focus ne se perd pas
});

test('« Aujourd’hui » : aussi quand on change de jour dans la semaine en cours', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/jeudi 3/);
  await expect(page.locator('#retour')).toBeHidden();
});

test('« Aujourd’hui » : le week-end, la vue d’ouverture (semaine suivante) compte comme « aujourd’hui »', async ({ page }) => {
  await open(page, { now: '2026-12-05T10:00:00+01:00' });          // samedi
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(page.locator('#retour')).toBeHidden();
  await page.locator('#next').click();
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
});
