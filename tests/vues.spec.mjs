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

test('plus de points ; jour sans menu grisé et non cliquable, jour avec menu normal', async ({ page }) => {
  await open(page);
  await expect(page.locator('.days .dot')).toHaveCount(0);
  const mer = page.getByRole('tab', { name: /mercredi 2 décembre, pas de menu/ });
  const ven = page.getByRole('tab', { name: /vendredi 4 décembre, menu publié/ });
  await expect(mer).toBeDisabled();
  await expect(ven).toBeEnabled();
  const [cMer, cVen] = await Promise.all([mer, ven].map(l => l.evaluate(e => getComputedStyle(e).color)));
  expect(cMer).not.toBe(cVen);                                   // grisé : visiblement différent
  await mer.click({ force: true });                              // même forcé, rien ne se passe
  await expect(selected(page)).toHaveAccessibleName(/jeudi 3/);
  await expect(page.locator('.day h2')).toContainText(/jeudi 3 décembre/i);
});

test('jour sélectionné sans menu (aujourd’hui) : reste actif, message affiché', async ({ page }) => {
  await open(page, { now: '2026-12-02T10:00:00+01:00' });   // mercredi, sans menu
  await expect(selected(page)).toBeEnabled();
  await expect(page.locator('main .msg')).toContainText('Pas de menu ce jour-là');
  await expect(page.locator('main .msg')).toContainText('Prochain menu : jeudi 3 décembre');
});

test('appui sur ven. : menu du lendemain, annoncé « demain » aux lecteurs d’écran seulement', async ({ page }) => {
  await open(page);
  await pickDay(page, /vendredi 4/);
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.locator('.day h2')).toContainText('demain');   // titre masqué à l'œil, lu par le lecteur d'écran
  await expect(page.locator('.day .badge')).toHaveCount(0);
});

// Bascule du week-end : vendredi (semaine en cours) jusqu'à dimanche 14 h, Paris ; ensuite semaine suivante. Les trois instants encadrent la limite,
// et le 25/10/2026 (dimanche du passage à l'heure d'hiver, 14 h = UTC+1) vérifie que l'heure lue est bien celle de Paris.
for (const [quand, now, semaine, jour] of [
  ['samedi 10 h', '2026-12-05T10:00:00+01:00', '30 nov. – 4 déc.', /vendredi 4/],
  ['dimanche 13 h 59', '2026-12-06T13:59:00+01:00', '30 nov. – 4 déc.', /vendredi 4/],
  ['dimanche 14 h 00', '2026-12-06T14:00:00+01:00', '7 déc. – 11 déc.', /mardi 8 décembre/],
  ['dimanche 14 h 00 (passage à l’heure d’hiver)', '2026-10-25T14:00:00+01:00', '26 oct. – 30 oct.', null],
  ['dimanche 13 h 59 (passage à l’heure d’hiver)', '2026-10-25T13:59:00+01:00', '19 oct. – 23 oct.', null],
]) {
  test(`le week-end : ${quand}`, async ({ page }) => {
    await open(page, { now });
    await expect(page.locator('#week')).toHaveText(semaine);
    if (jour) await expect(selected(page)).toHaveAccessibleName(jour);
  });
}

test('glisser : jour suivant / précédent, en changeant de semaine aux bords', async ({ page }) => {
  await open(page);
  await swipe(page, -150);
  await expect(selected(page)).toHaveAccessibleName(/vendredi 4/);
  await swipe(page, -150);
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(selected(page)).toHaveAccessibleName(/mardi 8/);   // lundi 7 n'a pas de menu : on le saute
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

test('public : deux boutons côte à côte dans le panneau sous le titre, réglages à droite', async ({ page }) => {
  await open(page);
  const bas = await page.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect();
    return { titre: r('header h1'), ss: r('header .sous-titre'), grp: r('.panneau [role=radiogroup]'), reg: r('#open-settings'), labels: [...document.querySelectorAll('.panneau [role=radiogroup] label')].map(l => l.getBoundingClientRect()) };
  });
  expect(bas.reg.left).toBeGreaterThan(bas.titre.right - 1);          // réglages à droite du titre
  expect(bas.grp.top).toBeGreaterThanOrEqual(bas.ss.bottom - 1);      // boutons sous le titre
  expect(Math.abs(bas.labels[0].top - bas.labels[1].top)).toBeLessThan(1);
  for (const b of bas.labels) expect(b.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator('.panneau select')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Maternelle' })).toBeChecked();
});

for (const scheme of ['light', 'dark']) {
  test(`bande de jours : 48 px et contraste en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toHaveCount(1);
    const small = await days(page).evaluateAll(els => els.map(e => e.getBoundingClientRect()).filter(r => r.width < 48).length);
    expect(small).toBe(0);   // la hauteur est dessinée à 40 px, la zone tactile de 48 px est vérifiée dans menu.spec.mjs (::before)
    expect(await contrastFailures(page)).toEqual([]);
    // Jour grisé : exempté par le RGAA/WCAG, mais on garde au moins 3:1 pour qu'il reste lisible.
    const ratio = await page.getByRole('tab', { name: /mercredi 2/ }).evaluate(e => {
      const rgb = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
      const L = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const fond = rgb(getComputedStyle(document.querySelector('.weeknav')).backgroundColor);
      const [a, b] = [L(rgb(getComputedStyle(e).color)), L(fond)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(3);
  });
}

test('formes : boutons du public en rectangle arrondi, badge « Aujourd’hui » (vue semaine) aux coins des pastilles', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();
  await expect(page.locator('.badge').first()).toBeVisible();
  await expect(page.locator('.wk-day .t').first()).toBeVisible();
  const r = await page.evaluate(() => {
    const px = (sel) => parseFloat(getComputedStyle(document.querySelector(sel)).borderTopLeftRadius);
    return { chip: px('.pub'), badge: px('.badge'), tag: px('.t'), fleche: px('#prev') };
  });
  expect(r.chip).toBe(r.fleche);       // même rayon que les boutons flèches
  expect(r.badge).toBe(r.tag);         // même rayon que les pastilles d'allergènes et de labels
  // Aucune forme ronde nulle part sur l'écran principal.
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
