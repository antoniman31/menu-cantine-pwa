import { test, expect } from '@playwright/test';
import { open, pickDay, contrastFailures } from './helpers.mjs';

test('affiche la semaine, le jour courant et l’annonce pour lecteur d’écran', async ({ page }) => {
  await open(page);
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(page.locator('.day')).toHaveCount(1);
  await expect(page.locator('.day.today h2')).toContainText(/jeudi 3 décembre/i);
  await expect(page.locator('.day .badge')).toHaveCount(0);                     // plus d'étiquette dans la fiche : un trait marque aujourd'hui dans la bande
  await expect(page.locator('.days [role=tab].today')).toHaveAccessibleName(/jeudi 3 décembre.*aujourd’hui/);
  await expect(page.locator('#status')).toHaveText(/jeudi 3 décembre, menu publié/i);
  await expect(page.locator('.svc-title', { hasText: 'Goûter' })).toHaveCount(1);
});

test('pastilles labels et allergènes, y compris recette qui est elle-même l’ingrédient', async ({ page }) => {
  await open(page);
  const tarte = page.locator('.dish', { hasText: 'Tarte au fromage' });
  await expect(tarte.locator('.t.a')).toHaveText(['Œuf', 'Lait', 'Gluten']);
  await expect(page.locator('.dish', { hasText: 'Roti de veau' }).locator('.t.l')).toHaveText('Label Rouge');
  await expect(page.locator('.day.today .dish', { hasText: 'Baguette' }).locator('.t.a')).toHaveText('Gluten');
});

test('volet de détail par ingrédient : ouverture, fermeture bouton, retour et Échap', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  const dahl = page.locator('.dish', { hasText: 'Dahl' });
  await expect(dahl.locator('.t.l')).toHaveText('Bio');
  await dahl.click();
  const sheet = page.locator('#sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('#sheet-ing li')).toHaveCount(3);
  await expect(sheet.locator('#sheet-ing li').first()).toContainText('Lentilles vertes');
  await page.locator('#sheet [data-close]').click();
  await expect(sheet).toBeHidden();
  await expect.poll(() => page.evaluate(() => history.state)).toBeNull();   // history.back() est asynchrone
  await dahl.click(); await page.goBack();
  await expect(sheet).toBeHidden();
  await dahl.click(); await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('changement de semaine et de public, choix mémorisé', async ({ page }) => {
  await open(page);
  await page.locator('#next').click();
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(page.locator('.day h2')).toContainText(/mardi 8 décembre/i);   // premier jour avec menu
  await page.locator('#prev').click();
  await page.getByRole('radio', { name: 'Primaire' }).check();
  await pickDay(page, /vendredi 4/);
  await expect(page.locator('main li')).toHaveText(/Poisson pane/);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Primaire' })).toBeChecked();
});

test('erreur réseau : message et bouton Réessayer qui recharge', async ({ page }) => {
  await open(page, { fail: true });
  await expect(page.locator('.retry')).toBeVisible();
  await expect(page.locator('#status')).toContainText('Impossible de charger le menu');
  await page.unrouteAll();
  const { fakeApi } = await import('./helpers.mjs');
  await fakeApi(page);
  await page.locator('.retry').click();
  await expect(page.locator('.day')).toHaveCount(1);
});

test('zones tactiles d’au moins 48 × 48 px', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day').first()).toBeVisible();
  const small = await page.locator('button:visible:not([role=tab]), select:visible').evaluateAll(els =>
    els.map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className || e.textContent.trim(), w: r.width, h: r.height }; })
       .filter(x => x.w < 48 || x.h < 48));
  expect(small).toEqual([]);
});

// Les jours sont dessinés sur 40 px (une seule ligne « Lun. 30 ») : leur zone tactile de 48 px vient d'un ::before, qu'on vérifie en visant 4 px au-dessus et en dessous.
test('jours : une seule ligne, zone tactile de 48 px par le ::before', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day').first()).toBeVisible();
  const r = await page.locator('.days [role=tab]').evaluateAll(els => els.map(e => {
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2;
    const touche = y => { const h = document.elementFromPoint(x, y); return h === e || e.contains(h); };
    return { h: b.height, lignes: e.getClientRects().length, haut: touche(b.top - 3.5), bas: touche(b.bottom + 3.5), w: b.width, txt: e.textContent.trim() };
  }));
  for (const j of r) {
    expect(j.w).toBeGreaterThanOrEqual(48);
    expect(j.h).toBeLessThan(48);
    expect(j.haut).toBe(true);
    expect(j.bas).toBe(true);
    expect(j.txt).toMatch(/^\S+ \d+$|^\S+\s?\d+$/);
  }
});

for (const scheme of ['light', 'dark']) {
  test(`contraste du texte ≥ 4,5:1 en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day').first()).toBeVisible();
    expect(await contrastFailures(page)).toEqual([]);
    await expect(page.locator('.t').first()).toBeVisible();
    expect(await contrastFailures(page)).toEqual([]);
    await pickDay(page, /vendredi 4/);
    await page.locator('.dish', { hasText: 'Dahl' }).click();
    expect(await contrastFailures(page)).toEqual([]);
  });
}

test('texte à 200 % : pas de défilement horizontal, navigation accessible', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#next')).toBeInViewport();
  await page.locator('#next').click();
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
});
