import { test, expect } from '@playwright/test';
import { open, pickDay } from './helpers.mjs';

test('vue jour : titre de la fiche masqué à l’œil mais présent, aucune étiquette', async ({ page }) => {
  await open(page);
  const h = page.locator('.day h2');
  await expect(h).toHaveText(/jeudi 3 décembre, aujourd.hui/i);          // lu par le lecteur d'écran
  const b = await h.boundingBox();
  expect(b.width).toBeLessThanOrEqual(2);                                // mais invisible
  expect(b.height).toBeLessThanOrEqual(2);
  await expect(page.locator('.day .badge')).toHaveCount(0);
});

test('bande des jours : un trait sous aujourd’hui seulement, rouge (sur fond blanc comme sur le jaune du jour choisi), pas un rond', async ({ page }) => {
  await open(page);
  const marque = () => page.locator('.days [role=tab]').evaluateAll(els => els.map(e => { const s = getComputedStyle(e, '::after'); return { j: e.getAttribute('aria-label').slice(0, 10), pseudo: s.content !== 'none', fond: s.backgroundColor, rayon: s.borderTopLeftRadius }; }));
  let m = await marque();
  expect(m.filter(x => x.pseudo).map(x => x.j)).toEqual(['jeudi 3 dé']);   // un seul jour porte le trait
  expect(m.find(x => x.pseudo).fond).toBe('rgb(193, 0, 10)');              // jeudi est choisi (fond jaune) : trait rouge
  expect(parseFloat(m.find(x => x.pseudo).rayon)).toBeLessThan(10);         // coins arrondis, pas un rond
  await pickDay(page, /vendredi 4/);
  m = await marque();
  expect(m.find(x => x.pseudo).fond).toBe('rgb(193, 0, 10)');              // jeudi n'est plus choisi (fond blanc) : trait rouge aussi
});
