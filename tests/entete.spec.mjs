import { test, expect } from '@playwright/test';
import { open, NOW } from './helpers.mjs';

test('en-tête : titre « Menu Cantine » et sous-titre « Toulouse » en dessous', async ({ page }) => {
  await open(page);
  await expect(page.locator('header h1')).toHaveText('Menu Cantine');
  await expect(page.locator('header .sous-titre')).toHaveText('Toulouse');
  const [h, s] = await page.evaluate(() => ['h1', '.sous-titre'].map(q => document.querySelector('header ' + q).getBoundingClientRect().toJSON()));
  expect(s.top).toBeGreaterThanOrEqual(h.bottom - 1);
  expect(Math.abs(s.left - h.left)).toBeLessThan(1);
});

test('public : le choix est en jaune (panneau blanc), sans icône, mémorisé et appliqué', async ({ page }) => {
  await open(page);
  const grp = page.getByRole('radiogroup', { name: 'Public' });
  await expect(grp.locator('svg')).toHaveCount(0);
  const fond = l => l.evaluate(e => getComputedStyle(e).backgroundColor);
  const [on, off] = [await fond(grp.locator('label:has(:checked)')), await fond(grp.locator('label:not(:has(:checked))'))];
  expect(on).toBe('rgb(255, 216, 0)');
  expect(off).not.toBe(on);
  await grp.getByRole('radio', { name: 'Primaire' }).check();
  await expect(grp.locator('label:has(:checked)')).toHaveText('Primaire');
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

test('bouton thème à gauche de Réglages : une icône qui suit les 3 états, un appui passe au suivant', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page);
  const btn = page.locator('header #theme-btn');
  const gear = page.getByRole('button', { name: 'Réglages' });
  const [b, g] = [await btn.boundingBox(), await gear.boundingBox()];
  expect(b.x + b.width).toBeLessThanOrEqual(g.x + 1);          // juste à gauche des réglages
  expect(Math.abs(b.y - g.y)).toBeLessThan(1);
  expect(b.width).toBeGreaterThanOrEqual(48);
  expect(b.height).toBeGreaterThanOrEqual(48);
  const trace = () => btn.locator('path').getAttribute('d');
  await expect(btn).toHaveAccessibleName('Thème : Système');
  expect(await trace()).toBe(ref.brightness_auto);
  await btn.click();
  await expect(btn).toHaveAccessibleName('Thème : Clair');
  expect(await trace()).toBe(ref.light_mode);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await btn.click();
  await expect(btn).toHaveAccessibleName('Thème : Sombre');
  expect(await trace()).toBe(ref.dark_mode);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#status')).toHaveText('Thème : Sombre');
  await page.reload();                                          // mémorisé
  await expect(page.locator('header #theme-btn')).toHaveAccessibleName('Thème : Sombre');
  await page.locator('header #theme-btn').click();              // retour à Système
  await expect(page.locator('header #theme-btn')).toHaveAccessibleName('Thème : Système');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('bouton thème et Réglages restent d’accord', async ({ page }) => {
  await open(page);
  await page.locator('header #theme-btn').click();              // Clair
  await page.getByRole('button', { name: 'Réglages' }).click();
  await expect(page.getByRole('radio', { name: 'Clair' })).toBeChecked();
  await page.getByRole('radio', { name: 'Sombre' }).check();
  await page.keyboard.press('Escape');
  await expect(page.locator('header #theme-btn')).toHaveAccessibleName('Thème : Sombre');
});

test('écran large : public et « J/S » centrés sur une même ligne, dans le panneau sous la bande rouge', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'fr-FR', serviceWorkers: 'block', viewport: { width: 1000, height: 800 } });
  const page = await ctx.newPage();
  // Date figée : les menus d'exemple datent de début décembre, la carte du jour disparaît avec la vraie date.
  await page.clock.setFixedTime(NOW);
  await (await import('./helpers.mjs')).fakeApi(page);
  await page.goto('http://localhost:4173/');
  await expect(page.locator('.day')).toBeVisible();
  const r = await page.evaluate(() => {
    const q = s => document.querySelector(s).getBoundingClientRect();
    return { titre: q('header .titre'), pub: q('.ctrl .pub'), js: q('#vue-btn'), panneau: q('.panneau'), theme: q('#theme-btn') };
  });
  expect(r.pub.top).toBeGreaterThanOrEqual(r.titre.bottom - 1);               // sous le titre : le public n'est plus dans la bande rouge
  expect(Math.abs(r.pub.top - r.js.top)).toBeLessThan(2);                      // même ligne
  const milieu = (r.pub.left + r.js.right) / 2;
  expect(Math.abs(milieu - 500)).toBeLessThan(2);                              // centrés
  expect(r.panneau.top).toBeLessThan(r.theme.bottom + 40);                     // le panneau chevauche le bas de la bande rouge
  await ctx.close();
});

test('icône de l’appli à gauche du titre, décorative et locale', async ({ page }) => {
  const externes = [];
  page.on('request', r => { if (!r.url().startsWith('http://localhost')) externes.push(r.url()); });
  await open(page);
  const img = page.locator('header img.logo-app');
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute('alt', '');
  expect(await img.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);   // l'image se charge vraiment
  const [i, h] = [await img.boundingBox(), await page.locator('header h1').boundingBox()];
  expect(i.x + i.width).toBeLessThanOrEqual(h.x + 1);                   // à gauche du titre
  expect(i.width).toBeGreaterThanOrEqual(40);
  expect(await img.getAttribute('src')).toBe('icon-192.png');           // celle de l'appli, déjà en cache hors ligne
  expect(externes.filter(u => /icon/.test(u))).toEqual([]);
});

// « Toulouse » prend le jaune occitan des couverts de l'icône (#FFD800, drapeau de l'Occitanie). Sur le rouge de l'en-tête (#C1000A),
// il fait plus de 4,5:1 : plus aucune dérogation de contraste dans l'appli (l'ancien jaune #FFD100 sur #D52B1E n'en faisait que 3,4).
test('« Toulouse » a le même jaune que les couverts de l’icône, au contraste AA ; aucune dérogation de contraste', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async () => {
    const img = document.querySelector('header img.logo-app');
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, n = {};
    for (let i = 0; i < d.length; i += 4) { const k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; n[k] = (n[k] || 0) + 1; }
    const [fond, jaune] = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
    const L = s => s.split(',').map(Number).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [h, l] = [L(jaune), L(fond)].sort((a, b) => b - a);
    const st = document.querySelector('header .sous-titre');
    return { fond, jaune, css: getComputedStyle(st).color.match(/\d+/g).slice(0, 3).join(','), ratio: (h + 0.05) / (l + 0.05),
      derogations: document.querySelectorAll('[data-derogation]').length };
  });
  expect(r.fond).toBe('193,0,10');       // rouge de l'icône = rouge de l'appli
  expect(r.jaune).toBe('255,216,0');
  expect(r.css).toBe(r.jaune);
  expect(r.ratio).toBeGreaterThanOrEqual(4.5);
  expect(r.derogations).toBe(0);
});
