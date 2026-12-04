import { test, expect } from '@playwright/test';
import { open, contrastFailures } from './helpers.mjs';

const bascule = page => page.getByRole('button', { name: 'Vue semaine (J/S)' });
const versSemaine = page => bascule(page).click();

test('vue semaine : bouton « J/S » sur la même ligne que le public, 48 px, bascule Jour <-> Semaine, vue Jour par défaut', async ({ page }) => {
  await open(page);
  const b = bascule(page);
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect(b).toHaveText('J/S');
  await expect(b.locator('span.on')).toHaveText('J');
  const [pub, bt] = await page.evaluate(() => ['.ctrl .pub', '#vue-btn'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  expect(Math.abs(pub.top - bt.top)).toBeLessThan(2);             // même ligne
  expect(bt.left).toBeGreaterThanOrEqual(pub.right);
  expect(bt.width).toBeGreaterThanOrEqual(48);
  expect(bt.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator('.vue')).toHaveCount(0);              // l'ancienne ligne Jour / Semaine a disparu
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await expect(b.locator('span.on')).toHaveText('S');
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.day')).toBeVisible();
});

test('vue semaine : la ligne public + « J/S » tient à 384 px et à 200 %, même avec une police plus large', async ({ page }) => {
  await open(page);
  // L'interlettrage élargi imite les polices plus larges de la CI, où la page faisait 390 px au lieu de 384 alors que le test local passait.
  await page.addStyleTag({ content: 'html { font-size: 200% !important; } * { letter-spacing: .06em !important; }' });
  // L'en-tête (public + « J/S ») ne doit rien laisser dépasser, hors cadre qui rogne (.seg) ; le message d'échec dit lequel. La fiche en dessous n'est pas concernée par ce test (interlettrage élargi).
  const debord = await page.evaluate(() => [...document.querySelectorAll('header *')].filter(e => !e.closest('.seg') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className + '#' + e.id + ' ' + Math.round(e.getBoundingClientRect().right) + ' px'));
  expect(debord).toEqual([]);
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
  await expect(jeudi.locator('.svc-title')).toHaveText(['Entrée', 'Plat · midi', 'Dessert', 'Goûter']);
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
  await expect(bascule(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/vendredi 4/);
  await expect(page.locator('#days')).toBeVisible();
  await expect(page.locator('.wk-day')).toHaveCount(0);
});

test('vue semaine : le choix est mémorisé, une valeur inconnue retombe sur Jour', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await page.reload();
  await expect(bascule(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.wk-day')).toHaveCount(5);
  await page.evaluate(() => localStorage.setItem('vue', 'nimporte quoi'));
  await page.reload();
  await expect(bascule(page)).toHaveAttribute('aria-pressed', 'false');
});

test('vue semaine : « Aujourd’hui » reste proposé en changeant de semaine, pas en restant sur la semaine en cours', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  await expect(page.locator('#retour')).toBeHidden();
  await page.locator('#next').click();
  await expect(page.locator('#retour')).toBeVisible();
  await page.locator('#retour').click();
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(bascule(page)).toHaveAttribute('aria-pressed', 'true');   // retour à aujourd'hui sans quitter la vue semaine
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

test('vue semaine : glisser vers la gauche donne la semaine suivante, vers la droite la précédente (comme les jours)', async ({ page }) => {
  await open(page);
  await versSemaine(page);
  const glisser = (x0, x1) => page.evaluate(([a, b]) => { const o = document.getElementById('out'); const ev = (type, x) => o.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', clientX: x, clientY: 300, bubbles: true })); ev('pointerdown', a); ev('pointerup', b); }, [x0, x1]);
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await glisser(100, 150);                                          // 50 px : trop court, rien ne bouge
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await glisser(300, 100);
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(bascule(page)).toHaveAttribute('aria-pressed', 'true');   // on reste en vue semaine
  await glisser(100, 300);
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
});

test('vue semaine : la carte reprend la fiche jour (rail jaune, plat en vedette, légumes, pain, allergènes du midi, ⚠ surveillés)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('surveilles', '["gluten"]'));
  await open(page);
  await versSemaine(page);
  const jeudi = page.locator('.wk-day').nth(3);
  await expect(jeudi.locator('.wk-rail')).toHaveText(/jeu\.\s*3/i);
  const fond = await jeudi.locator('.wk-rail').evaluate(e => getComputedStyle(e).backgroundColor);
  expect(fond).toBe('rgb(255, 209, 0)');                                  // jaune de l'appli (--jaune-app)
  await expect(jeudi.locator('.wk-svc.feature .svc-title')).toHaveText('Plat · midi');
  await expect(jeudi.locator('.wk-svc.feature .main').first()).toContainText('Roti de veau');
  await expect(jeudi.locator('.wk-svc.feature .side').first()).toContainText('+ ');
  await expect(jeudi.locator('.wk-svc .wl', { hasText: 'Baguette' })).toBeVisible();   // pain dans le bloc plat
  await expect(jeudi.locator('.watch-alert')).toHaveText('Gluten dans 3 plats du jour');
  await expect(jeudi.locator('.alg-sum')).toHaveText('Allergènes du midi : Œuf, Lait, Gluten');
  await expect(jeudi.locator('.sr-only')).toHaveText(/jeudi 3 décembre/i);   // nom complet pour lecteur d'écran
});
