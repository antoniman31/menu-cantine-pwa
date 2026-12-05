import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

// Variante F du 05/12/2026 : jour choisi, public et « J/S » en jaune (texte foncé) ; public et J/S coupés en deux boutons collés (trou de 2 px).
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const style = (page, sel, props) => page.locator(sel).first().evaluate((e, p) => { const s = getComputedStyle(e); return Object.fromEntries(p.map(k => [k, s[k]])); }, props);

for (const scheme of ['light', 'dark']) {
  test(`jour choisi : jaune, texte foncé (contraste ≥ 4,5:1), trait d’aujourd’hui rouge, thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toBeVisible();
    const j = await style(page, '.days [aria-selected=true]', ['backgroundColor', 'color']);
    expect(j.backgroundColor).toBe('rgb(255, 216, 0)');
    expect(ratio(j.color, j.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    const trait = await page.locator('.days [aria-selected=true]').evaluate(e => getComputedStyle(e, '::after').backgroundColor);
    expect(trait).toBe('rgb(193, 0, 10)');
    expect(ratio(trait, 'rgb(255, 216, 0)')).toBeGreaterThanOrEqual(3);   // trait visible sur le jaune (élément graphique : 3:1)
  });
}

test('public et J/S : deux boutons collés par un trou de 2 px, coins extérieurs arrondis seulement, le choisi en jaune', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  const [m, p, jo, se] = await Promise.all(['.pub label:nth-child(1)', '.pub label:nth-child(2)', '#vue-btn [data-v=jour]', '#vue-btn [data-v=semaine]'].map(s => page.locator(s).evaluate(e => ({ r: e.getBoundingClientRect().toJSON(), s: getComputedStyle(e) && ['borderTopLeftRadius', 'borderTopRightRadius'].map(k => getComputedStyle(e)[k]) }))));
  expect(Math.round(p.r.left - m.r.right)).toBe(2);               // public : trou de 2 px
  expect(Math.round(se.r.left - jo.r.right)).toBe(2);             // J/S : trou de 2 px
  expect(m.s).toEqual(['8px', '0px']); expect(p.s).toEqual(['0px', '8px']);
  expect(jo.s).toEqual(['8px', '0px']); expect(se.s).toEqual(['0px', '8px']);
  expect((await style(page, '.pub label:has(:checked)', ['backgroundColor'])).backgroundColor).toBe('rgb(255, 216, 0)');
  expect((await style(page, '#vue-btn .on', ['backgroundColor'])).backgroundColor).toBe('rgb(255, 216, 0)');
  expect((await style(page, '#vue-btn [data-v=semaine]', ['backgroundColor'])).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect((await style(page, '#vue-btn .sep', ['display'])).display).toBe('none');   // plus de barre oblique dessinée
});

test('J/S : un seul bouton qui bascule, la moitié choisie suit la vue, 48 px de haut, nom accessible inchangé', async ({ page }) => {
  await open(page);
  const b = page.getByRole('button', { name: 'Vue semaine (J/S)' });
  await expect(b).toHaveText('J/S');
  expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  expect((await style(page, '#vue-btn [data-v=semaine]', ['backgroundColor'])).backgroundColor).toBe('rgb(255, 216, 0)');
  expect((await style(page, '#vue-btn [data-v=jour]', ['backgroundColor'])).backgroundColor).toBe('rgba(0, 0, 0, 0)');
});
