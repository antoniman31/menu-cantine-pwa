import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

test('en-tête : titre « Menu Cantine » et sous-titre « Toulouse » en dessous', async ({ page }) => {
  await open(page);
  await expect(page.locator('header h1')).toHaveText('Menu Cantine');
  await expect(page.locator('header .sous-titre')).toHaveText('Toulouse');
  const [h, s] = await page.evaluate(() => ['h1', '.sous-titre'].map(q => document.querySelector('header ' + q).getBoundingClientRect().toJSON()));
  expect(s.top).toBeGreaterThanOrEqual(h.bottom - 1);
  expect(Math.abs(s.left - h.left)).toBeLessThan(1);
});

test('public : le choix coché affiche l’icône « check », mémorisé et appliqué', async ({ page }) => {
  await open(page);
  const grp = page.getByRole('radiogroup', { name: 'Public' });
  await expect(grp.locator('label:has(:checked) svg')).toBeVisible();
  await expect(grp.locator('label:not(:has(:checked)) svg')).toBeHidden();
  await grp.getByRole('radio', { name: 'Primaire' }).check();
  await expect(grp.locator('label:has(:checked)')).toHaveText('Primaire');
  await expect(grp.locator('svg:visible')).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pop'))).toBe('.Primaire');
  await page.reload();
  await expect(grp.getByRole('radio', { name: 'Primaire' })).toBeChecked();
});

// Règle « Design » : icônes Material Symbols (Rounded) embarquées, jamais autre chose. Chaque tracé SVG de la page
// doit être identique à un tracé officiel de la liste (tests/icones-material.json, tiré de google/material-design-icons).
test('icônes : tous les tracés SVG de l’appli sont des Material Symbols Rounded officiels', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  const autorises = new Set(Object.values(ref));
  await open(page);
  await page.locator('.dish').first().click();                       // volet du plat : icônes d'allergène et de fermeture
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Réglages' }).click();
  const tracés = await page.evaluate(() => [...document.querySelectorAll('svg path')].map(p => p.getAttribute('d')));
  expect(tracés.length).toBeGreaterThan(5);
  expect(tracés.filter(d => !autorises.has(d))).toEqual([]);
});
