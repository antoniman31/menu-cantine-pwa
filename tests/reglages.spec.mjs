import { test, expect } from '@playwright/test';
import { open, pickDay } from './helpers.mjs';

const reglages = async page => {
  await page.getByRole('button', { name: 'Réglages' }).click();
  return page.getByRole('dialog', { name: 'Réglages' });
};
// La section « Allergènes à surveiller » est repliée par défaut : on la déplie avant de cocher.
async function deplier(dlg) {
  if (!(await dlg.locator('#watch-box').evaluate(d => d.open))) await dlg.locator('#watch-box > summary').click();
  await expect(dlg.locator('#watch')).toBeVisible();
}
// Fermer remonte l'historique (geste retour) : on attend la fin avant un éventuel rechargement.
async function fermer(page) {
  await page.getByRole('dialog', { name: 'Réglages' }).getByRole('button', { name: 'Fermer' }).click();
  await expect.poll(() => page.evaluate(() => history.state?.modal ?? null)).toBeNull();
}

test('volet en sections, dans l’ordre', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await expect(dlg.locator('h4')).toHaveText(['Allergènes à surveiller', 'Affichage', 'Apparence', 'Données', 'À propos']);
});

test('thème : trois boutons sur une seule ligne, de 48 px', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  const boxes = await dlg.locator('.seg .opt').evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(boxes).toHaveLength(3);
  expect(new Set(boxes.map(b => Math.round(b.top))).size).toBe(1);
  for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(48);
});

test('allergène surveillé : case cochée, choix gardé, pastilles marquées et bandeau sur la carte', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await deplier(dlg);
  await expect(dlg.locator('#watch').getByRole('checkbox')).toHaveCount(14);
  const gluten = dlg.getByRole('checkbox', { name: /^Gluten/ });
  await expect(gluten).not.toBeChecked();
  await expect(dlg.locator('#watch-count')).toBeHidden();
  await gluten.check();
  await expect(gluten).toBeChecked();
  await expect(dlg.locator('#watch-count')).toHaveText('1');
  await expect(dlg).toContainText('l’absence d’alerte ne garantit rien');
  await fermer(page);
  await expect(page.locator('.watch-alert')).toHaveText('Gluten dans 3 plats du jour');
  await expect(page.locator('.dish', { hasText: 'Baguette' }).locator('.t.hit')).toHaveText('Gluten');
  await expect(page.locator('.dish', { hasText: 'Baguette' }).locator('.t.hit svg')).toHaveCount(1);
  await expect(page.locator('.dish', { hasText: 'Tarte' }).locator('.t.a:not(.hit)')).toHaveText(['Œuf', 'Lait']);
  await page.reload();
  await expect(page.locator('.watch-alert')).toHaveText('Gluten dans 3 plats du jour');
  await page.locator('.dish', { hasText: 'Tarte' }).click();
  await expect(page.locator('#sheet .t.hit').first()).toHaveText('Gluten');
});

test('aucun plat concerné : pas de bandeau', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('surveilles', '["poisson"]'));
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();
  await expect(page.locator('.watch-alert')).toHaveCount(0);
});

test('valeur stockée invalide : ignorée sans planter', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('surveilles', '{"x":1'); } });
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('surveilles', '["gluten", 5, "<img>", "lait"]'));
  await page.reload();
  const dlg = await reglages(page);
  await expect(dlg.locator('#watch label:has(:checked) .ck-nom')).toHaveText(['Gluten', 'Lait']);
});

test('afficher le goûter : case à cocher mémorisée', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  const sw = dlg.getByRole('checkbox', { name: 'Afficher le goûter' });
  await expect(sw).toBeChecked();
  await sw.uncheck();
  await fermer(page);
  await expect(page.locator('.svc-title', { hasText: 'Goûter' })).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.feature')).toBeVisible();
  await expect(page.locator('.svc-title', { hasText: 'Goûter' })).toHaveCount(0);
});

test('pastilles bio et labels : masquées, allergènes et Végétarien gardés', async ({ page }) => {
  await open(page);
  await expect(page.locator('.t.l').first()).toBeVisible();
  const dlg = await reglages(page);
  await dlg.getByRole('checkbox', { name: 'Pastilles bio et labels' }).uncheck();
  await fermer(page);
  await expect(page.locator('main .t.l')).toHaveCount(0);
  await expect(page.locator('main .t.v')).toHaveCount(1);
  await expect(page.locator('main .t.a').first()).toBeVisible();
});

