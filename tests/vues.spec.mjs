import { test, expect } from '@playwright/test';
import { open, pickDay, swipe, contrastFailures } from './helpers.mjs';

const days = page => page.getByRole('tablist', { name: 'Jours de la semaine' }).getByRole('tab');
const selected = page => page.getByRole('tab', { selected: true });

test('bande de jours : lun. à ven., aujourd’hui sélectionné (heure de Paris)', async ({ page }) => {
  await open(page);   // jeudi 3/12
  await expect(days(page)).toHaveCount(5);
  await expect(selected(page)).toHaveAccessibleName(/jeudi 3 décembre/);
  await expect(page.locator('.day')).toHaveCount(1);
  await expect(page.locator('.day h2')).toContainText(/jeudi 3 décembre/i);
  await expect(page.locator('#next')).toBeVisible();
});

test('un point par jour avec menu ; le nom accessible le dit', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('tab', { name: /jeudi 3 décembre, menu publié/ })).toHaveCount(1);
  await expect(page.getByRole('tab', { name: /mercredi 2 décembre, pas de menu/ })).toHaveCount(1);
  await expect(page.getByRole('tab', { name: /jeudi 3/ }).locator('.dot')).toHaveCount(1);
  await expect(page.getByRole('tab', { name: /mercredi 2/ }).locator('.dot')).toHaveCount(0);
});

test('appui sur ven. : menu du lendemain marqué « Demain »', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.locator('.day .badge')).toHaveText('Demain');
});

test('jour sans menu : message et prochain menu de la semaine', async ({ page }) => {
  await open(page);
  await pickDay(page, /mercredi 2/);
  await expect(page.locator('main .msg')).toContainText('Pas de cantine ce jour-là');
  await expect(page.locator('main .msg')).toContainText('Prochain menu : jeudi 3 décembre');
});

test('le week-end : semaine suivante, premier jour avec menu', async ({ page }) => {
  await open(page, { now: '2026-12-05T10:00:00+01:00' });   // samedi
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(selected(page)).toHaveAccessibleName(/mardi 8 décembre/);
});

test('glisser : jour suivant / précédent, en changeant de semaine aux bords', async ({ page }) => {
  await open(page);
  await swipe(page, -150);
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
  await swipe(page, -150);
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(selected(page)).toHaveAccessibleName(/lundi 7/);
  await swipe(page, 150);
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
});

test('un geste surtout vertical ou trop court ne change rien', async ({ page }) => {
  await open(page);
  await swipe(page, -80, 200);
  await swipe(page, -30);
  await expect(selected(page)).toHaveAccessibleName(/jeudi 3/);
});

test('bande de jours au clavier : flèches gauche et droite', async ({ page }) => {
  await open(page);
  await selected(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /vendredi 4/ })).toBeFocused();
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
});

test('public : deux boutons côte à côte sous le titre, réglages à droite', async ({ page }) => {
  await open(page);
  const bas = await page.locator('header').evaluate(h => {
    const r = s => h.querySelector(s).getBoundingClientRect();
    return { titre: r('h1'), ss: r('.sous-titre'), grp: r('[role=radiogroup]'), reg: r('#open-settings'), labels: [...h.querySelectorAll('[role=radiogroup] label')].map(l => l.getBoundingClientRect()) };
  });
  expect(bas.reg.left).toBeGreaterThan(bas.titre.right - 1);          // réglages à droite du titre
  expect(bas.grp.top).toBeGreaterThanOrEqual(bas.ss.bottom - 1);      // boutons sous le titre
  expect(Math.abs(bas.labels[0].top - bas.labels[1].top)).toBeLessThan(1);
  for (const b of bas.labels) expect(b.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator('header select')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Maternelle' })).toBeChecked();
});

for (const scheme of ['light', 'dark']) {
  test(`bande de jours : 48 px et contraste en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toHaveCount(1);
    const small = await days(page).evaluateAll(els => els.map(e => e.getBoundingClientRect()).filter(r => r.width < 48 || r.height < 48).length);
    expect(small).toBe(0);
    expect(await contrastFailures(page)).toEqual([]);
    await pickDay(page, /mercredi 2/);
    expect(await contrastFailures(page)).toEqual([]);
  });
}

test('formes : boutons du public en rectangle arrondi, badge « Aujourd’hui » aux coins des pastilles', async ({ page }) => {
  await open(page);
  await expect(page.locator('.badge')).toBeVisible();
  const r = await page.evaluate(() => {
    const px = (sel) => parseFloat(getComputedStyle(document.querySelector(sel)).borderTopLeftRadius);
    return { chip: px('.pub'), badge: px('.badge'), tag: px('.t'), fleche: px('#prev') };
  });
  expect(r.chip).toBe(r.fleche);       // même rayon que les boutons flèches
  expect(r.badge).toBe(r.tag);         // même rayon que les pastilles d'allergènes et de labels
  // Aucune forme ronde nulle part sur l'écran principal, le point des jours avec menu compris.
  const rondes = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.closest('dialog') && parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 100).map(e => e.tagName + '.' + e.className));
  expect(rondes).toEqual([]);
});

test('public : seulement Maternelle et Primaire (les menus adultes sont retirés)', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('radiogroup', { name: 'Public' }).getByRole('radio')).toHaveCount(2);
  await expect(page.getByRole('radiogroup', { name: 'Public' }).locator('label')).toHaveText(['Maternelle', 'Primaire']);
});

test('public : un ancien choix « Adultes… » mémorisé retombe sur Maternelle', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pop', 'Adultes primaire'));
  await open(page);
  await expect(page.getByRole('radio', { name: 'Maternelle' })).toBeChecked();
  await expect(page.locator('.day h2')).toContainText(/jeudi 3 décembre/i);   // le menu se charge quand même
});
