import { test, expect } from '@playwright/test';
import { open, swipe, contrastFailures } from './helpers.mjs';

const tab = (page, name) => page.getByRole('tab', { name });

test('l’appli s’ouvre sur « Aujourd’hui » avec le menu du jour (heure de Paris)', async ({ page }) => {
  await open(page);   // jeudi 3/12
  await expect(tab(page, "Aujourd'hui")).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.day')).toHaveCount(1);
  await expect(page.locator('.day h2')).toContainText(/jeudi 3 décembre/i);
  await expect(page.locator('#prev')).toBeHidden();
});

test('« Demain » : le lendemain, marqué « Demain »', async ({ page }) => {
  await open(page);
  await tab(page, 'Demain').click();
  await expect(page.locator('.day')).toHaveCount(1);
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.locator('.day .badge')).toHaveText('Demain');
});

test('« Demain » un vendredi : le prochain jour avec menu, titré par sa date', async ({ page }) => {
  await open(page, { now: '2026-12-04T10:00:00+01:00' });   // vendredi ; menu suivant mardi 8/12
  await tab(page, 'Demain').click();
  await expect(page.locator('.day h2')).toContainText(/mardi 8 décembre/i);
  await expect(page.locator('.day .badge')).toHaveCount(0);
});

test('« Aujourd’hui » un samedi : pas de cantine, et le prochain jour avec menu', async ({ page }) => {
  await open(page, { now: '2026-12-05T10:00:00+01:00' });
  await expect(page.locator('main .msg')).toContainText('Pas de cantine aujourd’hui');
  await expect(page.locator('.day h2')).toContainText(/mardi 8 décembre/i);
});

test('glisser change d’onglet, puis de semaine dans l’onglet Semaine', async ({ page }) => {
  await open(page);
  await swipe(page, -150);
  await expect(tab(page, 'Demain')).toHaveAttribute('aria-selected', 'true');
  await swipe(page, -150);
  await expect(tab(page, 'Semaine')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await swipe(page, -150);
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await swipe(page, 150);
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
});

test('un geste surtout vertical ou trop court ne change rien', async ({ page }) => {
  await open(page);
  await swipe(page, -80, 200);
  await swipe(page, -30);
  await expect(tab(page, "Aujourd'hui")).toHaveAttribute('aria-selected', 'true');
});

test('onglets au clavier : flèches gauche et droite', async ({ page }) => {
  await open(page);
  await tab(page, "Aujourd'hui").focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Demain')).toBeFocused();
  await expect(tab(page, 'Demain')).toHaveAttribute('aria-selected', 'true');
});

for (const scheme of ['light', 'dark']) {
  test(`onglets : 48 px et contraste en thème ${scheme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.day')).toHaveCount(1);
    const small = await page.getByRole('tab').evaluateAll(els => els.map(e => e.getBoundingClientRect()).filter(r => r.width < 48 || r.height < 48).length);
    expect(small).toBe(0);
    expect(await contrastFailures(page)).toEqual([]);
  });
}
