import { test, expect } from '@playwright/test';
import { open, pickDay } from './helpers.mjs';

const reglages = async page => {
  await page.getByRole('button', { name: 'Réglages' }).click();
  return page.getByRole('dialog', { name: 'Réglages' });
};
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

test('allergène surveillé : bouton pressé, choix gardé, pastilles marquées et bandeau sur la carte', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  await expect(dlg.locator('#watch button')).toHaveCount(14);
  const gluten = dlg.getByRole('button', { name: 'Gluten', exact: true });
  await expect(gluten).toHaveAttribute('aria-pressed', 'false');
  await gluten.click();
  await expect(gluten).toHaveAttribute('aria-pressed', 'true');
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
  await expect(dlg.locator('#watch [aria-pressed=true]')).toHaveText(['Lait', 'Gluten']);
});

test('afficher le goûter : interrupteur mémorisé', async ({ page }) => {
  await open(page);
  const dlg = await reglages(page);
  const sw = dlg.getByRole('switch', { name: 'Afficher le goûter' });
  await expect(sw).toBeChecked();
  await sw.uncheck();
  await fermer(page);
  await expect(page.locator('.meal', { hasText: 'Goûter' })).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.feature')).toBeVisible();
  await expect(page.locator('.meal', { hasText: 'Goûter' })).toHaveCount(0);
});

test('pastilles bio et labels : masquées, allergènes et Végétarien gardés', async ({ page }) => {
  await open(page);
  await expect(page.locator('.t.l').first()).toBeVisible();
  const dlg = await reglages(page);
  await dlg.getByRole('switch', { name: 'Pastilles bio et labels' }).uncheck();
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
  await expect(dlg.locator('#maj')).toHaveText('Menu chargé le jeudi 3 décembre à 10 h 00');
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