test('données : heure du chargement (Paris) et Actualiser qui recharge', async ({ page }) => {
  let n = 0;
  page.on('request', r => { if (r.url().includes('/menus/')) n++; });
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  const dlg = await reglages(page);
  await expect(dlg.locator('#maj')).toHaveText('Chargé : 3 déc., 10 h 00');
  const avant = n;
  await dlg.getByRole('button', { name: 'Actualiser' }).click();
  await expect.poll(() => n).toBeGreaterThan(avant);
  await expect(page.locator('.day')).toBeVisible();
});

test('volet : glisser la poignée vers le bas le ferme', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  const r = await dlg.locator('.grab').boundingBox();
  await dlg.locator('.grab').evaluate((el, { x, y }) => {
    const ev = (type, yy) => new PointerEvent(type, { bubbles: true, pointerType: 'touch', isPrimary: true, clientX: x, clientY: yy });
    el.dispatchEvent(ev('pointerdown', y));
    el.dispatchEvent(ev('pointerup', y + 120));
  }, { x: r.x + r.width / 2, y: r.y + r.height / 2 });
  await expect(dlg).toBeHidden();
});

test('À propos centré : titre, logo, mention et version sur l’axe du volet', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  const about = dlg.locator('#about');
  await about.scrollIntoViewIfNeeded();
  const centres = await about.evaluate(sec => {
    const axe = (r => r.left + r.width / 2)(sec.getBoundingClientRect());
    const texte = el => { const g = document.createRange(); g.selectNodeContents(el); const r = g.getBoundingClientRect(); return r.left + r.width / 2; };
    return [texte(sec.querySelector('h4')), (r => r.left + r.width / 2)(sec.querySelector('#logo-am31').getBoundingClientRect()),
      ...[...sec.querySelectorAll('.signature p')].map(texte)].map(x => Math.abs(x - axe));
  });
  expect(centres).toHaveLength(4);
  for (const d of centres) expect(d).toBeLessThan(2);
  const logo = await dlg.locator('#logo-am31').boundingBox();
  expect(logo.height).toBeGreaterThanOrEqual(48);
});

test('sélecteur d’allergènes : deux colonnes, ordre fixe, cases de 48 px, exemples du texte officiel', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await deplier(dlg);
  const cases = dlg.locator('#watch label');
  await expect(cases.locator('.ck-nom')).toHaveText(['Gluten', 'Lait', 'Œuf', 'Arachide', 'Fruits à coque', 'Poisson', 'Crustacés',
    'Mollusques', 'Soja', 'Sésame', 'Céleri', 'Moutarde', 'Sulfites', 'Lupin']);
  const r = await cases.evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  expect(Math.abs(r[0].top - r[1].top)).toBeLessThan(1);
  expect(r[1].left).toBeGreaterThan(r[0].right - 1);
  for (const b of r) expect(b.height).toBeGreaterThanOrEqual(48);
  await expect(cases.nth(0)).toContainText('blé, seigle, orge, avoine');
  await expect(cases.nth(4)).toContainText('amandes, noisettes, noix');
  await dlg.getByRole('checkbox', { name: /^Lait/ }).check();
  await expect(cases.locator('.ck-nom').nth(1)).toHaveText('Lait');   // cocher ne réordonne pas
});

test('depuis le détail d’un plat : surveiller un allergène, puis Annuler', async ({ page }) => {
  await open(page);
  await page.locator('.dish', { hasText: 'Tarte' }).click();
  const chips = page.locator('#sheet-watch button');
  await expect(chips).toHaveText(['Œuf', 'Lait', 'Gluten']);
  for (const b of await chips.evaluateAll(els => els.map(e => e.getBoundingClientRect()))) expect(b.height).toBeGreaterThanOrEqual(48);
  const gluten = page.locator('#sheet-watch').getByRole('button', { name: 'Gluten' });
  await expect(gluten).toHaveAttribute('aria-pressed', 'false');
  await gluten.click();
  await expect(gluten).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#snack')).toContainText('Gluten surveillé');
  await expect(page.locator('#sheet .ing .t.hit').first()).toHaveText('Gluten');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('surveilles'))).toBe('["gluten"]');
  await page.locator('#snack').getByRole('button', { name: 'Annuler' }).click();
  await expect(gluten).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#sheet .ing .t.hit')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('surveilles'))).toBe('[]');
  await gluten.click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.watch-alert')).toHaveText('Gluten dans 3 plats du jour');
  const dlg = await reglages(page);
  await deplier(dlg);
  await expect(dlg.getByRole('checkbox', { name: /^Gluten/ })).toBeChecked();
});

