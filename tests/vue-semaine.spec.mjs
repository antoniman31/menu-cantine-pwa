import { test, expect } from '@playwright/test';
import { open, contrastFailures } from './helpers.mjs';

const versSemaine = page => page.getByRole('radio', { name: 'Semaine' }).check();

test('vue semaine : bascule Jour / Semaine sous les flèches, deux vrais boutons de 48 px, vue Jour par défaut', async ({ page }) => {
  await open(page);
  const radios = page.locator('.vue input[name=vue]');
  await expect(radios).toHaveCount(2);
  await expect(page.getByRole('radio', { name: 'Jour' })).toBeChecked();
  const [fleches, bascule, jours] = await page.evaluate(() => ['#weeknav .row', '.vue', '#days'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  expect(bascule.top).toBeGreaterThanOrEqual(fleches.bottom);   // sous le sélecteur de semaine
  expect(jours.top).toBeGreaterThanOrEqual(bascule.bottom - 1);
  const hauts = await page.locator('.vue .opt').evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
  for (const h of hauts) expect(h).toBeGreaterThanOrEqual(48);
});

test('vue semaine : une carte par jour avec entrée, plat, dessert, goûter et pastilles ; aujourd’hui repéré ; jours sans menu désactivés', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await expect(page.locator('#days')).toBeHidden();               // la bande des jours est inutile : tout est affiché
  const cartes = page.locator('.wk-day');
  await expect(cartes).toHaveCount(5);
  await expect(cartes.nth(0)).toBeDisabled();                     // lundi : pas de menu dans la fausse API
  await expect(cartes.nth(0)).toContainText('Pas de menu');
  const jeudi = cartes.nth(3);
  await expect(jeudi).toHaveClass(/today/);
  await expect(jeudi).toContainText("Aujourd'hui");
  await expect(jeudi.locator('.wk-t')).toHaveText(['Entrée', 'Plat', 'Dessert', 'Goûter']);
  await expect(jeudi.locator('.wk-ou')).toHaveText('ou');
  await expect(jeudi).toContainText('Tarte au fromage');
  await expect(jeudi.locator('.t.a')).toContainText(['Œuf', 'Lait', 'Gluten']);   // pastilles une fois la composition chargée
  await expect(page.locator('main .mention')).toBeVisible();
  const h = await jeudi.evaluate(e => e.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(48);
});

test('vue semaine : un appui sur un jour ouvre la vue jour de ce jour', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await page.locator('.wk-day').nth(4).click();                   // vendredi 4
  await expect(page.getByRole('radio', { name: 'Jour' })).toBeChecked();
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/vendredi 4/);
  await expect(page.locator('#days')).toBeVisible();
  await expect(page.locator('.wk-day')).toHaveCount(0);
});

test('vue semaine : le choix est mémorisé, une valeur inconnue retombe sur Jour', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Semaine' })).toBeChecked();
  await expect(page.locator('.wk-day')).toHaveCount(5);
  await page.evaluate(() => localStorage.setItem('vue', 'nimporte quoi'));
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Jour' })).toBeChecked();
});

test('vue semaine : « Aujourd’hui » reste proposé en changeant de semaine, pas en restant sur la semaine en cours', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await expect(page.locator('#retour')).toBeHidden();
  await page.locator('#next').click();
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(page.getByRole('radio', { name: 'Semaine' })).toBeChecked();   // retour à aujourd'hui sans quitter la vue semaine
});

for (const scheme of ['light', 'dark']) {
  test(`vue semaine : contraste du texte ≥ 4,5:1 en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await versSemaine(page);
    await expect(page.locator('.wk-day .t.a').first()).toBeVisible();
    expect(await contrastFailures(page)).toEqual([]);
  });
}

test('vue semaine : texte à 200 % sans défilement horizontal', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('vue semaine : glisser horizontalement ne change pas de jour (les flèches changent de semaine)', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  const jourSel = () => page.evaluate(() => document.querySelector('#days [aria-selected=true]').id);
  const avant = await jourSel();
  // Vrai geste tactile (le gestionnaire ignore la souris) : 200 px vers la gauche.
  await page.evaluate(() => { const o = document.getElementById('out'); const ev = (type, x) => o.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', clientX: x, clientY: 300, bubbles: true })); ev('pointerdown', 300); ev('pointerup', 100); });
  expect(await jourSel()).toBe(avant);   // le jour choisi (caché en vue semaine) n'a pas bougé
  await expect(page.locator('.wk-day')).toHaveCount(5);
});
