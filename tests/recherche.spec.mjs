import { test, expect } from '@playwright/test';
import { open, contrastFailures } from './helpers.mjs';

const ref = async () => JSON.parse((await import('node:fs')).readFileSync(new URL('./icones-material.json', import.meta.url), 'utf8'));
const ouvrir = async page => { await page.getByRole('button', { name: 'Chercher un plat' }).click(); await expect(page.locator('#search')).toBeVisible(); };

test('recherche : bouton loupe entre le thème et Réglages, icône Material, 48 px', async ({ page }) => {
  await open(page);
  const b = page.getByRole('button', { name: 'Chercher un plat' });
  expect(await b.locator('path').getAttribute('d')).toBe((await ref()).search);
  const [t, s, r] = await Promise.all(['#theme-btn', '#open-search', '#open-settings'].map(sel => page.locator(sel).boundingBox()));
  expect(t.x + t.width).toBeLessThanOrEqual(s.x + 1);
  expect(s.x + s.width).toBeLessThanOrEqual(r.x + 1);
  expect(s.width).toBeGreaterThanOrEqual(48);
  expect(s.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);   // l'en-tête ne déborde pas
});

test('recherche : s’ouvre dans un volet en bas, le champ prend le focus, consigne avant toute frappe', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await expect.poll(() => page.evaluate(() => weeks.size)).toBe(3);   // semaine affichée + 2 préchargées (la 2e n'a aucun menu dans la fausse API : 2 semaines comptées dans la recherche)
  await ouvrir(page);
  const box = await page.locator('#search').boundingBox();
  expect(box.y + box.height).toBeGreaterThanOrEqual(832 - 1);      // collé au bas de l'écran
  await expect(page.locator('#q')).toBeFocused();
  await expect(page.locator('#q-info')).toContainText('Tape au moins 2 lettres');
  await expect(page.locator('#q-info')).toContainText('2 semaines');
  expect((await page.locator('#q').boundingBox()).height).toBeGreaterThanOrEqual(48);
});

test('recherche : sans accent ni majuscule, date et plat dans chaque résultat, pastilles une fois la composition connue', async ({ page }) => {
  await open(page);
  await expect(page.locator('.alg-sum')).toBeVisible();              // composition chargée
  await ouvrir(page);
  await page.locator('#q').fill('PÂTES');                            // la source écrit « PATES » sans accent
  const res = page.locator('#q-res button');
  await expect(res).toHaveCount(1);
  await expect(res).toContainText('Gratin de pates veggie');
  await expect(res).toContainText('jeu. 3 déc.');
  await expect(page.locator('#q-info')).toContainText('1 résultat');
  await expect(res.locator('.t.a')).toContainText(['Gluten']);
  expect(((await res.boundingBox()).height)).toBeGreaterThanOrEqual(48);
});

test('recherche : une lettre ou aucun résultat donnent une phrase claire', async ({ page }) => {
  await open(page);
  await ouvrir(page);
  await page.locator('#q').fill('g');
  await expect(page.locator('#q-info')).toContainText('Tape au moins 2 lettres');
  await expect(page.locator('#q-res button')).toHaveCount(0);
  await page.locator('#q').fill('xyzzy');
  await expect(page.locator('#q-info')).toContainText('Aucun plat ne contient « xyzzy »');
});

test('recherche : un appui sur un résultat ouvre la vue Jour de ce jour', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Vue semaine (J/S)' }).click();       // même depuis la vue semaine
  await ouvrir(page);
  await page.locator('#q').fill('dahl');
  await page.locator('#q-res button').click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Vue semaine (J/S)' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.day h2')).toContainText(/vendredi 4 décembre/i);
  await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName(/vendredi 4/);
});

test('recherche : un résultat d’une autre semaine ramène à cette semaine', async ({ page }) => {
  await open(page);
  await page.locator('#next').click();                              // la semaine suivante est chargée (tarte le 8/12)
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await page.locator('#prev').click();
  await expect(page.locator('#week')).toHaveText('30 nov. – 4 déc.');
  await ouvrir(page);
  await page.locator('#q').fill('tarte');
  await expect(page.locator('#q-res button')).toHaveCount(2);
  await page.locator('#q-res button').nth(1).click();               // mardi 8 décembre
  await expect(page.locator('#week')).toHaveText('7 déc. – 11 déc.');
  await expect(page.locator('.day h2')).toContainText(/mardi 8 décembre/i);
});

test('recherche : cherche aussi dans les menus gardés par l’appareil (cache), et ignore une entrée corrompue', async ({ page }) => {
  await open(page);
  await expect(page.locator('.day')).toBeVisible();
  await expect.poll(() => page.evaluate(() => weeks.size)).toBe(3);
  await page.evaluate(async () => {
    const c = await caches.open('cantine-donnees');
    const url = suffixe => 'https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/menus/exports/json?where=' + encodeURIComponent('datemenu>=date\'2026-11-09\' and datemenu<date\'2026-11-16\' and libelle_population_cible=".Maternelle"') + suffixe;
    await c.put(url(''), new Response(JSON.stringify([{ code_plat: 'LAS1', libelle_plat: 'LASAGNES BOLOGNAISE', datemenu: '2026-11-12T00:00:00+00:00', libelle_repas: 'REPAS MIDI', ordre_plat: 2, libelle_ordre_plat: '02-PLATS' }, { n: 'ligne invalide' }])));
    await c.put(url('&x=1'), new Response('pas du json'));
  });
  await ouvrir(page);
  await page.locator('#q').fill('lasagnes');
  await expect(page.locator('#q-res button')).toHaveCount(1);
  await expect(page.locator('#q-res button')).toContainText('jeu. 12 nov.');
  await expect(page.locator('#q-info')).toContainText('3 semaines');
  await page.locator('#q-res button').click();                      // semaine passée : on y va
  await expect(page.locator('#week')).toHaveText('9 nov. – 13 nov.');
});

test('recherche : le choix du public s’applique (Primaire n’a pas de « tarte »)', async ({ page }) => {
  await open(page);
  await page.getByRole('radio', { name: 'Primaire' }).check();
  await expect(page.locator('main .day, main .msg').first()).toBeVisible();
  await ouvrir(page);
  await page.locator('#q').fill('tarte');
  await expect(page.locator('#q-res button')).toHaveCount(0);
});

for (const scheme of ['light', 'dark']) {
  test(`recherche : contraste du texte ≥ 4,5:1 en thème ${scheme === 'light' ? 'clair' : 'sombre'}, texte à 200 % sans débordement`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await expect(page.locator('.alg-sum')).toBeVisible();
    await ouvrir(page);
    await page.locator('#q').fill('ro');
    await expect(page.locator('#q-res button').first()).toBeVisible();
    expect(await contrastFailures(page)).toEqual([]);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