test('formes : plus aucune pilule dans Réglages, thème compris ; goûter et labels en cases à cocher', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await deplier(dlg);
  await dlg.getByRole('checkbox', { name: /^Gluten/ }).check();   // fait apparaître le compteur
  await expect(dlg.locator('#watch-count')).toBeVisible();
  const pilules = await dlg.evaluate(d => [...d.querySelectorAll('*')].filter(e => {
    const r = parseFloat(getComputedStyle(e).borderTopLeftRadius);
    return r >= 100;                                    // un rayon de pilule, quel que soit l'élément
  }).map(e => e.tagName + '.' + e.className + '#' + e.id));
  expect(pilules).toEqual([]);
  // Goûter et labels sont des cases à cocher natives, comme les allergènes (plus d'interrupteurs).
  await expect(dlg.locator('input[role=switch]')).toHaveCount(0);
  for (const nom of ['Afficher le goûter', 'Pastilles bio et labels']) {
    const c = dlg.getByRole('checkbox', { name: nom });
    await expect(c).toHaveAttribute('type', 'checkbox');
    const r = await c.evaluate(e => { const b = e.closest('label').getBoundingClientRect(); return { h: b.height, appearance: getComputedStyle(e).appearance }; });
    expect(r.h).toBeGreaterThanOrEqual(48);
    expect(r.appearance).not.toBe('none');   // case native, pas redessinée
  }
});

test('allergènes à surveiller : section repliée par défaut avec chevron et compteur, état mémorisé', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('surveilles', '["gluten","lait"]'); } });
  await open(page);
  const dlg = await reglages(page);
  const tete = dlg.locator('#watch-box > summary');
  await expect(tete).toBeVisible();
  expect((await tete.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await expect(dlg.locator('#watch')).toBeHidden();                   // repliée : les 14 cases ne prennent pas de place
  await expect(dlg.locator('#watch-count')).toHaveText('2');          // mais le compteur reste lisible
  await expect(tete.locator('svg')).toHaveCount(1);                   // chevron Material (expand_more)
  await tete.click();
  await expect(dlg.locator('#watch')).toBeVisible();
  const ouvert = await tete.locator('svg').evaluate(s => getComputedStyle(s).transform);
  expect(ouvert).not.toBe('none');                                    // chevron retourné quand c'est ouvert
  await fermer(page);
  await page.reload();
  const dlg2 = await reglages(page);
  await expect(dlg2.locator('#watch')).toBeVisible();                 // l'état ouvert est gardé
  await dlg2.locator('#watch-box > summary').click();
  await expect(dlg2.locator('#watch')).toBeHidden();
  await fermer(page);
  await page.reload();
  await expect(await (await reglages(page)).locator('#watch')).toBeHidden();
});

test('allergènes à surveiller : au clavier, Entrée déplie et replie', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await dlg.locator('#watch-box > summary').focus();
  await page.keyboard.press('Enter');
  await expect(dlg.locator('#watch')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(dlg.locator('#watch')).toBeHidden();
});

test('historique : liste « Garder les anciens menus », 1 mois par défaut, choix gardé, flèche Material', async ({ page }) => {
  const ref = JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
  await open(page);
  const dlg = await reglages(page);
  const sel = dlg.getByRole('combobox', { name: 'Garder les anciens menus' });
  await expect(sel.locator('option')).toHaveText(['1 semaine', '2 semaines', '3 semaines', '1 mois', '2 mois', 'Illimité']);
  await expect(sel).toHaveValue('30');
  expect((await sel.boundingBox()).height).toBeGreaterThanOrEqual(48);
  expect(await sel.evaluate(e => getComputedStyle(e).appearance)).toBe('none');             // pas la flèche du navigateur
  expect(await dlg.locator('.sel-wrap svg path').getAttribute('d')).toBe(ref.expand_more);   // la flèche Material
  await sel.selectOption('14');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('historique'))).toBe('14');
  await fermer(page);
  await page.reload();
  await expect((await reglages(page)).getByRole('combobox', { name: 'Garder les anciens menus' })).toHaveValue('14');
});

test('historique : valeur stockée invalide ignorée (retour à 1 mois)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('historique', '9999'));
  await open(page);
  await expect((await reglages(page)).getByRole('combobox', { name: 'Garder les anciens menus' })).toHaveValue('30');
});

// Antoni : « Chargé » et « Gardé » tenaient sur 2 lignes à côté de leur bouton (mesuré à 384 px) ; une ligne suffit.
test('Réglages › Données : les lignes « Chargé » et « Gardé » tiennent sur une ligne', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.locator('#stock').waitFor();
  const lignes = await page.evaluate(() => ['maj', 'stock'].map(id => { const r = document.createRange(); r.selectNodeContents(document.getElementById(id)); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; }));
  expect(lignes).toEqual([1, 1]);
});
